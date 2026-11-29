/* Menú superior: el submenú «+» ya viene armado en el HTML desde el build
   (cero mutaciones del DOM al cargar o al redimensionar). Aquí solo se
   controla abrir/cerrar y la flecha de retorno desde talleres. */
(function () {
  var more = document.querySelector('.menu .more');
  if (more) {
    var button = more.querySelector('button');
    function close() {
      if (more.dataset.open !== 'true') return;
      more.dataset.open = 'false';
      button.setAttribute('aria-expanded', 'false');
    }
    button.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = more.dataset.open === 'true';
      more.dataset.open = open ? 'false' : 'true';
      button.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
    document.addEventListener('click', close);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
    });
  }

  var header = document.querySelector('.site-header');
  var abrir = header && header.querySelector('.abrir-menu');
  if (abrir) {
    abrir.addEventListener('click', function () {
      var abierto = header.dataset.abierto === 'true';
      header.dataset.abierto = abierto ? 'false' : 'true';
      abrir.setAttribute('aria-expanded', abierto ? 'false' : 'true');
    });
  }
})();

/* Si se llegó a un proyecto compartido desde talleres, la flecha devuelve a talleres. */
(function () {
  var volver = document.querySelector('.volver-fila a[href$="proyectos.html"]');
  if (!volver) return;

  var desde = location.hash === '#desde-talleres';
  if (!desde && document.referrer) {
    try {
      desde = /\/talleres\.html$/.test(new URL(document.referrer).pathname);
    } catch (e) {}
  }
  if (!desde) return;

  volver.setAttribute('href',
    volver.getAttribute('href').replace(/proyectos\.html$/, 'talleres.html'));
})();
