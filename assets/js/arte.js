/* ARTE : tracés à la main et lecteurs vidéo de la page */

var arteReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var SVGNS = 'http://www.w3.org/2000/svg';

/* 1. La main : chaque [data-hand] reçoit un tracé dessiné à la main (cercle, soulignement, coche, flèche).
   Les tracés sont calculés à la taille réelle de l'élément, avec un léger tremblé propre à chacun,
   puis dessinés quand ils arrivent à l'écran. */
(function () {
  var marks = Array.prototype.slice.call(document.querySelectorAll('[data-hand]'));
  if (!marks.length) return;

  // générateur pseudo-aléatoire à graine : le même tremblé à chaque visite
  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
  function smooth(p) { // Catmull-Rom → Bézier
    var d = 'M' + p[0][0].toFixed(1) + ' ' + p[0][1].toFixed(1);
    for (var i = 0; i < p.length - 1; i++) {
      var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += ' C' + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + ' ' + (b[1] + (c[1] - a[1]) / 6).toFixed(1) + ' ' +
        (c[0] - (e[0] - b[0]) / 6).toFixed(1) + ' ' + (c[1] - (e[1] - b[1]) / 6).toFixed(1) + ' ' + c[0].toFixed(1) + ' ' + c[1].toFixed(1);
    }
    return d;
  }
  function head(x, y, ang, len) { // pointe de flèche : deux traits
    var a1 = ang + Math.PI * .84, a2 = ang - Math.PI * .84;
    return 'M' + (x + Math.cos(a1) * len).toFixed(1) + ' ' + (y + Math.sin(a1) * len).toFixed(1) + ' L' + x.toFixed(1) + ' ' + y.toFixed(1) +
      ' L' + (x + Math.cos(a2) * len).toFixed(1) + ' ' + (y + Math.sin(a2) * len).toFixed(1);
  }

  var shapes = {
    circle: function (w, h, r) {
      var cx = w / 2, cy = h / 2, rx = w / 2 + 6, ry = h / 2 + 5, tilt = (r() - .5) * .08;
      var a0 = Math.PI * (.92 + r() * .22), total = Math.PI * 2 + .45 + r() * .35, n = 46, p = [];
      var f1 = r() * 6, f2 = r() * 6;
      for (var i = 0; i <= n; i++) {
        var t = i / n, a = a0 + t * total;
        var k = 1 + .035 * Math.sin(a * 2 + f1) + .02 * Math.sin(a * 3 + f2) + .06 * t;
        var x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
        p.push([cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)]);
      }
      return [smooth(p)];
    },
    underline: function (w, h, r) {
      var y = h + 3, p = [], n = 8;
      for (var i = 0; i <= n; i++) {
        var t = i / n;
        p.push([-.03 * w + t * 1.06 * w, y + Math.sin(t * Math.PI) * 2.5 + (r() - .5) * 1.6 - t * 2]);
      }
      return [smooth(p)];
    },
    tick: function (w, h, r) {
      var j = function () { return (r() - .5) * 2; };
      return [smooth([[w * .08 + j(), h * .52 + j()], [w * .3, h * .72], [w * .42 + j(), h * .9], [w * .7, h * .38 + j()], [w * 1.08 + j(), -h * .12]])];
    },
    loop: function (w, h, r) { // de la fin (à gauche) au début (à droite) : on recommence
      var x0 = w * .05, x1 = w * .95, top = -h * .25;
      var d = 'M' + x0.toFixed(1) + ' ' + h.toFixed(1) + ' C' + (x0 + w * .02).toFixed(1) + ' ' + top.toFixed(1) + ' ' + (x1 - w * .04).toFixed(1) + ' ' + top.toFixed(1) + ' ' + x1.toFixed(1) + ' ' + (h * .96).toFixed(1);
      return [d, head(x1, h * .96, Math.PI / 2 + .12, 11)];
    },
    arrow: function (w, h, r) {
      var y = h * .55, x0 = w * .02, x1 = w * .96;
      var d = 'M' + x0.toFixed(1) + ' ' + y.toFixed(1) + ' C' + (w * .35).toFixed(1) + ' ' + (h * .1).toFixed(1) + ' ' + (w * .6).toFixed(1) + ' ' + (h * .95).toFixed(1) + ' ' + x1.toFixed(1) + ' ' + (y - 2).toFixed(1);
      return [d, head(x1, y - 2, -.1, 11)];
    }
  };

  // dessine le tracé SVG d'un élément [data-hand], animé ou non
  function draw(el, animate) {
    var old = el.querySelector(':scope > .hand-svg'); if (old) old.remove();
    var w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return;
    var kind = el.getAttribute('data-hand'), seed = 0, key = (el.id || '') + kind + marks.indexOf(el);
    for (var i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) >>> 0;
    var svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('class', 'hand-svg'); svg.setAttribute('width', w); svg.setAttribute('height', h); svg.setAttribute('aria-hidden', 'true');
    var ds = shapes[kind](w, h, rng(seed + 7)), delay = parseFloat(el.getAttribute('data-delay') || 0);
    ds.forEach(function (d) {
      var p = document.createElementNS(SVGNS, 'path'); p.setAttribute('d', d); svg.appendChild(p);
    });
    el.appendChild(svg);
    if (!animate) return;
    var t = delay;
    Array.prototype.forEach.call(svg.querySelectorAll('path'), function (p) {
      var len = p.getTotalLength(), dur = Math.min(.9, .25 + len / 900);
      p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
      p.getBoundingClientRect();
      p.style.transition = 'stroke-dashoffset ' + dur.toFixed(2) + 's cubic-bezier(.45,.1,.3,1) ' + t.toFixed(2) + 's';
      requestAnimationFrame(function () { p.style.strokeDashoffset = 0; });
      t += dur * .9;
    });
  }

  // les coches d'une même liste se suivent
  document.querySelectorAll('.c-check').forEach(function (ul) {
    ul.querySelectorAll('[data-hand]').forEach(function (m, i) { m.setAttribute('data-delay', (i * .14).toFixed(2)); });
  });

  var done = new Set();
  // trace une seule fois l'élément arrivé à l'écran et allume ses annotations
  function reveal(el) {
    if (done.has(el)) return; done.add(el);
    draw(el, !arteReduce);
    var box = el.closest('figure, .c-loop-pair, li, .c-pair');
    if (box) box.querySelectorAll('.hn').forEach(function (n) { n.classList.add('is-on'); });
  }
  if ('IntersectionObserver' in window && !arteReduce) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: .4 });
    marks.forEach(function (m) { io.observe(m); });
    // les numéros de la semaine apparaissent avec elle
    var week = document.querySelector('.c-week');
    if (week) new IntersectionObserver(function (en, o) {
      if (en[0].isIntersecting) { week.querySelectorAll('.hn').forEach(function (n, i) { setTimeout(function () { n.classList.add('is-on'); }, i * 160); }); o.disconnect(); }
    }, { threshold: .3 }).observe(week);
  } else {
    marks.forEach(reveal);
    document.querySelectorAll('.hn').forEach(function (n) { n.classList.add('is-on'); });
  }
  // la taille change : on redessine sans animation ce qui est déjà tracé
  var rt = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { done.forEach(function (el) { draw(el, false); }); }, 150);
  });
})();

