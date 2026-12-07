window.TallerReads = (() => {
  const callbacks = new Set();

  function jsonp(url, callback) {
    if (callbacks.has(callback)) return Promise.reject(new Error('Ya hay una consulta en curso.'));
    callbacks.add(callback);
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      function finish() {
        clearTimeout(timer);
        callbacks.delete(callback);
        delete window[callback];
        script.remove();
      }
      function fail() {
        finish();
        reject(new Error('La consulta de computadores no está disponible.'));
      }
      const timer = setTimeout(fail, 10000);
      window[callback] = data => {
        finish();
        if (Array.isArray(data)) resolve(data);
        else reject(new Error('La búsqueda devolvió una respuesta inesperada.'));
      };
      script.src = url + '&callback=' + encodeURIComponent(callback);
      script.onerror = fail;
      document.body.append(script);
    });
  }

  return {jsonp};
})();
