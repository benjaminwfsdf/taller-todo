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
  const topbar = document.querySelector('.topbar, .top');
  if (topbar) {
    if (!topbar.querySelector('img')) topbar.classList.add('app-brand-mark');
    topbar.after(offline);
  }
  addEventListener('online', connection);
  addEventListener('offline', connection);

  if (location.pathname.endsWith('/informe_dl.html') || location.pathname.endsWith('/informes.html')) return;
  function makeTableScrollable(table) {
    if (table.closest('.table-scroll') || !table.isConnected) return;
    const parent = table.parentElement;
    const wrapper = parent.matches('.table-wrap') && parent.children.length === 1
      ? parent : document.createElement('div');
    wrapper.classList.add('table-scroll');
    wrapper.tabIndex = 0;
    wrapper.setAttribute('role', 'region');
    wrapper.setAttribute('aria-label', table.caption?.textContent || 'Tabla con desplazamiento');
    if (wrapper !== parent) {
      table.before(wrapper);
      wrapper.append(table);
    }
  }

  document.querySelectorAll('table').forEach(makeTableScrollable);
  // Los resultados de búsqueda, ventas y reportes pueden aparecer después de la carga.
  const updates = new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node.matches('table')) makeTableScrollable(node);
        else node.querySelectorAll('table').forEach(makeTableScrollable);
      }
    }
  });
  updates.observe(document.body, {subtree: true, childList: true});
})();
