(() => {
  'use strict';
  const page=location.pathname.split('/').pop() || 'index.html';
  const publicPages=['aceite_publico.html','cliente.html','informe_dl.html','panel_clientes.html'];
  if(window.TALLER_READ_ONLY&&!publicPages.includes(page)){const banner=document.createElement('div');banner.className='work-preview-banner';banner.textContent='PREVIEW · Solo lectura. Las altas, cambios y fotografías no se envían a producción.';document.body.prepend(banner);}
  const icon='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></svg>';
  if(!publicPages.includes(page)) {
    document.body.classList.add('work-shell');
    const nav=document.createElement('nav'); nav.className='work-nav';nav.id='work-nav';nav.setAttribute('aria-label','Módulos del taller');
    nav.innerHTML='<a class="work-brand" href="index.html"><img src="icons/icon-192.png" alt=""><span>EL SEÑOR<br>DE LOS ESCÁNER</span></a><small>ESPACIO DE TRABAJO</small>';
    const links=[['index.html','Panel principal'],['gestion_autos.html','Vehículos y clientes'],['checklist.html','Cambios de aceite'],['dpf_off.html','Computadores y DPF'],['buscar_informe.html','Informes técnicos'],['aceite.html','Inventario y ventas'],['clientes_turno.html','Recepción y turnos']];
    for(const [href,label] of links){const a=document.createElement('a');a.href=href;a.innerHTML=icon; a.append(document.createTextNode(label));if(page===href)a.setAttribute('aria-current','page');nav.append(a);}
    const status=document.createElement('div');status.className='work-connection';nav.append(status);
    function connection(){status.textContent=navigator.onLine?'● Con conexión · guardados requieren servidor':'● Sin conexión · no se enviarán datos';status.classList.toggle('offline',!navigator.onLine);}connection();addEventListener('online',connection);addEventListener('offline',connection);
    const mobile=document.createElement('div');mobile.className='work-mobile';mobile.innerHTML='<span>EL SEÑOR DE LOS ESCÁNER</span><button type="button" aria-expanded="false" aria-controls="work-nav">Menú</button>';
    const toggle=()=>{const open=nav.classList.toggle('open');mobile.querySelector('button').setAttribute('aria-expanded',String(open));};mobile.querySelector('button').onclick=toggle;
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open'))toggle();});
    document.addEventListener('click',e=>{if(nav.classList.contains('open')&&!nav.contains(e.target)&&!mobile.contains(e.target))toggle();});
    document.body.prepend(nav,mobile);
    const content=document.querySelector('main,.wrapper,.container');if(content){content.id ||= 'work-content';const skip=document.createElement('a');skip.className='work-skip';skip.href='#'+content.id;skip.textContent='Saltar al contenido';content.tabIndex=-1;document.body.prepend(skip);}
  }
  document.querySelectorAll('label:not([for])').forEach(label=>{const input=label.nextElementSibling?.matches('input,select,textarea')?label.nextElementSibling:label.parentElement.querySelector('input');if(input?.id)label.htmlFor=input.id;});
  document.querySelectorAll('input,textarea,select').forEach(el=>{if(!el.labels?.length&&!el.hasAttribute('aria-label'))el.setAttribute('aria-label',el.placeholder || el.id || 'Campo');});
  document.querySelectorAll('a[target="_blank"]').forEach(a=>a.rel='noopener noreferrer');
  function tables(){document.querySelectorAll('table').forEach(table=>{if(table.closest('.print-area,#hojaInforme'))return;const headers=[...table.querySelectorAll('thead th')].map(x=>x.textContent.trim());if(headers.length){table.classList.add('work-cards');table.querySelectorAll('tbody tr').forEach(tr=>[...tr.cells].forEach((cell,i)=>{if(cell.dataset.label!==headers[i])cell.dataset.label=headers[i]||'';}));}if(!table.parentElement.classList.contains('work-table-scroll')){const wrap=document.createElement('div');wrap.className='work-table-scroll';table.before(wrap);wrap.append(table);}});}
  tables();new MutationObserver(tables).observe(document.body,{childList:true,subtree:true});
  if('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js').catch(()=>Taller.notify('No se pudo activar el modo instalable. Puedes seguir usando la web.'));
  addEventListener('unhandledrejection',()=>Taller.notify('No se pudo completar la operación. Revisa la conexión y consulta el registro antes de repetir un envío.'));
})();
