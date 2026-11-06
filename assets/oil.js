/* Existing Apps Script endpoints and column names are retained. */
(() => {
  'use strict';
  const config=window.OIL_CONFIG;
  const step=config.step;
  const $=id=>document.getElementById(id);
  const value=id=>$(id).value.trim();
  const checked=id=>$(id).checked;
  const steps=['Recepción','Inspección','Evidencia','Drenaje','Filtro','Relleno','Verificación','Cierre'];
  let id=sessionStorage.getItem('aceite_id');
  const key=()=>`taller:oil:${id||'new'}:${step}`;
  let busy=false,dirty=false;
  const files=new Map();
  const card=document.querySelector('.card');
  const notice=document.createElement('div');notice.className='work-notice';notice.setAttribute('role','alert');card.prepend(notice);
  const progress=document.createElement('section');progress.className='work-progress';progress.setAttribute('aria-label','Progreso del cambio de aceite');
  progress.innerHTML=`<strong>${step===0?'Nuevo servicio':`Paso ${step} de 7`} · ${steps[step]}</strong><progress max="7" value="${step}" aria-label="Paso ${step} de 7"></progress><div class="work-step-list">${steps.map((s,i)=>`<span ${i===step?'aria-current="step"':''} class="${i<step?'done':''}">${i}. ${s}</span>`).join('')}</div>`;
  document.querySelector('.header').after(progress);
  const back=document.createElement('a');back.className='work-back';back.href=step>1?`aceite_paso${step-1}.html`:'checklist.html';back.textContent=step>1?'← Volver al paso anterior':'← Volver a servicios';card.append(back);
  const fields=[...card.querySelectorAll('input:not([type=file]),textarea,select')];
  function draft(){const data={};fields.forEach(el=>data[el.id]=el.type==='checkbox'?el.checked:el.value);try{sessionStorage.setItem(key(),JSON.stringify(data));}catch{notice.textContent='No hay espacio para conservar el borrador. Mantén esta pantalla abierta.';}}
  try{const data=JSON.parse(sessionStorage.getItem(key())||'{}');fields.forEach(el=>{if(data[el.id]!==undefined){if(el.type==='checkbox')el.checked=data[el.id];else el.value=data[el.id];}});}catch{notice.textContent='No se pudo restaurar el borrador local.';}
  fields.forEach(el=>el.addEventListener('input',()=>{dirty=true;draft();}));
  addEventListener('beforeunload',e=>{if(busy){e.preventDefault();e.returnValue='';}});
  const completeKey=()=>`taller:oil:progress:${id}`;
  const completed=()=>Number(sessionStorage.getItem(completeKey())||0);
  const closedKey=()=>`taller:oil:closed:${id}`;
  let blocked=false;
  if(window.TALLER_READ_ONLY){notice.textContent='Preview de solo lectura. Puedes revisar este formulario; guardar requiere autorización para usar un backend de pruebas.';blocked=true;}
  if(step>0&&!id){notice.textContent='No hay un servicio activo en esta pestaña. Inicia uno desde el menú de cambios de aceite.';blocked=true;}
  if(step>1 && completed()<step-1){notice.textContent='Completa y confirma el paso anterior antes de avanzar. Tus datos se conservarán en esta pestaña.';blocked=true;back.href=`aceite_paso${Math.max(1,completed()+1)}.html`;back.textContent='← Ir al paso pendiente';}
  const button=card.querySelector('button');button.id='oil-save';button.removeAttribute('onclick');
  button.disabled=blocked;
  function fail(message){notice.textContent=message;notice.scrollIntoView({block:'nearest',behavior:'smooth'});}
  const get=(params,confirm=false)=>Taller.request(config.endpoint+'?'+new URLSearchParams(params),{},confirm);
  const post=payload=>Taller.request(config.endpoint,{method:'POST',body:JSON.stringify(payload)},true);
  const readService=()=>Taller.request(config.detailEndpoint+'?'+new URLSearchParams({action:'obtener_servicio',id_servicio:id}));
  function db(){return new Promise((resolve,reject)=>{const req=indexedDB.open('taller-oil-drafts',1);req.onupgradeneeded=()=>req.result.createObjectStore('photos');req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);});}
  async function photoStore(action,name,file){const database=await db();return new Promise((resolve,reject)=>{const tx=database.transaction('photos',action==='get'?'readonly':'readwrite');const store=tx.objectStore('photos');const storageKey=`${id}:${step}:${name}`;const req=action==='put'?store.put(file,storageKey):action==='delete'?store.delete(storageKey):store.get(storageKey);tx.oncomplete=()=>{database.close();resolve(req.result);};tx.onerror=()=>{database.close();reject(tx.error);};});}
  const photoInputs=[...card.querySelectorAll('input[type=file]')];
  const photoReady=Promise.all(photoInputs.map(async input=>{
    const img=document.createElement('img');img.className='work-preview';img.hidden=true;img.alt='Vista previa de la fotografía seleccionada';
    const status=document.createElement('p');status.className='work-photo-status';status.textContent='Sin fotografía seleccionada.';input.after(img,status);
    const camera=document.createElement('input');camera.type='file';camera.accept='image/*';camera.capture='environment';camera.hidden=true;camera.setAttribute('aria-label','Tomar fotografía con cámara');
    const cameraButton=document.createElement('button');cameraButton.type='button';cameraButton.textContent='Usar cámara';cameraButton.className='btn';cameraButton.onclick=()=>camera.click();status.after(cameraButton,camera);
    let previewURL;
    function preview(file){if(previewURL)URL.revokeObjectURL(previewURL);previewURL=URL.createObjectURL(file);img.src=previewURL;img.hidden=false;status.textContent='Seleccionada · pendiente de confirmar en el servidor';files.set(input.id,file);}
    async function select(file){if(!file)return;if(!/^image\/(jpeg|png|webp|gif|heic|heif)$/.test(file.type)||file.size>10*1024*1024){fail('Usa una imagen JPG, PNG, WebP o HEIC de hasta 10 MB.');return;}preview(file);dirty=true;try{await photoStore('put',input.id,file);}catch{fail('La foto está seleccionada, pero no se pudo conservar localmente. No cierres esta pantalla antes de guardarla.');}}
    input.onchange=()=>select(input.files[0]);camera.onchange=()=>select(camera.files[0]);
    try{const saved=await photoStore('get',input.id);if(saved)preview(saved);}catch{/* Browser private mode can disable IndexedDB. */}
  }));
  function toBase64(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(new Error('No se pudo leer la fotografía. Selecciónala nuevamente.'));reader.readAsDataURL(file);});}
  const photoFields={2:['p2_foto_aceite_url','p2_foto_filtro_url'],4:['p4_foto_filtro_url'],6:['p6_foto_final_url']};
  async function confirmPhotos(before={}){const record=await readService();if(record?.id_servicio && String(record.id_servicio)!==id)throw new Error('El servidor devolvió otro servicio. No se avanzará.');if(!photoFields[step].every(field=>typeof record?.[field]==='string'&&/^https:\/\//.test(record[field])&&record[field]!==before[field]))throw new Error('No se encontraron todas las fotografías nuevas guardadas en el servicio. No se avanzará.');return record;}
  // A pending upload is never resent automatically: a timeout may follow a successful write.
  const pendingKey=()=>`taller:oil:upload:${id}:${step}`;
  async function upload(payload){
    if(sessionStorage.getItem(pendingKey())){await confirmPhotos(JSON.parse(sessionStorage.getItem(pendingKey())));return;}
    const before=await readService();
    if(!before || before.error)throw new Error('No se pudo consultar el servicio antes de subir fotos.');
    sessionStorage.setItem(pendingKey(),JSON.stringify(Object.fromEntries(photoFields[step].map(field=>[field,before[field]||'']))));
    await post(payload);
    await confirmPhotos(before);
  }
  async function clearPhotos(){for(const input of photoInputs)try{await photoStore('delete',input.id);}catch{} sessionStorage.removeItem(pendingKey());}
  const yes=id=>checked(id)?'SI':'NO';
  const requireChecks=ids=>{if(!ids.every(checked))throw new Error('Confirma todas las verificaciones antes de guardar.');};
  function localDate(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
  function showQR(){const url=new URL('aceite_publico.html',location.href);url.searchParams.set('id',id);$('link').textContent=url.href;$('qrbox').style.display='block';if(window.QRious)new QRious({element:$('qr'),value:url.href,size:220});else fail('Servicio cerrado y confirmado. El generador QR no está disponible; puedes copiar el enlace.');button.disabled=true;button.textContent='Servicio cerrado';}
  const copyButton=$('qrbox')?.querySelector('button');if(copyButton){copyButton.removeAttribute('onclick');copyButton.onclick=async()=>{try{await navigator.clipboard.writeText($('link').textContent);Taller.notify('Enlace copiado.');}catch{Taller.notify('No se pudo copiar. Selecciona el enlace y cópialo manualmente.');}};}
  if(step===7&&sessionStorage.getItem(closedKey())){blocked=true;showQR();}
  if(step===0){$('patente').maxLength=10;$('km').inputMode='numeric';$('telefono').inputMode='tel';$('telefono').maxLength=11;['patente','tecnico'].forEach(name=>$(name).addEventListener('input',()=>{$(name).value=$(name).value.toUpperCase();draft();}));}
  button.addEventListener('click',async()=>{
    if(busy||blocked)return;
    busy=true;button.disabled=true;const label=button.textContent;button.textContent='Verificando y guardando…';notice.textContent='';draft();
    try{
      await photoReady;
      if(!navigator.onLine)throw new Error('Sin conexión. Conservamos el borrador; vuelve a intentar cuando tengas internet.');
      if(step===0){
        const patente=value('patente').toUpperCase().replace(/[\s-]/g,'');const tecnico=value('tecnico').toUpperCase();const km=value('km').replace(/\./g,'');const telefono=value('telefono').replace(/[\s+]/g,'');
        if(!/^[A-Z0-9]{5,8}$/.test(patente)||!tecnico||!/^\d+$/.test(km)||!Number.isSafeInteger(Number(km)))throw new Error('Ingresa una patente válida, técnico y kilometraje entero igual o mayor a cero.');
        if(!/^569\d{8}$/.test(telefono))throw new Error('El teléfono debe tener 569 seguido de 8 dígitos.');
        const pending=sessionStorage.getItem('taller:oil:creation');
        if(pending){fail('Hay una creación pendiente de confirmar. Consulta el historial por patente antes de iniciar otro servicio.');return;}
        if(id&&!sessionStorage.getItem(closedKey())){fail('Ya hay un servicio activo. Continúalo desde el acceso que aparece abajo.');back.href=`aceite_paso${Math.min(6,Math.max(1,completed()+1))}.html`;back.textContent='Continuar servicio activo';return;}
        const date=new Date();const stamp=[date.getFullYear(),date.getMonth()+1,date.getDate(),date.getHours(),date.getMinutes(),date.getSeconds()].map((v,i)=>i?String(v).padStart(2,'0'):v).join('');
        const newID=`ACEITE-${stamp}-${patente}`;
        sessionStorage.setItem('taller:oil:creation',JSON.stringify({id:newID,patente}));
        await get({action:'nuevo_servicio',id_servicio:newID,patente,km_inicial:km,tecnico,telefono},true);
        id=newID;sessionStorage.setItem('aceite_id',id);sessionStorage.setItem(`taller:oil:km:${id}`,km);sessionStorage.removeItem('taller:oil:creation');sessionStorage.removeItem('taller:oil:new:0');
      }else if(step===1){
        const obs=value('observaciones');if(['luz','fugas','nivel'].some(checked)&&obs.length<5)throw new Error('Describe la condición previa en al menos 5 caracteres.');
        await get({action:'actualizar_servicio',id_servicio:id,p1_testigo_aceite:yes('luz'),p1_fugas_previas:yes('fugas'),p1_nivel_bajo:yes('nivel'),p1_observaciones:obs},true);
      }else if(step===2){
        if(!files.get('fotoAceite')||!files.get('fotoFiltro'))throw new Error('Selecciona la foto del aceite sellado y la del filtro nuevo.');
        await upload({action:'subir_fotos',id_servicio:id,foto_aceite:await toBase64(files.get('fotoAceite')),foto_filtro:await toBase64(files.get('fotoFiltro'))});await clearPhotos();
      }else if(step===3){
        requireChecks(['temp','tapon','drenado']);if(!value('estado_tapon'))throw new Error('Selecciona el estado del tapón o arandela.');
        await get({action:'actualizar_servicio',id_servicio:id,p3_motor_temperatura_ok:yes('temp'),p3_tapon_retirado:yes('tapon'),p3_drenado_completo:yes('drenado'),p3_estado_tapon:value('estado_tapon'),p3_observaciones:value('obs')},true);
      }else if(step===4){
        requireChecks(['filtro_viejo','sello_viejo','filtro_nuevo']);await post({action:'actualizar_servicio',id_servicio:id,p4_filtro_viejo_retirado:'SI',p4_sello_viejo_retirado:'SI',p4_filtro_nuevo_instalado:'SI'});
        if(files.get('fotoFiltro')){await upload({action:'subir_foto_paso4',id_servicio:id,foto_filtro_instalado:await toBase64(files.get('fotoFiltro'))});await clearPhotos();}
      }else if(step===5){
        const cantidad=Number(value('cantidad'));if(!value('tipo')||!value('norma')||!Number.isFinite(cantidad)||cantidad<=0)throw new Error('Indica tipo, norma y una cantidad de aceite mayor a cero.');
        await get({action:'actualizar_servicio',id_servicio:id,aceite_tipo:value('tipo'),aceite_norma:value('norma'),aceite_cantidad_litros:value('cantidad')},true);
      }else if(step===6){
        requireChecks(['motor','luz','fugas','nivel']);await post({action:'actualizar_servicio',id_servicio:id,p6_motor_ok:'SI',p6_testigo_aceite_ok:'SI',p6_sin_fugas:'SI',p6_nivel_final_ok:'SI'});
        if(files.get('fotoFinal')){await upload({action:'subir_foto_paso6',id_servicio:id,foto_final:await toBase64(files.get('fotoFinal'))});await clearPhotos();}
      }else if(step===7){
        const next=Number(value('kmprox'));const initial=Number(sessionStorage.getItem(`taller:oil:km:${id}`)||0);
        if(!Number.isSafeInteger(next)||next<=initial)throw new Error('Indica el kilometraje total del próximo cambio, mayor al kilometraje de ingreso.');
        const record=await readService();
        if(record?.estado!=='cerrado')await get({action:'actualizar_servicio',id_servicio:id,observaciones_finales:value('obs').toUpperCase(),proximo_servicio_km:value('kmprox'),fecha_cierre:localDate(),estado:'cerrado'},true);
        const confirmed=await readService();if(confirmed?.estado!=='cerrado')throw new Error('No se pudo verificar el cierre en el servidor. Consulta el historial antes de repetir.');
        sessionStorage.setItem(closedKey(),'true');dirty=false;showQR();return;
      }
      sessionStorage.setItem(completeKey(),String(Math.max(completed(),step)));dirty=false;
      location.href=step===6?'aceite_cierre.html':`aceite_paso${step+1}.html`;
    }catch(error){fail(error.message || 'No se pudo confirmar la operación. Conservamos los datos.');}
    finally{busy=false;if(step!==7||!sessionStorage.getItem(closedKey())){button.disabled=blocked;button.textContent=label;}}
  });
  // Recover an uncertain creation by reading the existing record, never by resending it.
  if(step===0&&sessionStorage.getItem('taller:oil:creation')){
    const recover=document.createElement('button');recover.className='btn';recover.textContent='Comprobar creación pendiente';card.append(recover);
    recover.onclick=async()=>{recover.disabled=true;try{const pending=JSON.parse(sessionStorage.getItem('taller:oil:creation'));const record=await Taller.request(config.detailEndpoint+'?'+new URLSearchParams({action:'obtener_servicio',id_servicio:pending.id}));if(String(record?.id_servicio)!==pending.id)throw new Error('No se encontró una confirmación del servicio. Requiere revisión del backend; no se reenviará.');sessionStorage.setItem('aceite_id',pending.id);sessionStorage.removeItem('taller:oil:creation');location.href='aceite_paso1.html';}catch(e){fail(e.message);}finally{recover.disabled=false;}};
  }
})();
