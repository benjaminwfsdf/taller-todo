window.TallerSecurity = (() => {
  const escapes = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};

  function html(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => escapes[character]);
  }

  function photo(value) {
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' || url.protocol === 'http:') return html(url.href);
    } catch { /* URL inválida. */ }
    return '';
  }

  return {html, photo};
})();
