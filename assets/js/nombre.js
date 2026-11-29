/* El nombre del inicio lo arman las hormigas y se detiene por completo al
   terminar (~1.5 s).
   - Un solo lienzo-hoja de sellos (en vez de 72 <canvas> separados).
   - Durante la entrada a pantalla completa usa dpr = 1 (4× menos píxeles en
     VRAM) y, en cuanto las hormigas llegan, se encoge a la caja del nombre a
     resolución Retina completa y apaga el bucle rAF (0% CPU después). */
(function () {
  var bloque = document.querySelector('.p-index .nombre');
  if (!bloque) return;
  var parrafo = bloque.querySelector('p');
  if (!parrafo) return;

  var palabras = (parrafo.textContent || '').replace(/\u200b/g, '').trim();
  if (!palabras) return;

  var lienzo = document.createElement('canvas');
  lienzo.className = 'nombre-hormigas';
  lienzo.setAttribute('aria-hidden', 'true');
  document.body.appendChild(lienzo);

  var ctx = lienzo.getContext('2d');
  var dprFinal = Math.min(window.devicePixelRatio || 1, 2);
  var dprActual = 1;
  var hormigas = [];
  var suave = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function repartir(cuerpo, letra, cabe) {
    var med = document.createElement('canvas').getContext('2d');
    med.font = cuerpo + 'px ' + letra;
    var sueltas = palabras.split(' ');
    var lineas = [], actual = '';
    for (var i = 0; i < sueltas.length; i++) {
      var prueba = actual ? actual + ' ' + sueltas[i] : sueltas[i];
      if (actual && med.measureText(prueba).width > cabe) {
        lineas.push(actual); actual = sueltas[i];
      } else { actual = prueba; }
    }
    if (actual) lineas.push(actual);
    return lineas;
  }

  function puntos(lineas, ancho, alto, cuerpo, letra, salto) {
    var m = document.createElement('canvas');
    m.width = Math.max(1, Math.ceil(ancho));
    m.height = Math.max(1, Math.ceil(alto));
    var c = m.getContext('2d');
    c.fillStyle = '#000';
    c.textBaseline = 'top';
    c.font = cuerpo + 'px ' + letra;
    for (var n = 0; n < lineas.length; n++) {
      c.fillText(lineas[n], 0, n * salto);
    }
    var datos = c.getImageData(0, 0, m.width, m.height).data;
    var salida = [];
    var malla = Math.max(3.2, cuerpo / 14.5);
    for (var y = 0; y < m.height; y += malla) {
      for (var x = 0; x < m.width; x += malla) {
        var px = Math.round(x), py = Math.round(y);
        if (px < m.width && py < m.height && datos[(py * m.width + px) * 4 + 3] > 128) {
          salida.push({
            x: x + (Math.random() - 0.5) * malla * 0.8,
            y: y + (Math.random() - 0.5) * malla * 0.8
          });
        }
      }
    }
    return salida;
  }

  // Un único sprite-sheet en memoria con 36 giros × 2 fases (1 solo canvas)
  var GIROS = 36, FASES = 2, LADO = 14;
  var hoja = null, celdaPx = 0;

  function tallar() {
    celdaPx = Math.round(LADO * dprFinal);
    hoja = document.createElement('canvas');
    hoja.width = celdaPx * GIROS;
    hoja.height = celdaPx * FASES;
    var p = hoja.getContext('2d');
    var r = 1.05;
    p.strokeStyle = '#000';
    p.fillStyle = '#000';
    p.lineWidth = 0.55;
    p.lineCap = 'round';
    for (var f = 0; f < FASES; f++) {
      var vaiven = (f === 0 ? 0.5 : -0.5);
      for (var g = 0; g < GIROS; g++) {
        p.save();
        p.setTransform(dprFinal, 0, 0, dprFinal,
                       g * celdaPx + (LADO * dprFinal) / 2,
                       f * celdaPx + (LADO * dprFinal) / 2);
        p.rotate(g / GIROS * Math.PI * 2);
        p.beginPath();
        for (var i = -1; i <= 1; i++) {
          var yy = i * r * 0.9;
          p.moveTo(-r * 0.5, yy); p.lineTo(-r * 1.9, yy + vaiven * (i + 2) * 0.4);
          p.moveTo(r * 0.5, yy);  p.lineTo(r * 1.9, yy - vaiven * (i + 2) * 0.4);
        }
        p.stroke();
        p.beginPath(); p.ellipse(0, -r * 1.5, r * 0.62, r * 0.55, 0, 0, 6.3); p.fill();
        p.beginPath(); p.ellipse(0, 0, r * 0.52, r * 0.62, 0, 0, 6.3); p.fill();
        p.beginPath(); p.ellipse(0, r * 1.7, r * 0.8, r, 0, 0, 6.3); p.fill();
        p.restore();
      }
    }
  }

  function hormiga(x, y, giro, fase) {
    var g = Math.round(giro / (Math.PI * 2) * GIROS) % GIROS;
    if (g < 0) g += GIROS;
    ctx.drawImage(hoja, g * celdaPx, fase * celdaPx, celdaPx, celdaPx,
                  x - LADO / 2, y - LADO / 2, LADO, LADO);
  }

  var vw = 0, vh = 0, origen = { x: 0, y: 0 }, sucio = null;
  var caja_nombre = { ancho: 0, alto: 0 };
  var cx = 0, cy = 0;
  var parado = true, rafId = 0, inicioAnim = 0;

  function encuadrar(grande) {
    vw = document.documentElement.clientWidth;
    vh = document.documentElement.clientHeight;
    var ancho, alto;
    if (grande) {
      cx = 0; cy = 0; ancho = vw; alto = vh;
      dprActual = 1; // 4× menos píxeles durante la entrada rápida
    } else {
      cx = Math.floor(origen.x - LADO);
      cy = Math.floor(origen.y - LADO);
      ancho = Math.ceil(caja_nombre.ancho + LADO * 2);
      alto = Math.ceil(caja_nombre.alto + LADO * 2);
      dprActual = dprFinal; // resolución Retina en la caja fija
    }
    lienzo.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
    lienzo.style.width = ancho + 'px';
    lienzo.style.height = alto + 'px';
    lienzo.width = Math.max(1, Math.ceil(ancho * dprActual));
    lienzo.height = Math.max(1, Math.ceil(alto * dprActual));
    ctx.setTransform(dprActual, 0, 0, dprActual, -cx * dprActual, -cy * dprActual);
    sucio = null;
  }

  function afuera() {
    var m = 18 + Math.random() * 70;
    var lado = Math.floor(Math.random() * 4);
    if (lado === 0) return { x: Math.random() * vw, y: -m };
    if (lado === 1) return { x: vw + m, y: Math.random() * vh };
    if (lado === 2) return { x: Math.random() * vw, y: vh + m };
    return { x: -m, y: Math.random() * vh };
  }

  function estampar() {
    ctx.clearRect(cx, cy, lienzo.width / dprActual, lienzo.height / dprActual);
    for (var i = 0; i < hormigas.length; i++) {
      var h = hormigas[i];
      hormiga(h.dx, h.dy, h.rumbo + Math.PI / 2, 0);
    }
    sucio = null;
  }

  function reasentar() {
    var caja = bloque.getBoundingClientRect();
    var mx = caja.left - origen.x, my = caja.top - origen.y;
    if (!mx && !my) return;
    origen.x = caja.left; origen.y = caja.top;
    for (var i = 0; i < hormigas.length; i++) {
      var h = hormigas[i];
      h.sx += mx; h.sy += my;
      h.dx += mx; h.dy += my;
      h.x += mx; h.y += my;
    }
    sucio = null;
    if (parado) { encuadrar(false); estampar(); }
  }

  var antes_medido = '';
  function medir() {
    var cs = getComputedStyle(parrafo);
    var cuerpo = parseFloat(cs.fontSize) || 48;
    var letra = cs.fontFamily;
    var cabe = bloque.clientWidth || document.documentElement.clientWidth;
    var lineas = repartir(cuerpo, letra, cabe);
    var salto = parseFloat(cs.lineHeight) || cuerpo * 1.2;
    var prueba = document.createElement('canvas').getContext('2d');
    prueba.font = cuerpo + 'px ' + letra;
    var ancho = 0;
    for (var i = 0; i < lineas.length; i++) {
      ancho = Math.max(ancho, prueba.measureText(lineas[i]).width);
    }
    ancho += cuerpo * 0.15;
    var alto = salto * (lineas.length - 1) + cuerpo * 1.35;

    caja_nombre.ancho = ancho; caja_nombre.alto = alto;
    var caja = bloque.getBoundingClientRect();
    origen.x = caja.left; origen.y = caja.top;
    var firma = [Math.round(ancho), Math.round(alto), Math.round(cuerpo), lineas.join('|')].join(',');
    if (firma === antes_medido) { reasentar(); return; }

    var primera = antes_medido === '';
    antes_medido = firma;
    var destinos = puntos(lineas, ancho, alto, cuerpo, letra, salto);
    var viejas = hormigas;

    if (suave) {
      hormigas = destinos.map(function (d) {
        return {
          x: d.x + origen.x, y: d.y + origen.y,
          sx: d.x + origen.x, sy: d.y + origen.y,
          dx: d.x + origen.x, dy: d.y + origen.y,
          rumbo: Math.random() * Math.PI * 2,
          dur: 1, espera: 0, fase: 0
        };
      });
      parado = true;
      encuadrar(false);
      estampar();
      return;
    }

    encuadrar(true);
    hormigas = destinos.map(function (d, i) {
      var v = (!primera && viejas[i]) ? viejas[i] : null;
      var e = v ? null : afuera();
      var sx = v ? v.x : e.x;
      var sy = v ? v.y : e.y;
      var dx = d.x + origen.x;
      var dy = d.y + origen.y;
      return {
        x: sx, y: sy, sx: sx, sy: sy, dx: dx, dy: dy,
        rumbo: Math.atan2(dy - sy, dx - sx),
        // Entre 1 y 1,5 s el nombre aparecía de golpe y no se alcanzaba a ver
        // a las hormigas llegar. Ahora salen escalonadas y caminan entre 2,2
        // y 3 s: todas están en su sitio hacia los 3,8 s, sin los >5 s de
        // antes. Al terminar el bucle se apaga igual que antes.
        dur: (primera ? 2200 : 450) + Math.random() * (primera ? 800 : 250),
        espera: primera ? Math.random() * 800 : 0,
        fase: Math.random() * 6
      };
    });
    inicioAnim = performance.now();
    seguir();
  }

  function seguir() {
    if (!parado || suave) return;
    parado = false;
    rafId = requestAnimationFrame(cuadro);
  }

  function cuadro(ahora) {
    if (parado) return;
    var trans = ahora - inicioAnim;
    if (sucio) ctx.clearRect(sucio[0], sucio[1], sucio[2] - sucio[0], sucio[3] - sucio[1]);
    else ctx.clearRect(0, 0, vw, vh);

    var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    var activas = 0;

    for (var i = 0; i < hormigas.length; i++) {
      var h = hormigas[i];
      var t = (trans - h.espera) / h.dur;
      if (t <= 0) {
        activas++;
        continue;
      }
      if (t < 1) {
        activas++;
        // arranque y llegada suaves, a paso parejo en el medio: con la curva
        // anterior recorrían casi todo el camino en las primeras décimas
        var u = 0.5 - Math.cos(t * Math.PI) / 2;
        h.x = h.sx + (h.dx - h.sx) * u;
        h.y = h.sy + (h.dy - h.sy) * u;
        var fase = (Math.floor(ahora / 100 + h.fase) & 1);
        hormiga(h.x, h.y, h.rumbo + Math.PI / 2, fase);
      } else {
        h.x = h.dx; h.y = h.dy;
        hormiga(h.x, h.y, h.rumbo + Math.PI / 2, 0);
      }
      if (h.x < x1) x1 = h.x;
      if (h.y < y1) y1 = h.y;
      if (h.x > x2) x2 = h.x;
      if (h.y > y2) y2 = h.y;
    }

    sucio = (x2 > -Infinity)
      ? [x1 - LADO, y1 - LADO, x2 + LADO, y2 + LADO] : null;

    if (activas === 0 && hormigas.length) {
      parado = true;
      rafId = 0;
      encuadrar(false);
      estampar();
      return;
    }
    rafId = requestAnimationFrame(cuadro);
  }

  tallar();
  // Se mide con la letra ya cargada. Antes se medía de una vez y otra vez al
  // llegar la letra, y esa segunda medida mandaba a las hormigas a su sitio
  // en 0,45 s: la entrada larga se cortaba y el nombre aparecía de golpe.
  // Mientras tanto el texto sigue oculto, así que no se ve nada saltar.
  var arrancado = false;
  function arrancar() {
    if (arrancado) return;
    arrancado = true;
    medir();
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(arrancar);
    setTimeout(arrancar, 1000);   // si la letra no llega, sin ella
  } else {
    arrancar();
  }

  var espera;
  window.addEventListener('resize', function () {
    clearTimeout(espera);
    espera = setTimeout(medir, 200);
  }, { passive: true });
  window.addEventListener('scroll', reasentar, { passive: true });
})();
