/* Walden × Villa Beausoleil · interactions de la page */

/* 1. Le médaillon de l'en-tête : le personnage de chaque épisode, animé image par image
   à sa cadence d'origine (5 images par seconde pour le trèfle, 3 pour l'olive).
   Le trèfle pousse puis garde sa saccade ; l'olive surgit puis cligne de l'œil.
   Les épisodes alternent seuls tant que la scène est visible ; un choix les arrête
   et affiche le même épisode dans le lecteur,
   le survol les met en pause, et rien ne bouge si l'appareil demande moins de mouvement. */
(function () {
  var stage = document.querySelector('[data-stage]');
  if (!stage) return;
  var order = ['trefle', 'olivier'];
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var toggle = stage.querySelector('[data-toggle]');
  var announce = stage.querySelector('[data-announce]');
  var parts = {};
  order.forEach(function (k) {
    parts[k] = {
      ch: stage.querySelector('[data-char="' + k + '"]'),
      plate: stage.querySelector('[data-plate="' + k + '"]'),
      lab: stage.querySelector('[data-legende="' + k + '"]'),
      pick: stage.querySelector('[data-pick="' + k + '"]')
    };
  });
  var cur = 'trefle', timer = null, visible = true, hover = false, stopped = reduce, frozen = false, picked = false;

  // une planche de sprites : n images rangées en grille de « cols » colonnes
  function Sprite(ch) {
    var n = +ch.dataset.images, cols = +ch.dataset.cols, rows = Math.ceil(n / cols);
    var fps = +ch.dataset.fps, loop = +ch.dataset.loop, sp = ch.querySelector('.w-sp');
    var i = 0, iv = null, ready = false, wantPlay = false;
    sp.style.backgroundSize = (cols * 100) + '% ' + (rows * 100) + '%';
    function draw() {
      var c = i % cols, r = Math.floor(i / cols);
      sp.style.backgroundPosition = (cols > 1 ? c / (cols - 1) * 100 : 0) + '% ' + (rows > 1 ? r / (rows - 1) * 100 : 0) + '%';
    }
    function step() { i = i + 1 >= n ? loop : i + 1; draw(); }
    this.load = function (cb) {
      if (ready || reduce) return;
      var im = new Image();
      im.onload = function () {
        sp.style.backgroundImage = 'url("' + ch.dataset.sprite + '")';
        ready = true; ch.classList.add('has-sp');
        i = 0; draw();
        if (wantPlay) start();
        if (cb) cb();
      };
      im.src = ch.dataset.sprite;
    };
    function start() { clearInterval(iv); iv = setInterval(step, 1000 / fps); }
    this.play = function (fromStart) {
      wantPlay = true;
      if (!ready) return;
      if (fromStart) { i = 0; draw(); }
      start();
    };
    this.stop = function () { wantPlay = false; clearInterval(iv); iv = null; };
    this.isReady = function () { return ready; };
  }

  var sprites = {};
  order.forEach(function (k) { sprites[k] = new Sprite(parts[k].ch); });

  if (reduce) {
    order.forEach(function (k) { parts[k].ch.classList.add('is-static'); });
  } else {
    // le trèfle d'abord ; s'il tarde, l'image fixe prend le relais
    var fallback = setTimeout(function () { if (!sprites.trefle.isReady()) parts.trefle.ch.classList.add('is-static'); }, 1400);
    sprites.trefle.load(function () {
      clearTimeout(fallback); parts.trefle.ch.classList.remove('is-static');
      sprites.olivier.load();
    });
    sprites.trefle.play(true);
  }

  function show(k) {
    if (k === cur) return;
    var p = parts[cur], q = parts[k];
    sprites[cur].stop();
    p.ch.classList.remove('is-on', 'is-pop'); p.plate.classList.remove('is-on');
    p.lab.hidden = true; p.pick.setAttribute('aria-pressed', 'false');
    cur = k;
    q.plate.classList.add('is-on'); q.lab.hidden = false; q.pick.setAttribute('aria-pressed', 'true');
    if (!sprites[k].isReady()) q.ch.classList.add('is-static');
    void q.ch.offsetWidth;                         // relance l'animation d'arrivée
    q.ch.classList.add('is-on');
    if (k === 'olivier') q.ch.classList.add('is-pop');
    if (!reduce && visible && !frozen) sprites[k].play(true);
  }
  function next() { show(order[(order.indexOf(cur) + 1) % order.length]); }
  function tick() {
    clearTimeout(timer);
    if (stopped) return;
    timer = setTimeout(function () { if (visible && !hover && !document.hidden) next(); tick(); }, 7600);
  }
  // libellé fixe « Mettre en pause l’animation » ; aria-pressed dit si la pause est en cours
  function pressed(on) { if (toggle) toggle.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  // choisir un épisode arrête l'alternance, le personnage choisi continue de vivre
  order.forEach(function (k) {
    parts[k].pick.addEventListener('click', function () {
      picked = true; stopped = true; frozen = false; clearTimeout(timer);
      show(k); if (visible && !reduce) sprites[k].play(false);
      pressed(false);
      // seul le choix de la personne est annoncé, jamais l'alternance automatique
      if (announce) announce.textContent = 'Épisode ' + (order.indexOf(k) + 1) + ', ' + parts[k].pick.textContent + ', affiché';
      // le lecteur des épisodes suit le choix, sans faire défiler la page
      var tab = document.querySelector('[data-episodes] [data-episode="' + (order.indexOf(k) + 1) + '"]');
      if (tab && tab.getAttribute('aria-pressed') !== 'true') tab.click();
    });
  });
  // la pause fige le personnage et l'alternance ; la reprise relance l'alternance si aucun épisode n'a été choisi
  if (toggle && !reduce) {
    toggle.hidden = false;
    toggle.addEventListener('click', function () {
      if (frozen) { frozen = false; stopped = picked; if (visible) sprites[cur].play(false); }
      else { frozen = true; stopped = true; sprites[cur].stop(); }
      pressed(frozen);
      tick();
    });
  }
  stage.addEventListener('mouseenter', function () { hover = true; });
  stage.addEventListener('mouseleave', function () { hover = false; });
  // hors de l'écran, plus rien ne tourne
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) {
      visible = e[0].isIntersecting;
      if (reduce) return;
      if (visible && !frozen) sprites[cur].play(false); else sprites[cur].stop();
    }, { threshold: .1 }).observe(stage);
  }
  tick();
})();

