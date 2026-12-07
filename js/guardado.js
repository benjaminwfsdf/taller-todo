window.Guardado = (() => {
  const pending = 'taller:pendiente:' + location.pathname;
  const draft = 'taller:borrador:' + location.pathname;
  let active = false;
  let submit;
  let updateFields = () => {};
  const pendingText = 'Confirmación pendiente. Se conservan los datos en esta pestaña. Comprueba el registro antes de volver a enviarlo.';

  async function send(write, verify, before) {
    if (active) return false;
    active = true;
    if (submit) submit.disabled = true;
    updateFields();
    try {
      let receipt = sessionStorage.getItem(pending);
      if (!receipt) {
        if (!navigator.onLine) throw new Error('Sin conexión. El borrador se conserva en esta pestaña.');
        receipt = JSON.stringify({baseline: before ? await before().catch(() => null) : null});
        sessionStorage.setItem(pending, receipt);
        updateFields();
        try {
          await write();
        } catch {
          // La escritura pudo ejecutarse aunque la respuesta no sea legible.
        }
      }
      if (verify && await verify(JSON.parse(receipt).baseline).catch(() => false)) {
        sessionStorage.removeItem(pending);
        sessionStorage.removeItem(draft);
        document.dispatchEvent(new CustomEvent('taller:pending', {detail: ''}));
        return true;
      }
      throw new Error(pendingText);
    } finally {
      active = false;
      if (submit) submit.disabled = false;
      updateFields();
    }
  }

  function restore(ids, button) {
    submit = button;
    let values = JSON.parse(sessionStorage.getItem(draft) || '{}');
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    status.className = 'app-status';
    button.after(status);
    const fields = ids.map(id => document.getElementById(id)).filter(Boolean);
    function capture() {
      values = Object.fromEntries(fields.map(field => [field.id, field.value]));
      sessionStorage.setItem(draft, JSON.stringify(values));
    }
    for (const field of fields) {
      if (Object.hasOwn(values, field.id)) field.value = values[field.id];
      field.addEventListener('input', capture);
      field.addEventListener('change', capture);
    }
    const rules = fields.map(field => {
      const property = field instanceof HTMLSelectElement ? 'disabled' : 'readOnly';
      return {field, property, initial: field[property]};
    });
    updateFields = () => {
      const locked = active || Boolean(sessionStorage.getItem(pending));
      for (const {field, property, initial} of rules) field[property] = locked || initial;
    };
    updateFields();
    button.addEventListener('click', capture, {capture: true});
    if (sessionStorage.getItem(pending)) status.textContent = pendingText;
    const review = document.createElement('button');
    review.type = 'button';
    review.className = 'btn';
    review.textContent = 'Cerrar confirmación pendiente';
    review.hidden = !sessionStorage.getItem(pending);
    status.after(review);
    review.addEventListener('click', () => {
      if (active || !confirm('¿Ya revisaste el registro en el historial? Cerrar el aviso no reenvía los datos.')) return;
      sessionStorage.removeItem(pending);
      updateFields();
      status.textContent = 'Aviso cerrado.';
      review.hidden = true;
    });
    document.addEventListener('taller:pending', event => {
      status.textContent = event.detail;
      review.hidden = !sessionStorage.getItem(pending);
    });
  }

  function report(error) {
    document.dispatchEvent(new CustomEvent('taller:pending', {detail: error.message}));
  }

  return {send, restore, report, isPending: () => Boolean(sessionStorage.getItem(pending))};
})();
