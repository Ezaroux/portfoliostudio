/* Criarde · interactions de la page.
   1. Le lettrage se tape lettre par lettre au chargement, comme à la fin du film.
   2. Le film part sans le son quand il arrive à l'écran ; la pause, le son et la relecture sont à la demande.
   3. La gamme : la scène reste à l'écran, chaque teinte la remplace d'un coup au défilement,
      sa remarque se tape au clavier (36 signes par seconde) et son tube s'allume.
   4. Le FOOH tourne en boucle à l'écran ; la pause et le son sont à la demande.
   5. L'écran de fin : « Ça se voit. », puis « C'est le but. » sept images plus tard. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  function play(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  var FRAME = 1000 / 24;

  /* hauteur de l'en-tête : la scène de la gamme se cale dessous */
  var top = document.querySelector('.top');
  function topH() { if (top) document.documentElement.style.setProperty('--top-h', top.offsetHeight + 'px'); }
  topH();
  window.addEventListener('resize', topH);

  /* 1. Le lettrage : une lettre toutes les 4 images, la frappe tient une image à 104 % */
  var lettrage = document.querySelector('.c-let');
  if (lettrage && !reduce) {
    var letters = lettrage.querySelectorAll('.c-let-l');
    var i = 0;
    var go = function () {
      var l = letters[i];
      if (!l) { setTimeout(function () { lettrage.classList.add('is-done'); }, 120); return; }
      l.style.opacity = '1';
      l.style.transform = 'scale(1.04)';
      setTimeout(function () { l.style.transform = 'none'; }, FRAME);
      i++;
      setTimeout(go, FRAME * 4);
    };
    var start = function () { setTimeout(go, 260); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
  } else if (lettrage) {
    lettrage.classList.add('is-done');
  }

  /* 2. Le film de lancement : le HTML porte les commandes natives et deux sources (1080 au-dessus de 1100 px) ;
     le script retire les commandes quand il prend la main, et ne charge le film qu'à son approche.
     Mouvement réduit ou économie de données : rien ne part seul, les commandes natives restent. */
  var film = document.querySelector('.c-film-video');
  if (film) {
    var btnSon = document.querySelector('[data-film="son"]');
    var btnRe = document.querySelector('[data-film="rejouer"]');
    var btnPause = document.querySelector('[data-film="pause"]');
    /* une pause demandée tient : le défilement ne relance plus le film */
    var userPaused = false;
    var syncPause = function () { if (btnPause) btnPause.textContent = film.paused ? 'Lecture' : 'Pause'; };
    film.addEventListener('play', syncPause);
    film.addEventListener('pause', syncPause);
    /* le libellé du son dit l'action suivante, y compris quand le son change par les commandes natives */
    var syncSon = function () { if (btnSon) btnSon.textContent = film.muted ? 'Avec le son' : 'Couper le son'; };
    film.addEventListener('volumechange', syncSon);
    var loaded = false;
    var load = function () {
      if (loaded) return; loaded = true;
      film.preload = 'metadata';
    };
    var saveData = !!(navigator.connection && navigator.connection.saveData);
    if (!reduce && !saveData && hasIO) {
      film.controls = false;
      new IntersectionObserver(function (e, o) {
        if (e[0].isIntersecting) { load(); o.disconnect(); }
      }, { rootMargin: '600px 0px' }).observe(film);
      new IntersectionObserver(function (e) {
        if (e[0].isIntersecting) { load(); if (!film.ended && !userPaused) play(film); }
        else if (!film.paused) film.pause();
      }, { threshold: .4 }).observe(film);
    } else {
      loaded = true;
    }
    if (btnPause) btnPause.addEventListener('click', function () {
      load();
      if (film.paused) { userPaused = false; if (film.ended) film.currentTime = 0; play(film); }
      else { userPaused = true; film.pause(); }
    });
    if (btnSon) btnSon.addEventListener('click', function () {
      load();
      userPaused = false;
      var on = film.muted;
      film.muted = !on;
      /* dès que le son est demandé, les commandes natives reviennent */
      if (on) film.controls = true;
      if (on && (film.paused || film.ended)) { if (film.ended) film.currentTime = 0; play(film); }
    });
    if (btnRe) btnRe.addEventListener('click', function () { load(); userPaused = false; film.currentTime = 0; play(film); });
  }

  /* 3. La gamme */
  var stage = document.querySelector('.c-stage');
  if (stage) {
    var steps = stage.querySelectorAll('.c-step');
    var bars = stage.querySelectorAll('.c-stage-bars i');
    var vids = stage.querySelectorAll('.c-step-tube video');
    var cur = -1, typing = null;
    /* les tubes ne se chargent et ne jouent qu'une fois la scène proche de l'écran */
    var near = !hasIO;
    var texts = [];
    steps.forEach(function (s, k) {
      var on = s.querySelector('.c-type-on'), off = s.querySelector('.c-type-off');
      texts[k] = on.textContent + off.textContent;
    });
    if (reduce) vids.forEach(function (v) { v.poster = v.getAttribute('data-end'); });
    var loadVids = function () {
      if (reduce || (navigator.connection && navigator.connection.saveData)) return;
      vids.forEach(function (v) { if (!v.getAttribute('src')) { v.src = v.getAttribute('data-src'); v.preload = 'auto'; } });
    };
    var type = function (k) {
      var s = steps[k], on = s.querySelector('.c-type-on'), off = s.querySelector('.c-type-off'), t = texts[k];
      if (typing) { clearInterval(typing.id); var p = typing; p.s.classList.remove('is-typing'); p.s.classList.add('is-typed'); p.on.textContent = texts[p.k]; p.off.textContent = ''; typing = null; }
      if (reduce) { on.textContent = t; off.textContent = ''; s.classList.add('is-typed'); return; }
      var n = 1;
      on.textContent = t.slice(0, n); off.textContent = t.slice(n);
      s.classList.remove('is-typed'); s.classList.add('is-typing');
      var id = setInterval(function () {
        n++;
        on.textContent = t.slice(0, n); off.textContent = t.slice(n);
        if (n >= t.length) { clearInterval(id); typing = null; s.classList.remove('is-typing'); s.classList.add('is-typed'); }
      }, 1000 / 36);
      typing = { id: id, s: s, on: on, off: off, k: k };
    };
    var show = function (k) {
      if (k === cur) return;
      var prev = cur; cur = k;
      steps.forEach(function (s, j) { s.classList.toggle('is-on', j === k); });
      bars.forEach(function (b, j) { b.classList.toggle('is-past', j <= k); });
      if (prev > -1) { var pv = vids[prev]; if (pv && !pv.paused) pv.pause(); }
      type(k);
      var v = vids[k];
      if (v && !reduce && near) {
        loadVids();
        try { v.currentTime = 0; } catch (e) {}
        play(v);
      }
    };
    var tick = function () {
      var r = stage.getBoundingClientRect();
      var pin = stage.querySelector('.c-stage-pin');
      var span = stage.offsetHeight - pin.offsetHeight;
      var p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      show(Math.min(steps.length - 1, Math.floor(p * steps.length)));
    };
    var raf = 0;
    var onScroll = function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; tick(); }); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    if (hasIO) {
      new IntersectionObserver(function (e) {
        near = e[0].isIntersecting;
        if (near) { loadVids(); var v = vids[cur]; if (v && !reduce && v.paused) play(v); }
      }, { rootMargin: '200px 0px' }).observe(stage);
    }
    tick();
  }

  /* 4. Le FOOH : boucle muette à l'écran, pause et son à la demande */
  var fooh = document.querySelector('.c-fooh video');
  if (fooh) {
    var fb = document.querySelector('[data-fooh="son"]');
    var fp = document.querySelector('[data-fooh="pause"]');
    var foohPaused = false;
    var syncFooh = function () { if (fp) fp.textContent = fooh.paused ? 'Lecture' : 'Pause'; };
    fooh.addEventListener('play', syncFooh);
    fooh.addEventListener('pause', syncFooh);
    fooh.addEventListener('volumechange', function () { if (fb) fb.textContent = fooh.muted ? 'Avec le son' : 'Couper le son'; });
    if (!reduce && hasIO) {
      fooh.controls = false;
      new IntersectionObserver(function (e) {
        if (e[0].isIntersecting) { if (!foohPaused) play(fooh); } else if (!fooh.paused) fooh.pause();
      }, { threshold: .35 }).observe(fooh);
    }
    if (fp) fp.addEventListener('click', function () {
      if (fooh.paused) { foohPaused = false; play(fooh); } else { foohPaused = true; fooh.pause(); }
    });
    if (fb) fb.addEventListener('click', function () {
      var on = fooh.muted; fooh.muted = !on;
      if (on) fooh.controls = true;
      if (fooh.paused) { foohPaused = false; play(fooh); }
    });
  }

  /* 5. L'écran de fin : la signature arrive en deux temps, sept images d'écart */
  var sign = document.querySelector('.c-sign');
  if (sign && !reduce && hasIO) {
    var parts = sign.querySelectorAll('span');
    sign.classList.add('is-wait');
    var sio = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      sio.disconnect();
      setTimeout(function () { parts[0].style.visibility = 'visible'; }, FRAME * 10);
      setTimeout(function () { sign.classList.remove('is-wait'); parts[0].style.visibility = ''; }, FRAME * 17);
    }, { threshold: .9 });
    sio.observe(sign);
  }
})();
