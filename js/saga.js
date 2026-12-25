(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function visivel(el, muda) {
    if (!('IntersectionObserver' in window)) { muda(true); return; }
    new IntersectionObserver(function (e) { muda(e[e.length - 1].isIntersecting); }).observe(el);
  }

  /* ---------- 1. O colisor: o título é feito de partículas ---------- */
  var livros = [
    { id: 'colisao', nome: 'Colisão', sub: 'A História em Vertigem', lema: 'Quando os Acontecimentos são frágeis a Realidade pode ser alterada.',
      cores: [[211, 168, 102], [226, 217, 198], [92, 155, 214]],
      painel: [['Evento histórico', 'modificado'], ['Memória coletiva', 'ajustada'], ['Confiabilidade', '98,7%']] },
    { id: 'revelacao', nome: 'Revelação', sub: 'A História Fragilizada', lema: 'Quando a humanidade é decadente a História precisa ser mudada.',
      cores: [[150, 160, 168], [236, 240, 243], [150, 176, 200]],
      painel: [['Realidade atual', 'versão 7.3.2'], ['Coesão', '63,4%'], ['Próxima colisão', 'ativa']] },
    { id: 'salvacao', nome: 'Salvação', sub: 'A História Restaurada', lema: 'Quando a História é distorcida, a humanidade precisa recomeçar.',
      cores: [[190, 40, 46], [240, 92, 92], [190, 40, 46]],
      painel: [['Realidade atual', 'versão 9.0.11'], ['Coesão', '47,6%'], ['Próxima colisão', 'desconhecida']] }
  ];

  (function colisor() {
    var tela = $('colisor'), c = tela.getContext('2d'), palavra = $('palavra');
    var L = 0, A = 0, dpr = 1, cy = 0, atual = 0, ps = [], tam = 2;
    var fase = 'parado', t0 = 0, brilho = 0, ligado = true, mouse = null, rodando = false;

    function mistura(cs, t) {
      var a = t < .5 ? cs[0] : cs[1], b = t < .5 ? cs[1] : cs[2], k = t < .5 ? t * 2 : t * 2 - 1;
      return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * k); }).join(',') + ')';
    }

    function pontos(nome) {
      var o = document.createElement('canvas'); o.width = L; o.height = Math.max(1, Math.round(cy * 2));
      var x = o.getContext('2d', { willReadFrequently: true }), txt = nome.toUpperCase(), f = 400;
      x.font = f + 'px "Bebas Neue", Impact, sans-serif';
      f = Math.min(f * (L * (L < 700 ? .9 : .82)) / x.measureText(txt).width, cy * 1.35);
      x.font = f + 'px "Bebas Neue", Impact, sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      x.fillText(txt, L / 2, cy + f * .38);
      var d = x.getImageData(0, 0, o.width, o.height).data, passo = L < 700 ? 2.6 : Math.max(3.4, L / 370), r = [];
      tam = passo * .86;
      for (var yy = 0; yy < o.height; yy += passo) for (var xx = 0; xx < o.width; xx += passo) {
        if (d[(Math.floor(yy) * o.width + Math.floor(xx)) * 4 + 3] > 120 && Math.random() > .045) r.push([xx, yy]);
      }
      for (var i = r.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), q = r[i]; r[i] = r[j]; r[j] = q; }
      return r;
    }

    function destino(n) {
      var pts = pontos(livros[n].nome), cs = livros[n].cores;
      while (ps.length < pts.length) ps.push({ x: L / 2, y: cy, vx: 0, vy: 0, lado: ps.length % 2 ? 1 : -1, a: Math.random(), b: Math.random() });
      ps.length = pts.length;
      ps.forEach(function (p, i) {
        p.hx = pts[i][0]; p.hy = pts[i][1];
        p.cor = mistura(cs, Math.min(1, Math.max(0, p.hx / L + (p.a - .5) * .12)));
      });
    }

    function medir() {
      var r = tela.getBoundingClientRect(), t = document.querySelector('.titulo').getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      L = Math.round(r.width); A = Math.round(r.height); cy = t.top - r.top + t.height * .56;
      tela.width = L * dpr; tela.height = A * dpr;
      destino(atual);
      ps.forEach(function (p) { p.x = p.hx; p.y = p.hy; p.vx = p.vy = 0; });
      fase = 'parado'; acordar();
    }

    function textos(n) {
      var l = livros[n];
      document.body.dataset.livro = l.id;
      palavra.textContent = l.nome; $('sub').textContent = l.sub; $('lema').textContent = l.lema;
      $('painel').innerHTML = l.painel.map(function (p) { return '<div><dt>' + p[0] + '</dt><dd>' + p[1] + '</dd></div>'; }).join('');
    }

    function provocar(n) {
      if (fase === 'feixe') return;
      if (calmo) { atual = n; destino(n); ps.forEach(function (p) { p.x = p.hx; p.y = p.hy; }); textos(n); desenha(); return; }
      proximo = n; fase = 'feixe'; t0 = performance.now();
      ps.forEach(function (p) { p.sx = p.x; p.sy = p.y; });
      acordar();
    }
    var proximo = 0;

    function passo(agora) {
      if (fase === 'feixe') {
        var t = (agora - t0) / 1000, fim = 1.25;
        ps.forEach(function (p) {
          var fora = L / 2 + p.lado * L * (.56 + p.a * .2), fy = cy + (p.b - .5) * 10;
          if (t < .7) {
            var k = Math.min(1, Math.max(0, t / .7 * 1.3 - p.b * .3)); k = k * k * (3 - 2 * k);
            p.x = p.sx + (fora - p.sx) * k; p.y = p.sy + (fy - p.sy) * Math.min(1, k * 1.5);
          } else {
            var q = Math.min(1, (t - .7) / (fim - .7)); q = q * q * q;
            p.x = fora + (L / 2 - fora) * q; p.y = fy;
          }
        });
        if (t >= fim) {
          atual = proximo; destino(atual); textos(atual); brilho = 1; fase = 'explosao'; t0 = agora;
          ps.forEach(function (p) {
            var g = Math.random() * 6.283, v = Math.pow(Math.random(), .6) * Math.min(L, 1300) * .045;
            p.x = L / 2; p.y = cy; p.vx = Math.cos(g) * v; p.vy = Math.sin(g) * v * .7;
          });
        }
      } else {
        var solta = fase === 'explosao' ? Math.min(1, (agora - t0) / 1300) : 1, mola = .002 + .05 * solta * solta, quieto = true;
        ps.forEach(function (p) {
          p.vx += (p.hx - p.x) * mola; p.vy += (p.hy - p.y) * mola;
          if (mouse) {
            var dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
            if (d2 < 8100) { var f = (1 - d2 / 8100) * 2.4 / (Math.sqrt(d2) + 1); p.vx += dx * f; p.vy += dy * f; }
          }
          p.vx *= .84 + .09 * (1 - solta); p.vy *= .84 + .09 * (1 - solta);
          p.x += p.vx; p.y += p.vy;
          if (Math.abs(p.vx) + Math.abs(p.vy) > .03) quieto = false;
        });
        brilho *= .93;
        if (solta === 1 && quieto && !mouse && brilho < .01) { fase = 'parado'; ps.forEach(function (p) { p.x = p.hx; p.y = p.hy; }); return false; }
      }
      return true;
    }

    function desenha() {
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, L, A);
      c.lineWidth = 1;
      [.30, .37, .39, .5].forEach(function (r, i) {
        c.strokeStyle = 'rgba(236,230,216,' + [.05, .11, .05, .06][i] + ')';
        c.beginPath(); c.ellipse(L / 2, cy, L * r, L * r * .42, 0, 0, 6.284); c.stroke();
      });
      if (brilho > .01) {
        var R = Math.min(L, 1100) * (1.05 - brilho * .6), g = c.createRadialGradient(L / 2, cy, 0, L / 2, cy, R);
        g.addColorStop(0, 'rgba(255,248,232,' + brilho + ')'); g.addColorStop(.25, 'rgba(255,240,214,' + brilho * .35 + ')'); g.addColorStop(1, 'rgba(255,240,214,0)');
        c.fillStyle = g; c.fillRect(0, 0, L, A);
      }
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i], s = Math.min(26, Math.abs(p.vx) * 1.4);
        c.fillStyle = p.cor;
        if (fase === 'feixe') c.fillRect(p.x - 7, p.y - 1, 14, tam * .7); else c.fillRect(p.x - s / 2, p.y, tam + s, tam);
      }
    }

    function quadro(agora) {
      if (!ligado) { rodando = false; return; }
      var segue = passo(agora); desenha();
      if (segue) requestAnimationFrame(quadro); else rodando = false;
    }
    function acordar() { if (!rodando) { rodando = true; requestAnimationFrame(quadro); } }

    $('provocar').addEventListener('click', function () { provocar((atual + 1) % 3); });
    if (!calmo && matchMedia('(hover: hover)').matches) {
      $('inicio').addEventListener('pointermove', function (e) { var r = tela.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; acordar(); });
      $('inicio').addEventListener('pointerleave', function () { mouse = null; });
    }
    visivel(tela, function (v) { ligado = v; if (v) acordar(); });
    var larg = innerWidth, espera;
    addEventListener('resize', function () { if (innerWidth === larg) return; larg = innerWidth; clearTimeout(espera); espera = setTimeout(medir, 150); });
    var pronta = document.fonts && document.fonts.load ? document.fonts.load('100px "Bebas Neue"', 'COLISÃOÇ') : Promise.resolve();
    pronta.catch(function () {}).then(function () {
      document.body.classList.add('vivo'); medir();
      if (!calmo) { ps.forEach(function (p) { p.x = L / 2 + p.lado * L * .7; p.y = cy; }); provocar(0); t0 -= 700; }
    });
  })();

  /* ---------- 2. A mesa dos Cinco ---------- */
  (function () {
    var ls = document.querySelectorAll('.lugar');
    ls.forEach(function (b) {
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () {
        ls.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        $('fala').textContent = b.dataset.fala;
      });
    });
  })();

  /* ---------- 3. A esfera de nomes ---------- */
  (function () {
    var nomes = ['Gutenberg', 'Newton', 'Faraday', 'Darwin', 'Edison', 'Bell', 'Tesla', 'Einstein', 'Turing'];
    var lig = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 7], [1, 8], [2, 4], [2, 5], [2, 6], [2, 7], [3, 8], [4, 5], [4, 6], [4, 8]];
    var peso = [1.5, 1.35, 1.25, 1, .95, .9, .9, 1, 1.1];
    var tela = $('globo'), c = tela.getContext('2d'), fora = {}, L, A, R, dpr, gy = .4, gx = -.25, vel = .0032, ligado = false, rodando = false, arrasta = null, areas = [];
    var s = 7; function ac() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    function fib(i, n) { var y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), f = i * 2.39996; return [Math.cos(f) * r, y, Math.sin(f) * r]; }
    var N = nomes.map(function (_, i) { return fib(i, 9); });
    var pts = []; for (var i = 0; i < 420; i++) {
      var p = fib(i, 420), m = -9, dono = 0;
      N.forEach(function (n, j) { var d = (p[0] * n[0] + p[1] * n[1] + p[2] * n[2]) * .6 + peso[j] * .5 + ac() * .35; if (d > m) { m = d; dono = j; } });
      pts.push({ p: p, d: dono, luz: 1, t: .8 + ac() * 1.5 });
    }
    var luz = nomes.map(function () { return 1; });

    function medir() { var r = tela.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2); L = r.width; A = r.height; R = Math.min(L, A) * .4; tela.width = L * dpr; tela.height = A * dpr; }
    function proj(p) {
      var x = p[0] * Math.cos(gy) + p[2] * Math.sin(gy), z = -p[0] * Math.sin(gy) + p[2] * Math.cos(gy);
      var y = p[1] * Math.cos(gx) - z * Math.sin(gx); z = p[1] * Math.sin(gx) + z * Math.cos(gx);
      var k = 1 / (1 - z * .22); return [L / 2 + x * R * k, A / 2 + y * R * k, z];
    }
    function desenha() {
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, L, A);
      var Q = N.map(proj);
      pts.forEach(function (o) {
        o.luz += ((fora[o.d] ? 0 : 1) - o.luz) * .06;
        var q = proj(o.p), f = (q[2] + 1.25) / 2.25;
        if (o.luz > .03 && q[2] > -.1) { c.strokeStyle = 'rgba(92,155,214,' + .13 * f * o.luz + ')'; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(Q[o.d][0], Q[o.d][1]); c.stroke(); }
        c.fillStyle = o.luz > .5 ? 'rgba(150,196,238,' + f * (.15 + .75 * o.luz) + ')' : 'rgba(120,128,136,' + f * .28 + ')';
        c.fillRect(q[0], q[1], o.t * (1 + f * .7), o.t * (1 + f * .7));
      });
      lig.forEach(function (l) {
        var a = Q[l[0]], b = Q[l[1]], v = luz[l[0]] * luz[l[1]], f = (a[2] + b[2] + 2.4) / 4.4;
        if (v < .02) return;
        c.strokeStyle = 'rgba(211,168,102,' + v * f * .75 + ')'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(a[0], a[1]);
        c.quadraticCurveTo((a[0] + b[0]) / 2 + ((a[0] + b[0]) / 2 - L / 2) * .35, (a[1] + b[1]) / 2 + ((a[1] + b[1]) / 2 - A / 2) * .35, b[0], b[1]); c.stroke(); c.lineWidth = 1;
      });
      areas = [];
      Q.map(function (q, i) { return [q, i]; }).sort(function (a, b) { return a[0][2] - b[0][2]; }).forEach(function (x) {
        var q = x[0], i = x[1], f = (q[2] + 1.5) / 2.5, fs = Math.round((L < 500 ? 14 : 19) + 9 * f), w;
        luz[i] += ((fora[i] ? 0 : 1) - luz[i]) * .07;
        c.font = fs + 'px "Bebas Neue", Impact, sans-serif'; c.textAlign = 'center'; w = c.measureText(nomes[i]).width;
        c.globalAlpha = (.3 + .7 * f) * luz[i];
        c.fillStyle = 'rgba(7,9,13,.72)'; c.fillRect(q[0] - w / 2 - 6, q[1] - fs * .55, w + 12, fs * 1.05);
        c.fillStyle = '#ECE6D8'; c.fillText(nomes[i], q[0], q[1] + fs * .33); c.globalAlpha = 1;
        if (!fora[i]) areas.push([q[0] - w / 2 - 8, q[1] - fs * .7, w + 16, fs * 1.4, i]);
      });
    }
    function mexendo() { return !calmo || pts.some(function (o) { return Math.abs((fora[o.d] ? 0 : 1) - o.luz) > .02; }); }
    function quadro() { if (!ligado) { rodando = false; return; } if (!arrasta && !calmo) gy += vel; desenha(); if (mexendo() || arrasta) requestAnimationFrame(quadro); else rodando = false; }
    function acordar() { if (!rodando && ligado) { rodando = true; requestAnimationFrame(quadro); } }

    var bts = nomes.map(function (n, i) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { alterna(i); }); $('nomes').appendChild(b); return b;
    });
    function placar(ultimo) {
      var resta = pts.filter(function (o) { return !fora[o.d]; }).length, n = Object.keys(fora).length, txt = 'da História intacta';
      $('resta').textContent = (n && resta === pts.length ? 99 : Math.round(resta / pts.length * 100)) + '%';
      if (n === 9) txt = 'Não sobrou ninguém para lembrar.';
      else if (ultimo != null) {
        var q = lig.filter(function (l) { return (l[0] === ultimo && !fora[l[1]]) || (l[1] === ultimo && !fora[l[0]]); }).map(function (l) { return nomes[l[0] === ultimo ? l[1] : l[0]]; });
        txt = 'da História ainda existe. Sem ' + nomes[ultimo] + (q.length ? ', ' + (q.length > 1 ? q.slice(0, -1).join(', ') + ' e ' + q[q.length - 1] + ' perdem' : q[0] + ' perde') + ' uma ligação.' : ', ninguém percebe a falta.');
      } else if (n) txt = 'da História ainda existe.';
      $('efeito').textContent = txt; $('desfazer').disabled = !n;
      bts.forEach(function (b, i) { b.setAttribute('aria-pressed', String(!!fora[i])); });
    }
    function alterna(i) { var saiu = !fora[i]; if (saiu) fora[i] = 1; else delete fora[i]; placar(saiu ? i : null); acordar(); }
    $('desfazer').addEventListener('click', function () { fora = {}; placar(); acordar(); });

    tela.addEventListener('pointerdown', function (e) { arrasta = { x: e.clientX, y: e.clientY, gy: gy, m: 0 }; tela.setPointerCapture(e.pointerId); acordar(); });
    tela.addEventListener('pointermove', function (e) { if (arrasta) { var d = e.clientX - arrasta.x; arrasta.m = Math.max(arrasta.m, Math.abs(d)); gy = arrasta.gy + d * .006; } });
    tela.addEventListener('pointercancel', function () { arrasta = null; });
    tela.addEventListener('pointerup', function (e) {
      if (arrasta && arrasta.m < 6) {
        var r = tela.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        for (var k = areas.length - 1; k >= 0; k--) { var a = areas[k]; if (x > a[0] && x < a[0] + a[2] && y > a[1] && y < a[1] + a[3]) { alterna(a[4]); break; } }
      }
      arrasta = null;
    });
    medir(); addEventListener('resize', function () { medir(); acordar(); });
    visivel(tela, function (v) { ligado = v; acordar(); });
  })();
})();
