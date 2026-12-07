(() => {
  // Retira los datos que dejaron los accesos locales anteriores.
  for (const type of ['localStorage', 'sessionStorage']) {
    try {
      const storage = window[type];
      storage.removeItem('ga_auth_until');
      storage.removeItem('acceso_computadores');
      storage.removeItem('auth_until_ts');
    } catch {
      // La página sigue disponible si el navegador restringe el almacenamiento.
    }
  }

  const offline = document.createElement('p');
  offline.className = 'app-offline';
  offline.setAttribute('role', 'status');
  offline.textContent = 'Sin conexión. Las consultas y el guardado pueden quedar pendientes.';
  function connection() { offline.hidden = navigator.onLine; }
  connection();
  document.querySelector('.topbar, .top')?.after(offline);
  addEventListener('online', connection);
  addEventListener('offline', connection);

  if (location.pathname.endsWith('/informe_dl.html') || location.pathname.endsWith('/informes.html')) return;
  for (const table of document.querySelectorAll('table')) {
    const wrapper = document.createElement('div');
    wrapper.className = 'table-scroll';
    wrapper.tabIndex = 0;
    wrapper.setAttribute('role', 'region');
    wrapper.setAttribute('aria-label', table.caption?.textContent || 'Tabla con desplazamiento');
    table.before(wrapper);
    wrapper.append(table);
  }
})();
