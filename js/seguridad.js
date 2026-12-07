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

  async function digest(value) {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
    return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
  }

  return {html, photo, digest};
})();
