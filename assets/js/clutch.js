/* Clutch · interactions : 1. titres « une » calibrés, 2. composeur de une, 3. vidéos et défilement des bandes. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. la une */
  var ctx = document.createElement('canvas').getContext('2d');
  var FONT = '"League Gothic", "Arial Narrow", sans-serif';
  function ink(text, size) {
    ctx.font = size + 'px ' + FONT;
    var m = ctx.measureText(text);
    return { w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, left: m.actualBoundingBoxLeft };
  }
  function une(el) {
    var W = el.clientWidth;
    if (!W) return;
    Array.prototype.forEach.call(el.children, function (sp) {
      var t = sp.textContent.toLocaleUpperCase('fr-FR').trim();
      if (!t) { sp.style.fontSize = '0px'; return; }
      var a = ink(t, 100);
      if (a.w <= 0) return;
      var z = 100 * W / a.w;
      var b = ink(t, z);
      z = z * W / b.w;                 /* deuxième passe : l’approche ne varie pas tout à fait en proportion */
      b = ink(t, z);
      sp.style.fontSize = z.toFixed(2) + 'px';
      sp.style.marginLeft = b.left.toFixed(2) + 'px';
    });
  }
  var unes = Array.prototype.slice.call(document.querySelectorAll('.une'));
  function all() { unes.forEach(une); }
  var ready = document.fonts && document.fonts.load ? document.fonts.load('100px "League Gothic"').then(function () { return document.fonts.ready; }) : Promise.resolve();
  ready.then(function () {
    all();
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(function (entries) { entries.forEach(function (e) { une(e.target); }); });
      unes.forEach(function (u) { ro.observe(u); });
    } else window.addEventListener('resize', all);
  });

  /* 2. composez votre une */
  var essai = document.getElementById('essai');
  var sortie = document.querySelector('.c-slide-t');
  if (essai && sortie) {
    var compose = function () {
      var lignes = essai.value.split(/\n/).map(function (l) { return l.replace(/\s+/g, ' ').trim().slice(0, 40); })
        .filter(Boolean).slice(0, 4);
      sortie.textContent = '';
      lignes.forEach(function (l) { var s = document.createElement('span'); s.textContent = l; sortie.appendChild(s); });
      ready.then(function () { une(sortie); });
    };
    essai.addEventListener('input', compose);
    compose();
  }

  /* 3a. les vidéos : muettes à l’écran, le son sur action ; le script prend la main,
     les boutons Pause et Son remplacent les commandes natives du HTML */
  var vids = Array.prototype.slice.call(document.querySelectorAll('video[data-auto]'));
  vids.forEach(function (v) { v.controls = false; });
  function jouer(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  /* bouton Pause de chaque vidéo : son libellé suit l'état réel ; une vidéo arrêtée par le visiteur
     n'est pas relancée au défilement */
  Array.prototype.forEach.call(document.querySelectorAll('.btn-pause'), function (b) {
    var v = b.parentNode.querySelector('video');
    if (!v) return;
    var etat = b.querySelector('.btn-pause-etat');
    var maj = function () { etat.textContent = v.paused ? 'Lecture' : 'Pause'; };
    v.addEventListener('play', maj);
    v.addEventListener('pause', maj);
    b.addEventListener('click', function () {
      if (v.paused) { delete v.dataset.arret; jouer(v); } else { v.dataset.arret = '1'; v.pause(); }
    });
    maj();
  });
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) {
          if (v.dataset.arret) return;
          if (v.preload === 'none') v.preload = 'auto';
          jouer(v);
        }
        else if (!v.paused) v.pause();
      });
    }, { threshold: 0.35 });
    var start = function () { vids.forEach(function (v) { io.observe(v); }); };
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
  }
  /* bouton Son : libellé fixe, l'état est porté par aria-pressed */
  var sons = Array.prototype.slice.call(document.querySelectorAll('.c-son'));
  function libelle(b, on) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  sons.forEach(function (b) {
    var v = b.parentNode.querySelector('video');
    if (!v) return;
    if (reduce) b.firstChild.textContent = 'Lire avec le son';
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      sons.forEach(function (o) {
        if (o === b) return;
        var ov = o.parentNode.querySelector('video');
        if (ov) { ov.muted = true; if (reduce) ov.pause(); }
        libelle(o, false);
      });
      v.muted = !on;
      if (on) { delete v.dataset.arret; if (v.ended || v.currentTime > v.duration - .4) v.currentTime = 0; jouer(v); }
      else if (reduce) v.pause();
      libelle(b, on);
    });
  });

  /* 3b. le fil : une image à la fois aux flèches, le doigt ailleurs */
  var row = document.querySelector('.c-fil-row');
  var fleches = Array.prototype.slice.call(document.querySelectorAll('.c-arrow'));
  if (row && fleches.length) {
    var items = Array.prototype.slice.call(row.children);
    var etat = function () {
      var max = row.scrollWidth - row.clientWidth - 2;
      fleches[0].disabled = row.scrollLeft <= 2;
      fleches[1].disabled = row.scrollLeft >= max;
    };
    fleches.forEach(function (f) {
      f.addEventListener('click', function () {
        var dir = parseInt(f.getAttribute('data-dir'), 10);
        var pad = parseFloat(getComputedStyle(row).scrollPaddingLeft) || 0;
        var x = row.scrollLeft + pad, cible = null;
        if (dir > 0) { for (var i = 0; i < items.length; i++) if (items[i].offsetLeft > x + 4) { cible = items[i]; break; } }
        else { for (var j = items.length - 1; j >= 0; j--) if (items[j].offsetLeft < x - 4) { cible = items[j]; break; } }
        var to = cible ? cible.offsetLeft - pad : (dir > 0 ? row.scrollWidth : 0);
        row.scrollTo({ left: to, behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    row.addEventListener('scroll', function () { window.requestAnimationFrame(etat); }, { passive: true });
    window.addEventListener('resize', etat);
    etat();
  }

  /* 3c. les bandes qui ne défilent que sur téléphone (casting, charte) : un arrêt clavier nommé
     seulement quand elles dépassent ; le nom vient de data-defile */
  var bandes = Array.prototype.slice.call(document.querySelectorAll('[data-defile]'));
  var focusables = function () {
    bandes.forEach(function (el) {
      if (el.scrollWidth > el.clientWidth + 1) {
        el.setAttribute('tabindex', '0');
        el.setAttribute('role', 'region');
        el.setAttribute('aria-label', el.getAttribute('data-defile'));
      } else {
        el.removeAttribute('tabindex');
        el.removeAttribute('role');
        el.removeAttribute('aria-label');
      }
    });
  };
  if (bandes.length) {
    window.addEventListener('resize', focusables);
    focusables();
  }
})();
