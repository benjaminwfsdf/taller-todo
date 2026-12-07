const CACHE = 'taller-cache-v2.1';
const SHELL = [
  '/index.html', '/offline.html', '/manifest.json', '/css/styles.css',
  '/js/pwa.js', '/js/ui.js', '/js/menu.js', '/icons/icon-192.png', '/icons/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(
    SHELL.map(path => new Request(path, {cache: 'reload'}))
  )));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('taller-cache-') && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || request.method !== 'GET') return;
  if (request.mode === 'navigate' && !url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(request, {cache: 'no-cache'}).catch(async () => {
      const cache = await caches.open(CACHE);
      return cache.match(url.pathname === '/' || url.pathname === '/index.html'
        ? '/index.html' : '/offline.html');
    }));
    return;
  }
  if (!url.search && SHELL.includes(url.pathname)) {
    event.respondWith(fetch(request).catch(() => caches.match(request)));
  }
});

function showNotification(notification) {
  const title = notification.title || 'Taller Todo';
  const body = notification.body || 'Aviso del taller';
  return self.registration.showNotification(title, {
    body,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: notification.data?.tipo || (title + ':' + body),
    data: notification.data
  });
}

self.addEventListener('notificationclick', event => {
  event.notification.close();
  let url = new URL('/clientes_turno.html', self.location.origin);
  try {
    const requested = new URL(event.notification.data?.url, self.location.origin);
    if (requested.origin === url.origin && requested.pathname !== '/recepcion.html') url = requested;
  } catch { /* Ruta predeterminada */ }
  event.waitUntil((async () => {
    const tabs = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
    const tab = tabs.find(client => client.url === url.href);
    return tab ? tab.focus() : self.clients.openWindow(url.href);
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SEND_PUSH_NOTIFICATION' && event.data.notification) {
    event.waitUntil(showNotification(event.data.notification));
  }
});

let firebaseReady = false;
try {
  importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js');
  importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');
  firebase.initializeApp({
    apiKey: "AIzaSyDGZEc964LiBmPznahVJc0PCh7xUAzxxGc",
    authDomain: "taller-todo.firebaseapp.com",
    projectId: "taller-todo",
    storageBucket: "taller-todo.firebasestorage.app",
    messagingSenderId: "986114429526",
    appId: "1:986114429526:web:0179649bb1b60ceb8361f7"
  });
  firebase.messaging().onBackgroundMessage(payload => {
    // Firebase ya presenta los mensajes que incluyen un bloque notification.
    if (!payload.notification) return showNotification({...payload.data, data: payload.data});
  });
  firebaseReady = true;
} catch { /* El funcionamiento sin conexión no depende de Firebase. */ }

self.addEventListener('push', event => {
  let payload;
  try { payload = event.data?.json(); } catch { return; }
  if (firebaseReady && payload?.from && payload?.fcmMessageId) return;
  if (payload) event.waitUntil(showNotification(payload));
});
