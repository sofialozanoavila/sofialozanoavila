/* Al pulsar una fotografía del catálogo se abre a pantalla completa.
   Se cierra con otro clic, con Escape o con la cruz.

   Si la pieza tiene más fotos (data-galeria-1, data-galeria-2…), la
   ampliada lleva flechas y debajo el carrete con todas: se pasa de una a
   otra con las flechas, con las teclas ← → o deslizando el dedo. */
(function () {
  var fotos = document.querySelectorAll('[data-ampliar]');
  if (!fotos.length) return;

  var capa = document.createElement('div');
  capa.className = 'ampliada';
  capa.setAttribute('role', 'dialog');
  capa.setAttribute('aria-modal', 'true');
  capa.hidden = true;
  capa.innerHTML = '<button class="cerrar" type="button" aria-label="Cerrar">×</button>'
                 + '<div class="lamina"><img alt=""></div>'
                 + '<button class="paso antes" type="button" aria-label="Anterior">←</button>'
                 + '<button class="paso despues" type="button" aria-label="Siguiente">→</button>'
                 + '<div class="carrete"></div>';
  document.body.appendChild(capa);
  var grande = capa.querySelector('.lamina img');
  var carrete = capa.querySelector('.carrete');
  var lista = [], actual = 0, nombre = '';

  function galeria(img) {
    var rutas = [img.currentSrc || img.src];
    for (var n = 1; img.getAttribute('data-galeria-' + n); n++) {
      // resuelta contra la página, como la haría el navegador con un src
      var a = document.createElement('a');
      a.href = img.getAttribute('data-galeria-' + n);
      rutas.push(a.href);
    }
    return rutas;
  }

  function mostrar(i) {
    actual = (i + lista.length) % lista.length;
    grande.src = lista[actual];
    grande.alt = nombre + (lista.length > 1 ? ' (' + (actual + 1) + '/' + lista.length + ')' : '');
    var minis = carrete.children;
    for (var k = 0; k < minis.length; k++) {
      minis[k].classList.toggle('activa', k === actual);
    }
  }

  function abrir(img) {
    lista = galeria(img);
    nombre = img.alt || '';
    capa.classList.toggle('con-galeria', lista.length > 1);
    carrete.innerHTML = '';
    if (lista.length > 1) {
      lista.forEach(function (ruta, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', 'Foto ' + (i + 1));
        b.innerHTML = '<img alt="" src="' + ruta + '">';
        b.addEventListener('click', function (e) { e.stopPropagation(); mostrar(i); });
        carrete.appendChild(b);
      });
    }
    mostrar(0);
    capa.hidden = false;
    document.body.classList.add('con-ampliada');
    capa.querySelector('.cerrar').focus();
  }
  function cerrar() {
    capa.hidden = true;
    document.body.classList.remove('con-ampliada');
    grande.removeAttribute('src');
    carrete.innerHTML = '';
  }

  fotos.forEach(function (img) {
    img.addEventListener('click', function () { abrir(img); });
  });
  capa.querySelector('.antes').addEventListener('click', function (e) {
    e.stopPropagation(); mostrar(actual - 1);
  });
  capa.querySelector('.despues').addEventListener('click', function (e) {
    e.stopPropagation(); mostrar(actual + 1);
  });
  capa.addEventListener('click', cerrar);
  document.addEventListener('keydown', function (e) {
    if (capa.hidden) return;
    if (e.key === 'Escape') cerrar();
    else if (lista.length > 1 && e.key === 'ArrowLeft') mostrar(actual - 1);
    else if (lista.length > 1 && e.key === 'ArrowRight') mostrar(actual + 1);
  });

  // en el celular, deslizar el dedo pasa de foto; un toque sin deslizar
  // sigue cerrando, como el clic
  var x0 = null;
  capa.addEventListener('touchstart', function (e) {
    x0 = e.touches[0].clientX;
  }, { passive: true });
  capa.addEventListener('touchend', function (e) {
    if (x0 === null || lista.length < 2) return;
    var dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 40) {
      e.preventDefault();
      mostrar(actual + (dx < 0 ? 1 : -1));
    }
  });
})();
