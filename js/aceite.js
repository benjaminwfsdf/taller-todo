/* El recibo local se conserva cuando una escritura requiere verificación. */
window.Aceite = (() => {
  const DETAIL_URL = "https://script.google.com/macros/s/AKfycbwixg2mzNGSSwebf3I-YknTYVBj3iBaQx0O6F7vU2jtjKI2oDsWSa7rCOMzt3V0y-oYaA/exec";
  const RESUME_KEY = 'taller:aceite:resume';
  const CLOSED_KEY = 'taller:aceite:last-closed';
  const NEW_ID_KEY = 'taller:aceite:new-id';
  const page = location.pathname.split('/').pop();
  const step = Number(page.match(/^aceite_paso([1-6])/i)?.[1] || 0);
  const session = sessionStorage;
  let busy = false;
  let sealed = false;
  let submit;
  let status;
  let pause;
  let label;
  const fields = [];
  const previewHints = [];
  let recordDraft = () => {};
  let plannedPhotos = {};

  class PendingError extends Error {}

  function message(text, state = 'info') {
    status.textContent = text;
    status.dataset.state = state;
  }

  async function fetchJSON(url, options = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(url, {cache: 'no-store', ...options, signal: controller.signal});
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return await response.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  function read(url, parameters) {
    return fetchJSON(url + '?' + new URLSearchParams(parameters));
  }

  function detail(id) {
    return read(DETAIL_URL, {action: 'obtener_servicio', id_servicio: id});
  }

  function serviceRecord(result) {
    return result && typeof result === 'object' && !Array.isArray(result) && !result.error &&
      result.ok !== false && (Object.hasOwn(result, 'patente') || Object.hasOwn(result, 'id_servicio'));
  }

  function writeKey(id, action = '') {
    return 'taller:aceite:write:' + id + ':' + page + ':' + action;
  }

  function hasWrite(id, action) {
    return session.getItem(writeKey(id, action)) !== null;
  }

  function hasPending() {
    const id = session.getItem('aceite_id') || session.getItem(NEW_ID_KEY);
    return Boolean(id && Object.keys(session).some(key =>
      key.startsWith(writeKey(id)) && session.getItem(key) !== 'confirmed'));
  }

  function pendingMessage() {
    return 'Confirmación pendiente. Comprueba el servidor antes de continuar. La consulta puede tardar en mostrar el cambio.';
  }

  function refreshControls() {
    const pending = hasPending();
    submit.disabled = busy || sealed;
    submit.textContent = pending ? 'Verificar guardado' : label;
    pause.hidden = !pending || busy || sealed;
    for (const {element, flag, initial} of fields) {
      element[flag] = initial || sealed || busy || pending;
    }
    for (const update of previewHints) update(pending || busy);
  }

  async function run(work) {
    if (busy || sealed) return;
    recordDraft();
    busy = true;
    refreshControls();
    message(hasPending() ? 'Verificando en el servidor…' : 'Preparando guardado…', 'saving');
    try {
      const result = await work();
      message(result || 'Guardado confirmado.', 'success');
    } catch (error) {
      const state = error instanceof PendingError ? 'pending' : 'error';
      message(error.message || 'No se pudo completar la operación. El borrador se conserva.', state);
    } finally {
      busy = false;
      refreshControls();
    }
  }

  function readReceipt(receipt) {
    try {
      const record = JSON.parse(receipt);
      if (!record || typeof record !== 'object') throw new Error();
      return record;
    } catch {
      throw new PendingError('Confirmación pendiente. El recibo local no se pudo leer. Revisa el servicio en el historial.');
    }
  }

  function verify(current, record, photoFields) {
    if (!serviceRecord(current)) return false;
    if (photoFields) {
      return record.before && photoFields.every(field =>
        current[field] && current[field] !== record.before[field]);
    }
    return record.fields?.length && record.fields.every(([field, value]) => {
      const actual = current[field] ?? '';
      const normalized = field === 'fecha_cierre' ? String(actual).slice(0, 10) : String(actual);
      return normalized === String(value);
    });
  }

  async function save(url, payload, {post = false, photos, closing = false} = {}) {
    const id = payload.id_servicio;
    const key = writeKey(id, payload.action);
    const receipt = session.getItem(key);
    if (receipt === 'confirmed') return;

    if (receipt) {
      const record = readReceipt(receipt);
      const current = await detail(id).catch(() => null);
      if (verify(current, record, photos) || (closing && isClosed(current))) {
        session.setItem(key, 'confirmed');
        return;
      }
      throw new PendingError(pendingMessage());
    }

    if (!navigator.onLine) throw new Error('Sin conexión. No se envió el formulario. Vuelve a intentarlo cuando se restablezca.');

    let before = null;
    if (photos || closing) {
      message('Consultando el servicio…', 'saving');
      const previous = await detail(id).catch(() => null);
      if (closing && isClosed(previous)) return;
      if (!serviceRecord(previous)) {
        throw new Error('No se pudo comprobar el estado previo del servicio. No se envió el formulario. Puedes reintentar.');
      }
      if (photos) before = Object.fromEntries(photos.map(field => [field, previous[field] || '']));
    }

    if (!navigator.onLine) throw new Error('Sin conexión. No se envió el formulario. Vuelve a intentarlo cuando se restablezca.');

    const values = photos ? null : Object.entries(payload)
      .filter(([name]) => name !== 'action' && name !== 'id_servicio');
    const record = {before, fields: values};
    session.setItem(key, JSON.stringify(record));
    message(photos ? 'Subiendo la evidencia…' : 'Guardando en el servidor…', 'saving');
    try {
      const result = post
        ? await fetchJSON(url, {method: 'POST', body: JSON.stringify(payload)})
        : await read(url, payload);
      if (result?.ok === true) {
        session.setItem(key, 'confirmed');
        return;
      }
    } catch {
      // Una respuesta perdida puede llegar después de que el servidor escriba.
    }

    message('Verificando en el servidor…', 'saving');
    const current = await detail(id).catch(() => null);
    if (verify(current, record, photos) || (closing && isClosed(current))) {
      session.setItem(key, 'confirmed');
      return;
    }
    throw new PendingError(pendingMessage());
  }

  function isClosed(record) {
    return serviceRecord(record) && String(record.estado ?? '').trim().toLowerCase() === 'cerrado';
  }

  function next(path) {
    session.setItem(RESUME_KEY, path);
    const id = session.getItem('aceite_id');
    session.removeItem('taller:aceite:draft:nuevo:' + page);
    if (id) session.removeItem('taller:aceite:draft:' + id + ':' + page);
    location.assign(path);
  }

  function closedId(id) {
    if (!id) return session.getItem(CLOSED_KEY);
    return session.getItem(writeKey(id, 'actualizar_servicio')) === 'confirmed' ? id : null;
  }

  function finish(id) {
    if (session.getItem('aceite_id') === id) {
      session.setItem(CLOSED_KEY, id);
      session.removeItem(RESUME_KEY);
      session.removeItem('aceite_id');
      const owned = ['taller:aceite:write:' + id + ':', 'taller:aceite:draft:' + id + ':'];
      for (const key of Object.keys(session)) {
        if (owned.some(prefix => key.startsWith(prefix))) session.removeItem(key);
      }
    }
    sealed = true;
    refreshControls();
  }

  function openImage(file) {
    const image = new Image();
    const url = URL.createObjectURL(file);
    return new Promise((resolve, reject) => {
      image.onload = () => {
        URL.revokeObjectURL(url);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('No se pudo abrir la foto. Selecciona una imagen JPEG o PNG.'));
      };
      image.src = url;
    });
  }

  async function compress(file) {
    if (file.type === 'image/svg+xml' || (file.type && !file.type.startsWith('image/'))) {
      throw new Error('Selecciona una foto con un formato de imagen compatible.');
    }
    const image = await openImage(file);
    const longest = Math.max(image.naturalWidth, image.naturalHeight);
    const limit = 1600;
    const ratio = Math.min(1, limit / longest);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    const context = canvas.getContext('2d', {alpha: false});
    if (!context || !Number.isFinite(ratio)) throw new Error('No se pudo preparar la foto.');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const jpeg = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    if (!jpeg || jpeg.type !== 'image/jpeg') throw new Error('No se pudo comprimir la foto. Selecciona otra imagen.');
    return ratio === 1 && jpeg.size >= file.size && /image\/(jpeg|png)/.test(file.type) ? file : jpeg;
  }

  async function encode(file) {
    if (!file) return '';
    message('Procesando y comprimiendo la foto…', 'saving');
    // Deja que el navegador pinte el estado antes de dibujar en el canvas.
    await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
    const optimized = await compress(file);
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = () => reject(new Error('No se pudo leer la foto procesada.'));
      reader.readAsDataURL(optimized);
    });
  }

  function setupPreview(field, draft, saveDraft) {
    const preview = document.createElement('img');
    preview.className = 'evidence-preview';
    preview.alt = 'Vista previa de la evidencia';
    preview.hidden = true;
    const reminder = document.createElement('small');
    reminder.textContent = 'Vuelve a seleccionar la foto de este borrador.';
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'btn btn-back';
    remove.textContent = 'Quitar foto del borrador';
    fields.push({element: remove, flag: 'disabled', initial: false});
    field.after(preview, reminder, remove);

    function updateHint(locked = hasPending()) {
      reminder.hidden = locked || !draft[field.id] || Boolean(field.files[0]);
      remove.hidden = locked || !draft[field.id];
    }
    previewHints.push(updateHint);

    function update() {
      if (preview.getAttribute('src')) URL.revokeObjectURL(preview.src);
      preview.removeAttribute('src');
      const file = field.files[0];
      preview.hidden = !file;
      if (file) preview.src = URL.createObjectURL(file);
      updateHint();
    }

    field.addEventListener('change', () => {
      draft[field.id] = Boolean(field.files.length);
      saveDraft();
      update();
    });
    remove.addEventListener('click', () => {
      field.value = '';
      draft[field.id] = false;
      saveDraft();
      update();
    });
    update();
  }

  function markProgress(resume, inService) {
    if (!step || !inService) return;
    const progress = document.createElement('progress');
    progress.max = 6;
    const resumed = Number(resume?.match(/paso([1-6])/)?.[1] || 0);
    progress.value = Math.min(step - 1, Math.max(0, resumed - 1));
    progress.setAttribute('aria-label', 'Etapas confirmadas');
    const heading = document.createElement('p');
    heading.textContent = 'Etapa ' + step + ' de 6';
    heading.append(progress);
    document.querySelector('h1, h2')?.after(heading);
  }

  function setup(button, work, {completed = false} = {}) {
    submit = button;
    label = button.textContent.trim();
    status = document.createElement('p');
    status.id = 'aceite-estado';
    status.className = 'app-status';
    status.setAttribute('role', 'status');
    pause = document.createElement('a');
    pause.className = 'btn btn-back';
    pause.href = 'checklist.html';
    pause.textContent = 'Pausar verificación';
    pause.setAttribute('aria-describedby', status.id);
    pause.title = 'Conserva el borrador y el envío pendiente para verificarlo más adelante';
    pause.hidden = true;
    button.after(status, pause);
    button.addEventListener('click', () => run(work));

    if (completed) return;
    const id = session.getItem('aceite_id');
    const inService = step || page === 'aceite_cierre.html';
    const resume = session.getItem(RESUME_KEY);
    markProgress(resume, inService);
    const missing = inService && !id;
    if (missing || (resume && resume !== page)) {
      sealed = true;
      message(missing ? 'No hay un servicio abierto en esta pestaña.' : 'Continúa desde la etapa pendiente del servicio.');
      const back = document.createElement('a');
      back.href = !missing && /^aceite_(paso[1-6]|cierre)\.html$/.test(resume)
        ? resume : 'aceite_nuevo.html';
      back.textContent = missing ? 'Abrir servicio' : 'Reanudar servicio';
      back.className = 'btn btn-back';
      status.after(back);
      refreshControls();
      return;
    }

    const draftKey = 'taller:aceite:draft:' + (inService ? id : 'nuevo') + ':' + page;
    let draft;
    try { draft = JSON.parse(session.getItem(draftKey) || '{}') || {}; } catch { draft = {}; }
    plannedPhotos = draft;
    const saveDraft = () => session.setItem(draftKey, JSON.stringify(draft));
    const inputs = [...document.querySelectorAll('input[id], textarea[id], select[id]')];
    const controls = [];
    for (const element of inputs) {
      const prop = element.type === 'checkbox' ? 'checked' : 'value';
      const flag = element.type === 'file' || element.type === 'checkbox' || element.tagName === 'SELECT'
        ? 'disabled' : 'readOnly';
      fields.push({element, flag, initial: element[flag]});
      if (element.type === 'file') {
        setupPreview(element, draft, saveDraft);
        continue;
      }
      if (Object.hasOwn(draft, element.id)) element[prop] = draft[element.id];
      controls.push({element, prop});
      element.addEventListener('input', () => {
        draft[element.id] = element[prop];
        saveDraft();
      });
    }

    recordDraft = () => {
      // Los valores dudosos corresponden a la solicitud original.
      if (hasPending()) return;
      for (const {element, prop} of controls) draft[element.id] = element[prop];
      saveDraft();
    };
    if (hasPending()) message(pendingMessage(), 'pending');
    refreshControls();
  }

  return {
    setup, save, hasWrite, next, closedId, finish, encode, message,
    expectsPhoto: id => Boolean(plannedPhotos[id])
  };
})();
