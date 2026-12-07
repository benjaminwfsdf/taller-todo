(() => {
  if (!('serviceWorker' in navigator)) return;

  function offerUpdate() {
    if (document.getElementById('app-update')) return;
    const notice = document.createElement('p');
    notice.id = 'app-update';
    notice.className = 'app-status app-update';
    notice.setAttribute('role', 'status');
    notice.textContent = 'Hay una versión nueva. Guarda tu trabajo y cierra las pestañas de Taller Todo para aplicarla.';
    document.body.append(notice);
  }

  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('/service-worker.js');
      if (registration.waiting && navigator.serviceWorker.controller) offerUpdate();
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) offerUpdate();
        });
      });
    } catch {
      // La aplicación web sigue disponible si el navegador bloquea el worker.
    }
  });
})();
