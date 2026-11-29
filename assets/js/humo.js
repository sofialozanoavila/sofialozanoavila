/* Tierra removida: al pasar por encima de un enlace saltan unos granos que
   suben, caen y se apagan, como si la hormiga escarbara.

   Versión ultraliviana: usa un único sprite PNG pre-generado (3 variantes ×
   14 fotogramas) y un pool fijo de 6 <div> reciclados con animación CSS
   steps(14). Cero <canvas>, cero parseo de SVG, cero rAF y cero creación o
   destrucción de nodos en el DOM al mover el ratón. */
(function () {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  if (document.body.classList.contains('p-talleres')) return;

  var suave = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var INTERVALO = suave ? 420 : 170;
  var POOL = 6;
  var SALTOS = 3;
  var LADO = 64;

  var campo = document.createElement('div');
  campo.className = 'humo';
  campo.setAttribute('aria-hidden', 'true');
  document.body.appendChild(campo);

  var pool = [];
  for (var i = 0; i < POOL; i++) {
    var d = document.createElement('div');
    d.className = 'granos';
    d.addEventListener('animationend', function () {
      this.classList.remove('activo');
    });
    campo.appendChild(d);
    pool.push(d);
  }

  var ultimo = 0, cual = 0;
  var ultTarget = null, sobreEnlace = false;

  document.addEventListener('mousemove', function (e) {
    if (e.target !== ultTarget) {
      ultTarget = e.target;
      sobreEnlace = !!(e.target && e.target.closest && e.target.closest('a, button'));
    }
    if (!sobreEnlace) return;
    var ahora = e.timeStamp;
    if (ahora - ultimo < INTERVALO) return;
    ultimo = ahora;

    var nodo = pool[cual % POOL];
    var fila = cual % SALTOS;
    var flip = (cual & 1) ? ' scaleX(-1)' : '';
    cual++;

    nodo.classList.remove('activo');
    nodo.style.transform = 'translate3d(' + (e.clientX - LADO / 2) + 'px,'
      + (e.clientY - LADO / 2) + 'px,0)' + flip;
    nodo.style.backgroundPositionY = (-fila * LADO) + 'px';
    requestAnimationFrame(function () { nodo.classList.add('activo'); });
  }, { passive: true });

  document.documentElement.addEventListener('mouseleave', function () {
    ultTarget = null;
    sobreEnlace = false;
  });
})();
