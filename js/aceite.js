/* Las escrituras ambiguas se verifican con la consulta de detalle existente. */
window.Aceite = (() => {
  const DETAIL_URL = "https://script.google.com/macros/s/AKfycbwixg2mzNGSSwebf3I-YknTYVBj3iBaQx0O6F7vU2jtjKI2oDsWSa7rCOMzt3V0y-oYaA/exec";
  const page = location.pathname.split('/').pop();
  const step = Number(page.match(/^aceite_paso([1-6])/i)?.[1] || 0);
  const session = sessionStorage;
  let busy = false;
  let status;

  function message(text) {
    status.textContent = text;
  }

  async function read(url, parameters) {
    const response = await fetch(url + '?' + new URLSearchParams(parameters), {cache: 'no-store'});
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.json();
  }

  function detail(id) {
    return read(DETAIL_URL, {action: 'obtener_servicio', id_servicio: id});
  }

  async function run(button, work) {
    if (busy) return;
    busy = true;
    button.disabled = true;
    message('Guardando o verificando…');
    try {
      await work();
      message('Guardado confirmado.');
    } catch (error) {
      message(error.message || 'No se pudo completar la operación.');
    } finally {
      busy = false;
      button.disabled = false;
    }
  }

  async function save(url, payload, options = {}) {
    const id = payload.id_servicio;
    const key = 'taller:aceite:write:' + id + ':' + page + ':' + payload.action;
    const pending = session.getItem(key);
    if (pending === 'confirmed') return;
    const record = pending ? JSON.parse(pending) : {before: {}, fields: null};
    if (!pending && options.photos) {
      const previous = await detail(id).catch(() => null);
      record.before = previous && !previous.error && previous.ok !== false
        ? Object.fromEntries(options.photos.map(field => [field, previous[field] || '']))
        : null;
    }
    if (!pending) {
      if (!navigator.onLine) throw new Error('Sin conexión. Conserva el formulario y vuelve cuando se restablezca.');
      record.fields = options.photos ? null : Object.entries(payload)
        .filter(([name]) => name !== 'action' && name !== 'id_servicio');
      session.setItem(key, JSON.stringify(record));
      try {
        const result = options.post
          ? await fetch(url, {method: 'POST', body: JSON.stringify(payload)})
            .then(response => response.ok ? response.json() : null)
          : await read(url, payload);
        if (result?.ok === true) {
          session.setItem(key, 'confirmed');
          return;
        }
      } catch {
        // Un error de transporte puede ocurrir después de que el servidor escriba.
      }
    }

    const current = await detail(id).catch(() => null);
    const fields = record.fields;
    const verified = current && current.ok !== false && (options.photos
      ? record.before && options.photos.every(field => current[field] && current[field] !== record.before[field])
      : fields.length && fields.every(([field, value]) => {
        const actual = current[field] ?? '';
        const normalized = field === 'fecha_cierre' ? String(actual).slice(0, 10) : String(actual);
        return normalized === String(value);
      }));
    if (!verified) {
      throw new Error('Confirmación pendiente. Usa el mismo botón para volver a comprobar el servidor. El envío previo se conserva y no se repite.');
    }
    session.setItem(key, 'confirmed');
  }

  function hasWrite(id, action) {
    return session.getItem('taller:aceite:write:' + id + ':' + page + ':' + action) !== null;
  }

  function next(path) {
    session.setItem('taller:aceite:resume', path);
    const id = session.getItem('aceite_id');
    session.removeItem('taller:aceite:draft:nuevo:' + page);
    if (id) session.removeItem('taller:aceite:draft:' + id + ':' + page);
    location.assign(path);
  }

  function finish(id) {
    session.removeItem('taller:aceite:resume');
    session.removeItem('aceite_id');
    const owned = ['taller:aceite:write:' + id + ':', 'taller:aceite:draft:' + id + ':'];
    for (const key of Object.keys(session)) {
      if (owned.some(prefix => key.startsWith(prefix))) session.removeItem(key);
    }
  }

  function encode(file) {
    if (!file) return Promise.resolve('');
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = () => reject(new Error('No se pudo leer la foto seleccionada.'));
      reader.readAsDataURL(file);
    });
  }

  function setup(button, work) {
    status = document.createElement('p');
    status.className = 'app-status';
    status.setAttribute('role', 'status');
    button.after(status);
    button.addEventListener('click', () => run(button, work));

    const id = session.getItem('aceite_id');
    if (step) {
      const progress = document.createElement('progress');
      progress.max = 6;
      const resumed = Number((session.getItem('taller:aceite:resume') || '').match(/paso([1-6])/)?.[1] || 0);
      progress.value = Math.min(step - 1, Math.max(0, resumed - 1));
      progress.setAttribute('aria-label', 'Etapas confirmadas');
      const label = document.createElement('p');
      label.textContent = 'Etapa ' + step + ' de 6';
      label.append(progress);
      document.querySelector('h1, h2')?.after(label);
    }
    const inService = step || page === 'aceite_cierre.html';
    const resume = session.getItem('taller:aceite:resume');
    if (inService || page === 'aceite_nuevo.html') {
      const missing = inService && !id;
      if (missing || (resume && resume !== page)) {
        button.disabled = true;
        message(missing ? 'No hay un servicio abierto en esta pestaña.'
          : 'Continúa desde la etapa pendiente del servicio.');
        const back = document.createElement('a');
        back.href = !missing && /^aceite_(paso[1-6]|cierre)\.html$/.test(resume)
          ? resume : 'aceite_nuevo.html';
        back.textContent = missing ? 'Abrir servicio' : 'Reanudar servicio';
        status.after(back);
        return;
      }
      const draftKey = 'taller:aceite:draft:' + (inService ? id : 'nuevo') + ':' + page;
      const draft = JSON.parse(session.getItem(draftKey) || '{}');
      for (const field of document.querySelectorAll('input[id], textarea[id], select[id]')) {
        if (field.type === 'file') {
          const preview = document.createElement('img');
          preview.className = 'evidence-preview';
          preview.alt = 'Vista previa de la evidencia';
          preview.hidden = true;
          field.after(preview);
          field.addEventListener('change', () => {
            if (preview.getAttribute('src')) URL.revokeObjectURL(preview.src);
            preview.hidden = !field.files[0];
            if (!preview.hidden) preview.src = URL.createObjectURL(field.files[0]);
            else preview.removeAttribute('src');
          });
          continue;
        }
        const prop = field.type === 'checkbox' ? 'checked' : 'value';
        if (Object.hasOwn(draft, field.id)) field[prop] = draft[field.id];
        field.addEventListener('input', () => {
          draft[field.id] = field[prop];
          session.setItem(draftKey, JSON.stringify(draft));
        });
      }
    }
  }

  return {setup, save, hasWrite, next, finish, encode, message};
})();
