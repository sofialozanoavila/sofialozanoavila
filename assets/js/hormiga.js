/* El cursor es una hormiga en sprite PNG pre-generado: se mueve solo con
   translate3d (compositor) y anima las patas con CSS steps(8) al pasar sobre
   enlaces o botones, sin <canvas>, sin SVG en tiempo de carga y sin bucles
   rAF activos cuando el ratón está quieto. */
(function () {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  if (document.body.classList.contains('p-talleres')) return;

  var nodo = document.createElement('div');
  nodo.className = 'hormiga-cursor';
  nodo.setAttribute('aria-hidden', 'true');
  document.body.appendChild(nodo);

  var encendida = false;
  var x = -100, y = -100;
  try {
    var guardado = sessionStorage.getItem('hormiga');
    if (guardado) {
      var par = guardado.split(',');
      x = parseFloat(par[0]); y = parseFloat(par[1]);
    }
  } catch (e) {}

  var anda = false;
  var ultTarget = null;

  // El puntero del sistema se apaga solo cuando el sprite ya está cargado:
  // si no, entre una cosa y otra no quedaba cursor ninguno a la vista.
  var lista = false;
  var fondo = getComputedStyle(nodo).backgroundImage.match(/url\("?([^")]+)"?\)/);
  if (fondo) {
    var sprite = new Image();
    // si no carga, se queda la hormiga fija del sistema
    sprite.onload = function () {
      lista = true;
      if (x >= 0 && y >= 0) mover(x, y);
    };
    sprite.src = fondo[1];
  } else {
    lista = true;
  }

  function mover(nx, ny) {
    x = nx; y = ny;
    nodo.style.transform = 'translate3d(' + (x - 12) + 'px,' + (y - 8) + 'px,0)';
    if (!encendida && lista && x >= 0 && y >= 0) {
      encendida = true;
      document.documentElement.classList.add('con-hormiga');
    }
  }

  if (x >= 0 && y >= 0) mover(x, y);

  window.addEventListener('pagehide', function () {
    try { sessionStorage.setItem('hormiga', x + ',' + y); } catch (e) {}
  });

  document.addEventListener('mousemove', function (e) {
    mover(e.clientX, e.clientY);
    if (e.target !== ultTarget) {
      ultTarget = e.target;
      var sobre = !!(e.target && e.target.closest && e.target.closest('a, button'));
      if (sobre !== anda) {
        anda = sobre;
        nodo.classList.toggle('anda', anda);
      }
    }
  }, { passive: true });

  document.documentElement.addEventListener('mouseleave', function () {
    nodo.style.opacity = '0';
    ultTarget = null;
    if (anda) { anda = false; nodo.classList.remove('anda'); }
  });
  document.documentElement.addEventListener('mouseenter', function () {
    nodo.style.opacity = '';
  });

  Array.prototype.forEach.call(document.querySelectorAll('iframe'), function (f) {
    f.addEventListener('mouseenter', function () { nodo.style.opacity = '0'; });
    f.addEventListener('mouseleave', function () { nodo.style.opacity = ''; });
  });
})();