/* 2. Les lecteurs des vidéos parlées : rien ne part seul, rien ne se charge avant le clic.
   Le bouton de lecture ou un clic sur la vidéo la lance avec le son et arrête les autres ;
   une vidéo qui sort de l'écran s'arrête et retrouve son bouton de lecture. */
(function () {
  var players = Array.prototype.slice.call(document.querySelectorAll('.c-player'));
  function vid(fig) { return fig.querySelector('video'); }
  function ui(fig, mode) {          // repos : le bouton de lecture ; son : les commandes de la vidéo
    var b = fig.querySelector('.c-play'), v = vid(fig);
    var avait = fig.contains(document.activeElement) ? document.activeElement : null;
    if (b) b.hidden = mode !== 'repos';
    v.controls = mode === 'son';
    // le bouton qui avait le focus vient d'être masqué : le focus passe à la vidéo, qui a ses commandes
    if (avait && avait.hidden) v.focus({ preventScroll: true });
  }
  function repos(fig) {
    var v = vid(fig);
    if (!v.paused) v.pause();
    ui(fig, 'repos');
  }
  function start(fig) {
    players.forEach(function (o) { if (o !== fig && !vid(o).paused) repos(o); });
    var v = vid(fig);
    v.muted = false;
    ui(fig, 'son');
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  }
  players.forEach(function (fig) {
    var v = vid(fig), b = fig.querySelector('.c-play');
    ui(fig, 'repos');   // le HTML porte controls pour la lecture sans script : le lecteur de la page prend la main
    if (b) b.addEventListener('click', function () { start(fig); });
    v.addEventListener('click', function () { if (!v.controls) start(fig); });
    v.addEventListener('ended', function () { ui(fig, 'repos'); });
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (!en.isIntersecting && !vid(en.target).paused) repos(en.target); });
    });
    players.forEach(function (f) { io.observe(f); });
  }
  // « Voir le film avec le son » : on descend au film et on le lance
  document.querySelectorAll('[data-watch]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var fig = document.querySelector(btn.getAttribute('data-watch'));
      if (!fig) return;
      fig.scrollIntoView({ behavior: arteReduce ? 'auto' : 'smooth', block: 'center' });
      start(fig);
    });
  });
})();

