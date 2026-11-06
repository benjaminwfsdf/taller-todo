/* Cache static resources only; never API responses or private query pages. */
const CACHE_NAME='taller-static-v2';
const STATIC=['index.html','offline.html','assets/taller.css','assets/environment.js','assets/core.js','assets/shell.js','assets/dashboard.js','assets/oil.js','icons/icon-192.png','icons/icon-512.png','manifest.json'];
const base=self.registration.scope;
const local=path=>new URL(path,base).href;
function notification(title,body,data={}){return self.registration.showNotification(title||'Taller',{body:body||'Nueva alerta del taller',icon:local('icons/icon-192.png'),badge:local('icons/icon-192.png'),data:{url:data.url||local('clientes_turno.html')}});}
try{
  importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js','https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');
  firebase.initializeApp({apiKey:'AIzaSyDGZEc964LiBmPznahVJc0PCh7xUAzxxGc',authDomain:'taller-todo.firebaseapp.com',projectId:'taller-todo',storageBucket:'taller-todo.firebasestorage.app',messagingSenderId:'986114429526',appId:'1:986114429526:web:0179649bb1b60ceb8361f7'});
  firebase.messaging().onBackgroundMessage(payload=>{if(payload.notification)return;return notification(payload.data?.title,payload.data?.body,payload.data);});
}catch{/* CDN failure must not prevent PWA installation. */}
self.addEventListener('push',event=>{let data;try{data=event.data?.json()||{};}catch{data={body:event.data?.text()};}if(data.from||data.fcmMessageId)return;event.waitUntil(notification(data.title,data.body,data.data));});
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')self.skipWaiting();if(event.data?.type==='SEND_PUSH_NOTIFICATION'){const n=event.data.notification||{};event.waitUntil(notification(n.title,n.body,n.data));}});
self.addEventListener('notificationclick',event=>{event.notification.close();let url;try{url=new URL(event.notification.data?.url||'clientes_turno.html',base);if(url.origin!==self.location.origin)url=new URL('clientes_turno.html',base);}catch{url=new URL('clientes_turno.html',base);}event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(clients=>{const existing=clients.find(client=>client.url===url.href);return existing?existing.focus():self.clients.openWindow(url.href);}));});
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(STATIC.map(local)))));
// Activate naturally, avoiding reloads during active jobs.
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>(key.startsWith('taller-cache-')||key.startsWith('taller-static-'))&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||url.pathname.includes('/api/')||url.search)return;
 const isStatic=STATIC.some(path=>local(path)===url.href);if(request.mode!=='navigate'&&!isStatic)return;
 event.respondWith((async()=>{try{const response=await fetch(request);if(response.ok&&isStatic){const cache=await caches.open(CACHE_NAME);await cache.put(request,response.clone());}return response;}catch{const cached=await caches.match(request);if(cached)return cached;if(request.mode==='navigate')return await caches.match(local('offline.html'));return new Response('Sin conexión',{status:503});}})());
});
