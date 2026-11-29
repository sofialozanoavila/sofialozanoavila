/* En talleres el cursor es un lápiz, así que deja su trazo por donde pasa.
   Optimizado: usa dpr = 1 (4× menos VRAM) y agrupa los tramos en 10 bandas
   de opacidad precalculadas (≤10 stroke() por cuadro en vez de hasta 320). */
(function () {
  if (!document.body.classList.contains('p-talleres')) return;
  if (!window.matchMedia('(pointer: fine)').matches) return;

  var lienzo = document.createElement('canvas');
  lienzo.className = 'trazo-lapiz';
  lienzo.setAttribute('aria-hidden', 'true');
  document.body.appendChild(lienzo);

  var ctx = lienzo.getContext('2d');
  var vw = 0, vh = 0;

  function encuadrar() {
    vw = document.documentElement.clientWidth;
    vh = document.documentElement.clientHeight;
    lienzo.style.width = vw + 'px';
    lienzo.style.height = vh + 'px';
    lienzo.width = vw;
    lienzo.height = vh;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }
  encuadrar();

  var espera;
  window.addEventListener('resize', function () {
    clearTimeout(espera);
    espera = setTimeout(encuadrar, 200);
  }, { passive: true });

  var suave = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var VIDA = suave ? 900 : 1800;
  var MINIMO = 3;
  var BANDAS = 10;
  var estilos = [], grosores = [], cubetas = [];
  for (var b = 0; b < BANDAS; b++) {
    var v = (b + 0.5) / BANDAS;
    estilos.push('rgba(46,46,46,' + (v * 0.85).toFixed(3) + ')');
    grosores.push(0.7 + v * 1.1);
    cubetas.push([]);
  }

  var puntos = [];
  var andando = false;
  var sucio = null;

  document.addEventListener('mousemove', function (e) {
    if (document.hidden) return;
    var x = e.clientX, y = e.clientY;
    var u = puntos[puntos.length - 1];
    if (u && (x - u.x) * (x - u.x) + (y - u.y) * (y - u.y) < MINIMO * MINIMO) return;
    puntos.push({ x: x, y: y, t: performance.now() });
    if (puntos.length > 260) puntos.shift();
    if (!andando) { andando = true; requestAnimationFrame(pintar); }
  }, { passive: true });

  function pintar(ahora) {
    while (puntos.length && ahora - puntos[0].t > VIDA) puntos.shift();

    if (sucio) ctx.clearRect(sucio[0], sucio[1], sucio[2] - sucio[0], sucio[3] - sucio[1]);
    else ctx.clearRect(0, 0, vw, vh);

    if (puntos.length < 2 || document.hidden) {
      sucio = null;
      andando = false;
      if (document.hidden) puntos.length = 0;
      return;
    }

    for (var k = 0; k < BANDAS; k++) cubetas[k].length = 0;

    var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (var i = 1; i < puntos.length; i++) {
      var pA = puntos[i - 1], pB = puntos[i];
      var vida = 1 - (ahora - pB.t) / VIDA;
      if (vida <= 0) continue;
      var idx = Math.min(BANDAS - 1, Math.floor(vida * BANDAS));
      cubetas[idx].push(pA, pB);
      if (pA.x < x1) x1 = pA.x;
      if (pA.y < y1) y1 = pA.y;
      if (pA.x > x2) x2 = pA.x;
      if (pA.y > y2) y2 = pA.y;
      if (pB.x < x1) x1 = pB.x;
      if (pB.y < y1) y1 = pB.y;
      if (pB.x > x2) x2 = pB.x;
      if (pB.y > y2) y2 = pB.y;
    }

    for (var j = 0; j < BANDAS; j++) {
      var segs = cubetas[j];
      if (!segs.length) continue;
      ctx.strokeStyle = estilos[j];
      ctx.lineWidth = grosores[j];
      ctx.beginPath();
      for (var s = 0; s < segs.length; s += 2) {
        ctx.moveTo(segs[s].x, segs[s].y);
        ctx.lineTo(segs[s + 1].x, segs[s + 1].y);
      }
      ctx.stroke();
    }

    sucio = (x2 > -Infinity) ? [x1 - 3, y1 - 3, x2 + 3, y2 + 3] : null;
    requestAnimationFrame(pintar);
  }
})();