/* 3. Les boucles muettes (le début du film, les carrousels animés) : lecture seulement à l'écran,
   jamais si l'appareil demande moins de mouvement ou économise ses données ; data-rate accélère
   les carrousels, une barre montre qu'ils défilent seuls, et un bouton Pause / Lecture les arrête
   (une boucle mise en pause ne repart pas seule). Les commandes natives ne reviennent que
   dans ces deux cas ; sinon la boucle de l’en-tête est recouverte d’un bouton ▶ vers le film. */
(function () {
  var vids = document.querySelectorAll('video[data-autoplay]');
  vids.forEach(function (v) {
    var r = parseFloat(v.getAttribute('data-rate') || 1);
    v.defaultPlaybackRate = r; v.playbackRate = r;
    v.addEventListener('loadedmetadata', function () { v.playbackRate = r; });
    var bar = v.parentNode.querySelector('.c-prog i');
    if (bar) {
      var tick = function () { if (v.duration) bar.style.width = (v.currentTime / v.duration * 100).toFixed(2) + '%'; if (!v.paused) requestAnimationFrame(tick); };
      v.addEventListener('play', function () { requestAnimationFrame(tick); });
    }
  });
  if (arteReduce || (navigator.connection && navigator.connection.saveData)) { vids.forEach(function (v) { v.controls = true; }); return; }
  if (!('IntersectionObserver' in window)) return;
  vids.forEach(function (v) { v.controls = false; });   // commandes natives du HTML remplacées par Pause / Lecture
  function lire(v) { v.muted = true; v.playbackRate = parseFloat(v.getAttribute('data-rate') || 1); var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  vids.forEach(function (v) {
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'c-pause'; btn.textContent = 'Pause';
    btn.addEventListener('click', function () {
      if (v.dataset.pause) { delete v.dataset.pause; lire(v); } else { v.dataset.pause = '1'; v.pause(); }
      btn.textContent = v.dataset.pause ? 'Lecture' : 'Pause';
    });
    // la boucle de l’en-tête : toute la vidéo devient un bouton qui lance le film avec le son
    var reel = v.closest('.c-reel'), watch = reel && reel.querySelector('.c-watch');
    if (watch) {
      var go = document.createElement('button');
      go.type = 'button'; go.className = 'c-reel-go'; go.setAttribute('aria-label', watch.textContent);
      go.addEventListener('click', function () { watch.click(); });
      v.parentNode.appendChild(go);
    }
    v.parentNode.appendChild(btn);
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var v = en.target;
      if (en.isIntersecting && !v.dataset.pause) lire(v);
      else if (!en.isIntersecting && !v.paused) v.pause();
    });
  }, { threshold: .35 });
  vids.forEach(function (v) { io.observe(v); });
})();

/* 4. Les carrousels à la souris : deux boutons précédent / suivant sous chaque rangée qui défile
   (affichés seulement avec un pointeur fin, arte.css) ; en butée, le bouton se désactive. */
(function () {
  document.querySelectorAll('.c-strip, .c-row').forEach(function (rangee) {
    var suite = rangee.nextElementSibling;
    var hint = suite && (suite.classList.contains('hint') ? suite : suite.querySelector('.hint'));
    if (!hint) return;
    var nom = rangee.classList.contains('c-row') ? ['Posts précédents', 'Posts suivants'] : ['Slides précédentes', 'Slides suivantes'];
    var nav = document.createElement('div');
    nav.className = 'c-defil';
    var boutons = [-1, 1].map(function (sens, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', nom[i]);
      b.innerHTML = '<span aria-hidden="true">' + (sens < 0 ? '←' : '→') + '</span>';
      b.addEventListener('click', function () {
        rangee.scrollBy({ left: sens * rangee.clientWidth * .8, behavior: arteReduce ? 'auto' : 'smooth' });
      });
      nav.appendChild(b);
      return b;
    });
    function butees() {
      boutons[0].disabled = rangee.scrollLeft <= 1;
      boutons[1].disabled = rangee.scrollLeft + rangee.clientWidth >= rangee.scrollWidth - 1;
      // un bouton désactivé perd le focus : on le reporte sur l’autre
      boutons.forEach(function (b, i) { if (b.disabled && document.activeElement === b) boutons[1 - i].focus(); });
    }
    rangee.addEventListener('scroll', butees, { passive: true });
    window.addEventListener('resize', butees);
    hint.after(nav);
    butees();
  });
})();
