window.Guardado = (() => {
  const path = location.pathname;
  const pending = 'taller:pendiente:' + path;
  const paused = 'taller:pausado:' + path;
  const draft = 'taller:borrador:' + path;
  const pendingText = 'Confirmación pendiente. Puedes verificar de nuevo o cancelar la revisión y conservar el borrador.';
  const pausedText = 'Verificación cancelada. El borrador se conserva. Si retomas la misma operación, primero se consultará su resultado.';
  const activeText = 'Guardando…';
  let active = false;
  let updateFields = () => {};
  let captureDraft = () => read(draft, {});
  let render = () => {};

  function read(key, fallback) {
    const value = sessionStorage.getItem(key);
    if (!value) return fallback;
    return JSON.parse(value);
  }

  function receipt() {
    return read(pending, null);
  }

  function issue(state, message) {
    const error = new Error(message);
    error.saveState = state;
    return error;
  }

  async function limited(task, milliseconds) {
    const controller = new AbortController();
    let timer;
    try {
      const deadline = new Promise((resolve, reject) => {
        timer = setTimeout(() => {
          reject(new Error('La espera agotó el tiempo disponible.'));
          controller.abort();
        }, milliseconds);
      });
      return await Promise.race([Promise.resolve().then(() => task(controller.signal)), deadline]);
    } finally {
      clearTimeout(timer);
    }
  }

  async function prepare(before) {
    if (!navigator.onLine) {
      throw issue('failed', 'Sin conexión. El guardado no se inició y el borrador está disponible para intentarlo de nuevo.');
    }
    try {
      return before ? await limited(before, 12000) : null;
    } catch (error) {
      if (error.saveState === 'failed') throw error;
      throw issue('failed', 'Guardado sin iniciar. No se pudo verificar el estado previo. Puedes intentar de nuevo con el mismo borrador.');
    }
  }

  function sameDraft(original, current) {
    const entries = Object.entries(original);
    return entries.length === Object.keys(current).length
      && entries.every(([id, value]) => current[id] === value);
  }

  async function send(write, verify, before, key) {
    if (active) return false;
    active = true;
    updateFields();
    try {
      let previous = receipt();
      const history = read(paused, []);
      const parked = previous ? null : history.find(entry => entry.key === key || !entry.key);
      if (parked) previous = parked;

      if (!previous) {
        render('saving', activeText);
        const values = captureDraft();
        const baseline = await prepare(before);
        if (!navigator.onLine) {
          throw issue('failed', 'Sin conexión. El guardado no se inició. Cuando vuelva la conexión, puedes intentar de nuevo.');
        }
        previous = {baseline, key, values};
        sessionStorage.setItem(pending, JSON.stringify(previous));
        try {
          await limited(write, 20000);
        } catch {
          // La petición pudo ejecutarse aunque el navegador perdiera su respuesta.
        }
      }

      render('verifying', 'Comprobando el resultado en el servidor…');
      const values = previous.values || read(draft, {});
      let verified = false;
      if (verify) {
        try {
          verified = await limited(signal => verify(previous.baseline, values, signal), 12000);
        } catch {
          // La consulta fallida conserva el recibo para una comprobación posterior.
        }
      }

      if (!verified) {
        // Una lectura sin coincidencias puede preceder a una escritura que sigue en curso.
        throw issue('pending', parked
          ? 'Confirmación pendiente de una operación anterior. Tu borrador está disponible y se conserva el recibo para otra verificación.'
          : pendingText);
      }

      if (parked) {
        sessionStorage.setItem(paused, JSON.stringify(history.filter(entry => entry !== parked)));
        const current = captureDraft();
        if (parked.key !== key || !sameDraft(values, current)) {
          render('confirmed', 'Operación anterior comprobada. El borrador actual se conserva.');
          return false;
        }
      }
      sessionStorage.removeItem(pending);
      sessionStorage.removeItem(draft);
      render('confirmed', 'Guardado verificado.');
      return true;
    } catch (error) {
      report(error);
      throw error;
    } finally {
      active = false;
      updateFields();
    }
  }

  function restore(ids, button, options = {}) {
    const pendingReceipt = receipt();
    const values = pendingReceipt?.values || read(draft, {});
    const status = options.status || document.createElement('p');
    status.setAttribute('role', 'status');
    status.classList.add('app-status', 'no-print');
    if (!status.isConnected) button.after(status);

    const fields = ids.map(id => document.getElementById(id)).filter(Boolean);
    captureDraft = () => {
      const data = Object.fromEntries(fields.map(field => [field.id, field.value]));
      sessionStorage.setItem(draft, JSON.stringify(data));
      return data;
    };
    for (const field of fields) {
      if (Object.hasOwn(values, field.id)) field.value = values[field.id];
      field.addEventListener('input', captureDraft);
      field.addEventListener('change', captureDraft);
    }

    const rules = fields.map(field => {
      const property = field instanceof HTMLSelectElement ? 'disabled' : 'readOnly';
      return {field, property, initial: field[property]};
    });
    const controls = [button, ...(options.related || [])].map(control => ({control, initial: control.disabled}));
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'btn btn-sec no-print';
    cancel.dataset.cancelSave = '';
    cancel.textContent = 'Cancelar verificación';
    status.after(cancel);

    updateFields = () => {
      const waiting = Boolean(receipt());
      for (const {field, property, initial} of rules) field[property] = active || waiting || initial;
      for (const {control, initial} of controls) control.disabled = active || initial;
      cancel.hidden = !waiting;
      cancel.disabled = active;
    };
    render = (state, message) => {
      status.dataset.saveState = state;
      status.textContent = message;
    };

    cancel.addEventListener('click', () => {
      if (active) return;
      const current = receipt();
      if (!current) return;
      // Pausar la comprobación no elimina la evidencia de una petición posiblemente ejecutada.
      const history = read(paused, []);
      sessionStorage.setItem(paused, JSON.stringify([
        ...history,
        {...current, values: current.values || captureDraft()}
      ]));
      sessionStorage.removeItem(pending);
      render('cancelled', pausedText);
      updateFields();
      button.focus();
    });

    if (pendingReceipt) render('pending', pendingText);
    else if (read(paused, []).length) render('cancelled', pausedText);
    updateFields();
  }

  function report(error) {
    render(error.saveState || (receipt() ? 'pending' : 'failed'), error.message);
  }

  return {send, restore, report, isPending: () => Boolean(receipt())};
})();
