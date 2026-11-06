/* No API contract is inferred here. Callers select read/write confirmation. */
window.Taller = (() => {
  'use strict';
  if(window.TALLER_READ_ONLY){
    const nativeFetch=window.fetch.bind(window);
    const readActions=new Set(['buscarPorPatente','buscar_por_patente','obtener_servicio','recordatorios_por_patente','obtenerClientes','obtenerComputadores','buscarComputador','listInventory','listWorkers','searchWorker','generateReport','search','ping']);
    window.fetch=(input,options={})=>{
      const url=new URL(typeof input==='string'?input:input.url,location.href);
      if(url.hostname==='script.google.com'){
        let action=url.searchParams.get('action')||url.searchParams.get('funcion')||url.searchParams.get('accion');
        if(options.body){try{const data=JSON.parse(String(options.body));action=data.action||data.funcion||data.accion||action;}catch{const data=new URLSearchParams(options.body);action=data.get('action')||data.get('funcion')||data.get('accion')||action;}}
        const method=(options.method||'GET').toUpperCase();
        if((action&&!readActions.has(action))||(!action&&method!=='GET'))return Promise.reject(new Error('Preview de solo lectura: esta operación no se envió al servidor.'));
      }
      return nativeFetch(input,options);
    };
  }
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safeURL = value => { try { const u = new URL(value, location.href); return ['https:','http:'].includes(u.protocol) ? u.href : '#'; } catch { return '#'; } };
  function notify(message) { let el=document.getElementById('work-status'); if(!el){el=document.createElement('div');el.id='work-status';el.className='work-status';el.setAttribute('role','status');document.body.append(el);} el.textContent=message; }
  async function request(url, options={}, confirm=false) {
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),45000);
    try {
      const response = await fetch(url,{...options,cache:'no-store',signal:controller.signal});
      if(!response.ok || response.type==='opaque') throw new Error('El servidor no entregó una confirmación legible. Revisa el registro antes de reenviar.');
      let data; try {data=await response.json();} catch {throw new Error('Respuesta inesperada del servidor. No se puede confirmar el guardado.');}
      if(data?.ok===false || data?.error) throw new Error(String(data.error || data.message || 'El servidor rechazó la operación.'));
      if(confirm && data?.ok!==true) throw new Error('No se recibió ok: true. Verifica el registro antes de reenviar.');
      return data;
    } catch(error) {
      if(error.name==='AbortError') throw new Error('Se agotó el tiempo de espera. El servidor podría haber recibido los datos; consulta el historial antes de repetir.');
      throw error;
    } finally {clearTimeout(timer);}
  }
  async function exclusive(key, operation) {
    if(exclusive.pending.has(key)) return;
    exclusive.pending.add(key);
    try {return await operation();} finally {exclusive.pending.delete(key);}
  }
  exclusive.pending=new Set();
  async function sendLegacy(url,options){
    if(window.TALLER_READ_ONLY)throw new Error('Preview de solo lectura: no se enviaron datos al servidor.');
    const payload=String(options.body||'');
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(url+payload));
    const key='taller:pending:'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
    if(sessionStorage.getItem(key))throw new Error('Este envío ya está pendiente de confirmación. Consulta el registro antes de repetirlo.');
    if(!navigator.onLine)throw new Error('Sin conexión. No se enviaron datos.');
    sessionStorage.setItem(key,'pending');
    try{await fetch(url,options);}catch{throw new Error('No se pudo confirmar el envío. Consulta el registro antes de repetir; podría haberse guardado.');}
    throw new Error('Envío realizado sin confirmación legible del servidor. Los datos se conservan. Consulta el registro antes de repetir.');
  }
  return {escape,safeURL,notify,request,exclusive,sendLegacy};
})();