/* 2. Les épisodes : un lecteur à la fois ; changer d'épisode met l'autre en pause.
   Rien ne part seul : l'épisode attend un clic sur ses commandes ou sur la planche contact.
   Sans JavaScript, les deux lecteurs restent visibles l'un sous l'autre. */
(function () {
  var box = document.querySelector('[data-episodes]');
  if (!box) return;
  var btns = box.querySelectorAll('[data-episode]'), panels = box.querySelectorAll('[data-panel]');
  panels.forEach(function (p) { p.hidden = p.dataset.panel !== '1'; });
  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.dataset.episode;
      btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      panels.forEach(function (p) {
        var on = p.dataset.panel === k;
        if (!on) { var v = p.querySelector('video'); if (v && !v.paused) v.pause(); }
        p.hidden = !on;
      });
      // le médaillon de l'en-tête suit le choix
      var pick = document.querySelectorAll('[data-pick]')[k - 1];
      if (pick && pick.getAttribute('aria-pressed') !== 'true') pick.click();
    });
  });
})();

/* 3. L'archive et le dessin : le curseur découvre la couche du studio.
   À la première apparition, la ligne fait un aller-retour pour montrer le geste. */
(function () {
  var fig = document.querySelector('[data-comparaison]');
  if (!fig) return;
  var range = fig.querySelector('[data-comparaison-curseur]');
  var touched = false;
  function set(v) { fig.style.setProperty('--x', v + '%'); }
  range.addEventListener('input', function () { touched = true; set(range.value); });
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (e) {
    if (!e[0].isIntersecting) return;
    io.disconnect();
    var t0 = null, dur = 2600;
    function frame(now) {
      if (touched) return;
      if (t0 === null) t0 = now;
      var t = Math.min((now - t0) / dur, 1);
      var v = 50 - 28 * Math.sin(t * Math.PI * 2) * (1 - t * .35);   // 50 → 22 → 69 → 50
      set(v.toFixed(2)); range.value = Math.round(v);
      if (t < 1) requestAnimationFrame(frame); else { set(50); range.value = 50; }
    }
    setTimeout(function () { requestAnimationFrame(frame); }, 700);
  }, { threshold: .6 });
  io.observe(fig);
})();

/* 4. Les boucles muettes (saccade, détourage) : elles ne tournent qu'à l'écran.
   Chaque groupe de boucles a son bouton pause ; une pause demandée n'est pas relancée par le défilement.
   Elles portent leurs commandes dans le HTML ; le script les retire quand il prend la main.
   Avec moins de mouvement demandé ou en économie de données, elles restent sur leur image
   avec leurs commandes. */
