/* La ligne : la voix ne part qu'une fois la phrase vraiment à l'écran (onglet visible, phrase dans la fenêtre),
   pour que personne ne rate l'animation d'arrivée. */
(function () {
  var h = document.querySelector('.lv');
  if (!h) return;
  function go() { h.classList.add('go'); }
  if (!('IntersectionObserver' in window)) { go(); return; }
  var io = new IntersectionObserver(function (entries) {
    if (document.visibilityState !== 'visible') return;
    if (entries.some(function (e) { return e.isIntersecting; })) { go(); io.disconnect(); }
  }, { threshold: 0.4 });
  io.observe(h);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && !h.classList.contains('go')) { io.unobserve(h); io.observe(h); }
  });
})();

/* La ligne : au survol (souris seulement), les mots proches du pointeur montent la voix (et « tout bas. » sort de l'ombre).
   T = graisse → largeur (font-stretch) qui garde à chaque mot la même place. */
(function () {
  var h = document.querySelector('.lv');
  if (!h || !window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var W = [].slice.call(h.querySelectorAll('.w'));
  var T = [[100, 83.4], [200, 81.92], [300, 79.78], [400, 77.41], [500, 75.06], [600, 72.45], [700, 69.69], [800, 66.06], [900, 62]];
  function st(w) { for (var k = 1; k < T.length; k++) if (w <= T[k][0]) { var a = T[k - 1], b = T[k], t = (w - a[0]) / (b[0] - a[0]); return a[1] + t * (b[1] - a[1]); } return 62; }
  var base = W.map(function (e) { return +getComputedStyle(e).getPropertyValue('--w'); });
  var op = W.map(function (e) { var o = getComputedStyle(e).getPropertyValue('--o'); return o ? +o : 1; });   /* « tout bas. » reprend sa pleine opacité quand la voix y monte */
  var cur = base.slice(), tgt = base.slice(), px = -1e4, py = -1e4, raf = 0, ready = false;
  function center(e) { var r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  function aim() {
    var R = Math.max(160, h.getBoundingClientRect().width * .22);
    W.forEach(function (e, i) { var c = center(e), d = Math.hypot(c[0] - px, (c[1] - py) * 1.4), b = Math.max(0, 1 - d / R); b = b * b * (3 - 2 * b); tgt[i] = base[i] + (900 - base[i]) * b; });
  }
  function tick() {
    var moving = false;
    W.forEach(function (e, i) { var d = tgt[i] - cur[i]; if (Math.abs(d) > .5) { cur[i] += d * .14; moving = true; } else cur[i] = tgt[i];
      e.style.fontWeight = cur[i].toFixed(1); e.style.fontStretch = st(cur[i]).toFixed(2) + '%';
      if (op[i] < 1) e.style.opacity = (op[i] + (1 - op[i]) * Math.max(0, (cur[i] - base[i]) / (900 - base[i]))).toFixed(3); });
    raf = moving ? requestAnimationFrame(tick) : 0;
  }
  function go() { if (ready && !raf) raf = requestAnimationFrame(tick); }
  W[W.length - 1].addEventListener('animationend', function () { h.classList.add('vivant'); ready = true; aim(); go(); });   /* « bas. » finit en dernier */
  var zone = h.parentNode;
  zone.addEventListener('pointermove', function (ev) { px = ev.clientX; py = ev.clientY; aim(); go(); });
  zone.addEventListener('pointerleave', function () { px = py = -1e4; aim(); go(); });
})();
