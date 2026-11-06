const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..');const scratch=path.join(root,'work','browser-tests');fs.mkdirSync(scratch,{recursive:true});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const oilTest=process.env.OIL_TEST==='1';const records=new Map();let mutations=0;let rejectNext=false;
 const chrome=cp.spawn(process.env.BROWSER_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--no-sandbox','--disable-gpu','--disable-crash-reporter','--enable-logging=stderr','--no-first-run','--remote-debugging-pipe','--user-data-dir='+path.join(scratch,'chrome-pipe-'+process.pid),'about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe','pipe','pipe']});
 let seq=0,sessionId;const pending=new Map(),errors=[],requests=[];
 const call=(method,params={},browser=false)=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});chrome.stdio[3].write(JSON.stringify({id,method,params,...(!browser&&sessionId?{sessionId}:{})})+'\0');});
 const receive=async m=>{if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}return;}
  if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
  if(m.method==='Page.javascriptDialogOpening')await call('Page.handleJavaScriptDialog',{accept:false});
  if(m.method==='Fetch.requestPaused'){
   const p=m.params,u=new URL(p.request.url);if(u.hostname==='127.0.0.1'){const file=path.join(root,u.pathname==='/'?'index.html':u.pathname);const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json'};try{const body=oilTest&&u.pathname.endsWith('environment.js')?Buffer.from('window.TALLER_READ_ONLY=false;'):fs.readFileSync(file);await call('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:types[path.extname(file)]||'text/plain'}],body:body.toString('base64')});}catch{await call('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:404,body:''});}return;}
   if(oilTest&&u.hostname==='script.google.com'){
     const data=p.request.method==='POST'?JSON.parse(p.request.postData):Object.fromEntries(u.searchParams);let response;
     if(data.action==='obtener_servicio')response=records.get(data.id_servicio)||{error:'No encontrado'};
     else if(rejectNext){rejectNext=false;response={ok:false,error:'Fallo controlado de prueba'};}
     else{mutations++;let record=records.get(data.id_servicio)||{id_servicio:data.id_servicio};Object.assign(record,data);if(data.action==='subir_fotos')Object.assign(record,{p2_foto_aceite_url:'https://example.test/a.png',p2_foto_filtro_url:'https://example.test/f.png'});if(data.action==='subir_foto_paso4')record.p4_foto_filtro_url='https://example.test/filter.png';if(data.action==='subir_foto_paso6')record.p6_foto_final_url='https://example.test/final.png';records.set(data.id_servicio,record);response={ok:true};}
     await call('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'application/json'},{name:'Access-Control-Allow-Origin',value:'*'}],body:Buffer.from(JSON.stringify(response)).toString('base64')});return;
   }
   requests.push({url:u.origin+u.pathname,method:p.request.method});
   // All external traffic is blocked. This intentionally tests unavailable dependencies.
   await call('Fetch.failRequest',{requestId:p.requestId,errorReason:'InternetDisconnected'});
  }
 };
 let buffer='';chrome.stdio[4].on('data',data=>{buffer+=data.toString();let pos;while((pos=buffer.indexOf('\0'))>=0){const message=buffer.slice(0,pos);buffer=buffer.slice(pos+1);if(message)receive(JSON.parse(message)).catch(console.error);}});
 chrome.on('exit',code=>{if(code)console.error('Browser exit',code);});
 const target=await call('Target.createTarget',{url:'about:blank'},true);sessionId=(await call('Target.attachToTarget',{targetId:target.targetId,flatten:true},true)).sessionId;
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Network.setBypassServiceWorker',{bypass:true});await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:"window.__errors=[];addEventListener('unhandledrejection',e=>window.__errors.push(String(e.reason)));"});
 const evaluate=async expression=>(await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})).result?.value;
 if(oilTest){
   const go=async f=>{await call('Page.navigate',{url:'http://127.0.0.1:4173/'+f});await pause(350);};
   const click=async()=>{await evaluate("document.querySelector('#oil-save').click()");await pause(400);};
   const fill=async data=>evaluate(`Object.entries(${JSON.stringify(data)}).forEach(([key,value])=>{const el=document.getElementById(key);if(el.type==='checkbox')el.checked=value;else el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));})`);
   const at=async file=>assert.equal(await evaluate('location.pathname'),'/'+file,await evaluate("document.querySelector('.work-notice')?.textContent"));
   await go('aceite_nuevo.html');await evaluate('sessionStorage.clear()');await go('aceite_nuevo.html');
   await click();assert.equal(mutations,0);await at('aceite_nuevo.html');
   await fill({patente:'TEST12',tecnico:'PRUEBA LOCAL',km:'80000',telefono:'56912345678'});
   await evaluate("document.querySelector('#oil-save').click();document.querySelector('#oil-save').click()");await pause(400);await at('aceite_paso1.html');assert.equal(mutations,1);
   await fill({luz:true});await click();await at('aceite_paso1.html');assert.equal(mutations,1);
   await fill({observaciones:'Condición de prueba local'});rejectNext=true;await click();await at('aceite_paso1.html');assert.match(await evaluate("document.querySelector('.work-notice').textContent"),/Fallo controlado/);
   await click();await at('aceite_paso2.html');await click();await at('aceite_paso2.html');
   const filePath=path.join(root,'icons/icon-192.png');await call('DOM.enable');const doc=await call('DOM.getDocument');
   for(const selector of ['#fotoAceite','#fotoFiltro']){const node=await call('DOM.querySelector',{nodeId:doc.root.nodeId,selector});await call('DOM.setFileInputFiles',{nodeId:node.nodeId,files:[filePath]});}
   await pause(300);assert.equal(await evaluate("document.querySelectorAll('.work-preview:not([hidden])').length"),2);
   await go('aceite_paso2.html');assert.equal(await evaluate("document.querySelectorAll('.work-preview:not([hidden])').length"),2);
   await click();await at('aceite_paso3.html');await fill({temp:true,tapon:true,drenado:true,estado_tapon:'Bueno',obs:'Borrador conservado'});await go('aceite_paso3.html');assert.equal(await evaluate("document.getElementById('obs').value"),'Borrador conservado');await click();await at('aceite_paso4.html');
   await click();await at('aceite_paso4.html');await fill({filtro_viejo:true,sello_viejo:true,filtro_nuevo:true});await click();await at('aceite_paso5.html');
   await fill({tipo:'5W-30',norma:'ACEA C3',cantidad:'-1'});await click();await at('aceite_paso5.html');await fill({cantidad:'4.5'});await click();await at('aceite_paso6.html');
   await fill({motor:true,luz:true,fugas:true,nivel:true});await click();await at('aceite_cierre.html');await fill({kmprox:'1000'});await click();assert.equal(await evaluate("document.getElementById('qrbox').style.display"),'');await fill({kmprox:'90000',obs:'Prueba solo en memoria'});await click();assert.equal(await evaluate("document.getElementById('qrbox').style.display"),'block');assert.match(await evaluate("document.getElementById('link').textContent"),/aceite_publico.html\?id=/);const before=mutations;await click();assert.equal(mutations,before);
   console.log(JSON.stringify({flow:'creation → six steps → close → public link',result:'PASS',simulatedWrites:mutations,realWrites:0,checks:['validation','double click','API rejection','photo preview','photo draft restore','photo server readback','draft restore','positive liters','closing mileage','confirmed close','duplicate close blocked']},null,2));await call('Browser.close',{},true);return;
 }
 const pages=fs.readdirSync(root).filter(f=>f.endsWith('.html'));const report=[];
 for(const width of [1440,390]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width===390});
  for(const file of pages){errors.length=0;await call('Page.navigate',{url:'http://127.0.0.1:4173/'+file});await pause(240);
   const result=await evaluate(`({title:document.title,width:innerWidth,scroll:document.documentElement.scrollWidth,heading:document.querySelector('h1')?.textContent,errors:window.__errors,body:!!document.body})`);
   report.push({file,width,...result,runtimeErrors:[...errors]});
   if(file==='index.html'){const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(path.join(scratch,`dashboard-${width}.png`),Buffer.from(shot.data,'base64'));}
  }
 }
 fs.writeFileSync(path.join(scratch,'browser-report.json'),JSON.stringify({report,blockedRequests:requests.length},null,2));
 console.log(JSON.stringify({pages:report.length,overflow:report.filter(x=>x.scroll>x.width+1).map(x=>({file:x.file,width:x.width,scroll:x.scroll})),errors:report.filter(x=>x.runtimeErrors?.length||x.errors?.length).map(x=>({file:x.file,width:x.width,errors:x.errors,runtime:x.runtimeErrors})),blockedRequests:requests.length},null,2));await call('Browser.close',{},true);
}
main().catch(e=>{console.error(e);process.exit(1);});

