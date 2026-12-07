(() => {
  const sections = [...document.querySelectorAll('.section-content')];
  const main = sections[0];
  const tools = document.getElementById('menu-tools');
  const search = document.getElementById('menu-search');
  const results = document.getElementById('menu-results');
  const shortcuts = document.getElementById('menu-shortcuts');
  let section = main;
  const storageKey = 'taller:menu:v2';
  let preferences = {favorites: [], recent: []};
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved?.favorites) && Array.isArray(saved?.recent)) preferences = saved;
  } catch { /* Preferencias opcionales. */ }

  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify(preferences)); } catch { /* Opcional. */ }
  }

  const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const items = sections.flatMap(group => [...group.querySelectorAll('article.card')].map(card => {
    const action = card.querySelector('.actions :is(a, button)');
    const link = action instanceof HTMLAnchorElement;
    const key = link ? action.getAttribute('href') : card.getAttribute('onclick')?.match(/'([^']+)'/)?.[1];
    const title = card.querySelector('.title').textContent.trim();
    card.removeAttribute('onclick');
    action.removeAttribute('onclick');
    const item = {group, key, title, text: normalize(card.textContent), card, action, link};
    if (!key) return null;
    action.addEventListener('click', () => remember(item));
    card.addEventListener('click', event => {
      if (!event.target.closest('a, button')) action.click();
    });
    if (link) {
      action.setAttribute('aria-label', 'Abrir ' + title);
      const star = document.createElement('button');
      star.type = 'button';
      star.className = 'menu-favorite';
      star.setAttribute('aria-label', 'Favorito: ' + title);
      star.addEventListener('click', () => {
        const list = preferences.favorites;
        preferences.favorites = list.includes(key) ? list.filter(value => value !== key) : [...list, key];
        persist();
        render();
      });
      item.star = star;
      action.after(star);
    }
    return item;
  })).filter(Boolean);

  function remember(item) {
    if (!item.link) {
      window.showSection(item.key);
      return;
    }
    preferences.recent = [item.key, ...preferences.recent.filter(key => key !== item.key)].slice(0, 6);
    persist();
    render();
  }

  function control(item) {
    const control = item.link ? document.createElement('a') : document.createElement('button');
    control.className = 'btn btn-sec';
    control.textContent = item.title;
    if (item.link) {
      control.href = item.action.href;
      control.target = item.action.target;
      control.rel = 'noopener';
    } else {
      control.type = 'button';
    }
    control.addEventListener('click', () => remember(item));
    return control;
  }

  function addList(parent, title, list) {
    if (!list.length) return;
    const heading = document.createElement('h2');
    heading.textContent = title;
    const row = document.createElement('div');
    row.className = 'menu-links';
    row.append(...list.map(control));
    parent.append(heading, row);
  }

  function render() {
    const query = normalize(search.value.trim());
    for (const item of items) {
      item.card.hidden = Boolean(query);
      if (!item.star) continue;
      const selected = preferences.favorites.includes(item.key);
      item.star.textContent = selected ? '★' : '☆';
      item.star.setAttribute('aria-pressed', String(selected));
    }
    results.replaceChildren();
    shortcuts.replaceChildren();
    if (query) {
      const found = items.filter(item => (section === main || item.group === section) && item.text.includes(query));
      if (found.length) addList(results, 'Resultados', found);
      else results.textContent = 'No se encontraron herramientas.';
    } else if (section === main) {
      const resolve = keys => keys.map(key => items.find(item => item.key === key)).filter(Boolean);
      addList(shortcuts, 'Accesos rápidos', resolve(preferences.favorites));
      addList(shortcuts, 'Recientes', resolve(preferences.recent));
    }
    tools.hidden = false;
  }

  function select(id, updateHistory) {
    const target = sections.find(group => group.id === id) || main;
    const changed = target !== section;
    section = target;
    for (const group of sections) group.classList.toggle('active', group === target);
    document.title = target.querySelector('h1, h2')?.textContent || 'Panel Principal';
    if (changed) search.value = '';
    search.setAttribute('aria-label', target === main ? 'Buscar módulos' : 'Buscar en este módulo');
    search.placeholder = target === main ? 'Buscar módulos y herramientas' : 'Buscar en este módulo';
    const url = new URL(location.href);
    if (target === main) url.searchParams.delete('section');
    else url.searchParams.set('section', target.id);
    if (updateHistory && changed) history.pushState({section: target.id}, '', url);
    render();
    if (changed) {
      window.scrollTo(0, 0);
      const heading = target.querySelector('h1, h2');
      heading?.setAttribute('tabindex', '-1');
      heading?.focus({preventScroll: true});
    }
  }

  window.showSection = id => select(id, true);
  const fromURL = () => select(new URLSearchParams(location.search).get('section'), false);
  addEventListener('popstate', fromURL);
  search.addEventListener('input', render);
  document.getElementById('menu-clear').addEventListener('click', () => {
    search.value = '';
    search.focus();
    render();
  });
  fromURL();
})();
