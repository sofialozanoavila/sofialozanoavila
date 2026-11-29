/* Un puñado de hormigas pasean por el inicio.
   Cada una es un <div> diminuto con un único sprite PNG pre-generado
   (sprite-hormiga-recta.png): las patas se animan por CSS steps(8) sin
   ningún <canvas> ni subidas de textura a la GPU por cuadro, y cuando una
   hormiga se detiene no se toca el DOM en absoluto. */
(function () {
  if (!document.body.classList.contains('p-index')) return;

  var CUANTAS = 9;
  var lento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var campo = document.createElement('div');
  campo.className = 'hormiguero';
  campo.setAttribute('aria-hidden', 'true');
  document.body.appendChild(campo);

  var ancho = 0, alto = 0, factor = 1;
  function medir() {
    ancho = document.documentElement.clientWidth;
    alto = document.documentElement.clientHeight;
    factor = Math.min(Math.max(ancho / 500, 1), 3);
  }
  medir();
  window.addEventListener('resize', medir, { passive: true });

  var hormigas = [];
  for (var i = 0; i < CUANTAS; i++) {
    var d = document.createElement('div');
    d.className = 'hormiga';
    var paso = (lento ? 14 : 34) + Math.random() * (lento ? 12 : 36);
    var dur = Math.max(0.28, Math.min(0.6, 22 / (paso * factor)));
    d.style.animationDuration = dur.toFixed(2) + 's';
    d.style.animationDelay = (-Math.random() * dur).toFixed(2) + 's';
    campo.appendChild(d);
    hormigas.push({
      nodo: d,
      x: Math.random() * ancho,
      y: Math.random() * alto,
      rumbo: Math.random() * Math.PI * 2,
      paso: paso,
      quieta: 0,
      pausada: false,
      sesgo: { x: (Math.random() - 0.5) * 70, y: (Math.random() - 0.5) * 70 }
    });
  }

  var con_raton = window.matchMedia('(pointer: fine)').matches;
  var RONDA = con_raton
    ? ['suelta', 'persigue', 'molino', 'fila']
    : ['suelta', 'molino', 'fila'];
  var paso_ronda = 0;
  var modo = 'suelta';
  var RUMBO_DIAGONAL = -Math.PI / 4;

  var raton = { x: -200, y: -200 };
  document.addEventListener('mousemove', function (e) {
    raton.x = e.clientX; raton.y = e.clientY;
  }, { passive: true });

  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('a, button')) return;
    paso_ronda = (paso_ronda + 1) % RONDA.length;
    modo = RONDA[paso_ronda];
    if (modo === 'molino') {
      for (var i = 0; i < hormigas.length; i++) {
        var h = hormigas[i];
        h.vuelta = (i / hormigas.length) * Math.PI * 2;
        h.desde = { x: h.x, y: h.y };
        h.entrada = 0;
        h.quieta = 0;
      }
    } else if (modo === 'fila') {
      for (var j = 0; j < hormigas.length; j++) {
        hormigas[j].rumbo = RUMBO_DIAGONAL + (Math.random() - 0.5) * 0.12;
        hormigas[j].quieta = 0;
      }
    } else if (modo === 'persigue') {
      for (var k = 0; k < hormigas.length; k++) hormigas[k].quieta = 0;
    }
  });

  function posicionar(h) {
    h.nodo.style.transform = 'translate3d(' + h.x.toFixed(1) + 'px,'
      + h.y.toFixed(1) + 'px,0) rotate('
      + ((h.rumbo * 180 / Math.PI) + 90).toFixed(1) + 'deg)';
  }

  // Posición inicial antes del primer cuadro
  for (var n = 0; n < hormigas.length; n++) posicionar(hormigas[n]);

  var antes = 0, rafId = 0;

  function cuadro(ahora) {
    rafId = requestAnimationFrame(cuadro);
    var dt = Math.max(0, Math.min((ahora - antes) / 1000, 0.05));
    antes = ahora;

    if (modo === 'molino') {
      var cx = ancho / 2, cy = alto / 2;
      var radio = Math.min(ancho, alto) * 0.22;
      var giro = Math.PI * 2 / 8;
      for (var m = 0; m < hormigas.length; m++) {
        var g = hormigas[m];
        if (g.pausada) { g.pausada = false; g.nodo.classList.remove('quieta'); }
        g.vuelta += giro * dt;
        g.entrada = Math.min(1, g.entrada + dt / 0.9);
        var suave = 1 - Math.pow(1 - g.entrada, 3);
        var tx = cx + Math.cos(g.vuelta) * radio;
        var ty = cy + Math.sin(g.vuelta) * radio;
        g.x = g.desde.x + (tx - g.desde.x) * suave;
        g.y = g.desde.y + (ty - g.desde.y) * suave;
        g.rumbo = g.vuelta + Math.PI / 2;
        posicionar(g);
      }
      return;
    }

    for (var i = 0; i < hormigas.length; i++) {
      var h = hormigas[i];
      if (h.quieta > 0) {
        h.quieta -= dt;
        if (!h.pausada) { h.pausada = true; h.nodo.classList.add('quieta'); }
        continue; // quieta: no toca el DOM
      }
      if (h.pausada) { h.pausada = false; h.nodo.classList.remove('quieta'); }

      if (modo === 'persigue') {
        var quiere = Math.atan2(raton.y + h.sesgo.y - h.y,
                                raton.x + h.sesgo.x - h.x);
        var giro_h = ((quiere - h.rumbo + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        h.rumbo += Math.max(-4 * dt, Math.min(4 * dt, giro_h));
      } else if (modo === 'suelta') {
        h.rumbo += (Math.random() - 0.5) * 3.2 * dt;
      }

      var veloz = h.paso * factor * (modo === 'persigue' ? 1.35 : 1);
      h.x += Math.cos(h.rumbo) * veloz * dt;
      h.y += Math.sin(h.rumbo) * veloz * dt;
      if (h.x < -40) h.x = ancho + 40;
      if (h.x > ancho + 40) h.x = -40;
      if (h.y < -40) h.y = alto + 40;
      if (h.y > alto + 40) h.y = -40;
      if (modo === 'suelta' && Math.random() < 0.12 * dt) {
        h.quieta = 0.4 + Math.random() * 2;
      }
      posicionar(h);
    }
  }

  function arrancar() {
    if (rafId || document.hidden) return;
    rafId = requestAnimationFrame(function (t) { antes = t; cuadro(t); });
  }
  function detener() {
    if (!rafId) return;
    cancelAnimationFrame(rafId);
    rafId = 0;
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) detener();
    else arrancar();
  });
  arrancar();
})();