(function () {
  var loops = document.querySelectorAll('.w-loop');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saveData = navigator.connection && navigator.connection.saveData;
  if (reduce || saveData || !('IntersectionObserver' in window)) return;
  loops.forEach(function (v) { v.controls = false; });
  function play(v) { if (v.preload === 'none') v.preload = 'auto'; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  // un groupe : la saccade seule, ou la paire d'olives de la démonstration
  var groups = [];
  loops.forEach(function (v) {
    var box = v.closest('.w-demo-g') || v.parentNode;
    var g = groups.filter(function (x) { return x.box === box; })[0];
    if (!g) {
      g = { box: box, videos: [], paused: false, seen: false, btn: document.createElement('button') };
      g.btn.type = 'button'; g.btn.className = 'w-pause w-pause--boucle'; g.btn.setAttribute('aria-pressed', 'false');
      groups.push(g);
    }
    g.videos.push(v);
  });
  groups.forEach(function (g) {
    var fig = g.box.closest('figure'), cap = fig && fig.querySelector('figcaption');
    var nom = g.videos.length > 1 && cap ? cap.textContent : g.videos[0].getAttribute('aria-label');
    g.btn.setAttribute('aria-label', 'Mettre en pause l’animation\u202F: ' + nom);
    g.btn.addEventListener('click', function () {
      g.paused = !g.paused;
      g.btn.setAttribute('aria-pressed', g.paused ? 'true' : 'false');
      g.videos.forEach(function (v) { if (g.paused) v.pause(); else if (g.seen) play(v); });
    });
    g.box.appendChild(g.btn);
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var v = e.target, g = groups.filter(function (x) { return x.videos.indexOf(v) > -1; })[0];
      g.seen = e.isIntersecting;
      if (e.isIntersecting) { if (!g.paused) play(v); }
      else v.pause();
    });
  }, { rootMargin: '200px 0px', threshold: .01 });
  loops.forEach(function (v) { io.observe(v); });
})();

/* 4 bis. La planche contact : un clic sur un plan affiche l'épisode,
   le remonte à l'écran et le lance à ce moment-là, avec le son.
   Un bouton posé en haut du lecteur ramène ensuite au plan cliqué. */
(function () {
  var box = document.querySelector('[data-episodes]');
  var plans = document.querySelectorAll('.w-plan');
  if (!box || !plans.length) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dernier = null, retour = document.createElement('button');
  retour.type = 'button'; retour.className = 'w-retour'; retour.hidden = true;
  retour.innerHTML = '<span aria-hidden="true">↓</span> Revenir à la planche';
  retour.addEventListener('click', function () {
    retour.hidden = true;
    box.querySelectorAll('video').forEach(function (v) { if (!v.paused) v.pause(); });
    if (!dernier) return;
    dernier.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    dernier.focus({ preventScroll: true });
  });
  plans.forEach(function (b) {
    var tc = b.querySelector('.w-tc'), im = b.querySelector('img');
    b.setAttribute('aria-label', 'Épisode ' + b.dataset.episode + ', ' + (tc ? tc.textContent : '') + '\u202F: ' + (im ? im.alt : '') + '. Lancer l’épisode ici, avec le son');
    b.addEventListener('click', function () {
      var k = b.dataset.episode, t = Math.max(0, parseFloat(b.dataset.temps) - 1);
      var tab = box.querySelector('[data-episode="' + k + '"]'), fig = box.querySelector('[data-panel="' + k + '"]');
      if (!fig) return;
      if (tab && tab.getAttribute('aria-pressed') !== 'true') tab.click();
      var v = fig.querySelector('video');
      v.muted = false;
      v.currentTime = t;
      if (v.readyState < 1) v.addEventListener('loadedmetadata', function () { if (Math.abs(v.currentTime - t) > 1) v.currentTime = t; }, { once: true });
      var p = v.play(); if (p && p.catch) p.catch(function () {});
      fig.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      // le focus suit la page jusqu'au lecteur, sur le bouton de retour
      dernier = b; fig.appendChild(retour); retour.hidden = false;
      retour.focus({ preventScroll: true });
    });
  });
})();

/* 5. Apparitions au défilement. */
(function () {
  var els = document.querySelectorAll('.w-rv, .w-rvi');
  if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -6% 0px', threshold: .08 });
  els.forEach(function (e) { io.observe(e); });
})();
