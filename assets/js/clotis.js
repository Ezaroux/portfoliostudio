/* Clotis · interactions de la page */

/* 1. Scène de l’en-tête : cycle d’une requête et bouton « Couper l’accès » ;
   tourne seulement à l’écran et sans demande de mouvement réduit. */
(function () {
  var stage = document.querySelector('[data-stage]');
  if (!stage) return;
  var log = stage.querySelector('[data-log]');
  var cut = stage.querySelector('[data-cut]');
  var state = stage.querySelector('[data-state]');
  var announce = stage.querySelector('[data-announce]');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var reqs = [
    ['contrat-cession.pdf', 'résumé'],
    ['dossier-patient-2231', 'synthèse'],
    ['brevet-joint-v3.docx', 'traduction'],
    ['note-comite-audit.docx', 'relecture'],
    ['bail-commercial-lyon.pdf', 'résumé'],
    ['marche-public-0412.pdf', 'analyse'],
    ['plan-produit-2027.pptx', 'synthèse'],
  ];
  var k = 3,
    timers = [],
    visible = true,
    isCut = false,
    running = false;

  function clock() {
    var d = new Date();
    return [d.getHours(), d.getMinutes(), d.getSeconds()]
      .map(function (n) {
        return (n < 10 ? '0' : '') + n;
      })
      .join(':');
  }
  function line(f, a, s, alert) {
    var li = document.createElement('li');
    li.className = 'is-new' + (alert ? ' is-alert' : '');
    li.innerHTML =
      '<time></time><span class="f"></span><span class="a"></span><span class="s"></span>';
    li.querySelector('time').textContent = clock();
    li.querySelector('.f').textContent = f;
    li.querySelector('.a').textContent = a;
    li.querySelector('.s').textContent = s;
    log.appendChild(li);
    while (log.children.length > 3) log.removeChild(log.firstElementChild);
  }
  function later(fn, ms) {
    timers.push(setTimeout(fn, ms));
  }
  function clear() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  // une requête complète : environ 5,6 s
  function cycle() {
    clear();
    if (isCut || !visible || document.hidden) {
      running = false;
      return;
    }
    running = true;
    stage.classList.remove('is-closing', 'is-in');
    stage.classList.add('is-open');
    later(function () {
      stage.classList.add('is-in');
    }, 900);
    later(function () {
      stage.classList.remove('is-open');
      void stage.offsetWidth; // relance l'animation du claquement
      stage.classList.add('is-closing');
    }, 1850);
    later(function () {
      var r = reqs[k++ % reqs.length];
      line(r[0], r[1], 'sur site');
    }, 2350);
    later(cycle, 5600);
  }
  function setCut(v) {
    isCut = v;
    cut.textContent = v ? 'Rétablir l’accès' : 'Couper l’accès';
    stage.classList.toggle('is-cut', v);
    state.textContent = v ? 'accès coupé' : 'sur vos serveurs';
    // seule l'action de la personne est annoncée, jamais le cycle automatique du journal
    announce.textContent = v ? 'Accès coupé par le DSI.' : 'Accès rétabli.';
    if (v) {
      clear();
      running = false;
      stage.classList.remove('is-open', 'is-in');
      if (!reduce) {
        void stage.offsetWidth;
        stage.classList.add('is-closing');
      }

      line('ACCÈS COUPÉ', 'par le DSI', 'coupé', true);
    } else {
      line('ACCÈS RÉTABLI', 'par le DSI', 'sur site', false);
      if (!reduce) later(cycle, 1400);
    }
  }

  cut.hidden = false;
  cut.addEventListener('click', function () {
    setCut(!isCut);
  });
  if (reduce) return;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      function (e) {
        visible = e[0].isIntersecting;
        if (visible && !running && !isCut) later(cycle, 500);
      },
      { threshold: 0.25 },
    ).observe(stage);
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && visible && !running && !isCut) cycle();
  });
  later(cycle, 1200);
})();

/* 2. Apparitions au défilement : titres, images, schéma, bulles de conversation. */
(function () {
  var els = document.querySelectorAll('.c-rv, .c-rvi, [data-route], [data-chat]');
  if (!('IntersectionObserver' in window)) {
    els.forEach(function (e) {
      e.classList.add('in');
    });
    return;
  }
  var io = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );
  els.forEach(function (e) {
    io.observe(e);
  });
})();

/* 3. Le trajet d'une requête tourne en boucle : « Pause » fige ses paquets. */
(function () {
  var route = document.querySelector('[data-route]');
  if (!route || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var btn = route.querySelector('[data-route-pause]');
  btn.hidden = false;
  btn.addEventListener('click', function () {
    var arret = route.classList.toggle('is-paused');
    btn.textContent = arret ? 'Lecture' : 'Pause';
  });
})();

/* 4. La pub : à l'écran, elle part seule, sans le son, en boucle ; rien ne se charge avant.
   « Pause » la fige, et elle ne repart plus seule ; « Lire la pub », qui reste en place
   pendant la lecture muette (ou un clic sur la vidéo), la reprend au début, son ouvert, avec les commandes.
   Rien ne part seul si l'appareil demande moins de mouvement ou économise ses données. */
(function () {
  var box = document.querySelector('[data-film]');
  if (!box) return;
  var v = box.querySelector('video'),
    b = box.querySelector('[data-play]'),
    pause = null;
  var son = false,
    arret = false;
  var auto =
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
    'IntersectionObserver' in window &&
    !(navigator.connection && navigator.connection.saveData);
  v.removeAttribute('controls');
  b.hidden = false;
  // un bouton qui se masque rend d'abord le focus au contrôle qui le remplace
  function hide(btn, next) {
    var had = document.activeElement === btn;
    btn.hidden = true;
    if (had && next) next.focus({ preventScroll: true });
  }
  function muet(on) {
    box.classList.toggle('is-muet', on);
    if (on) {
      pause.hidden = false;
      return;
    }
    hide(pause, b);
  }
  function start() {
    if (v.dataset.muet) {
      v.currentTime = 0;
      delete v.dataset.muet;
    }
    son = true;
    box.classList.remove('is-muet');
    v.muted = false;
    v.loop = false;
    v.setAttribute('controls', '');
    hide(b, v);
    if (pause) hide(pause, v);
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }
  b.addEventListener('click', start);
  v.addEventListener('click', function () {
    if (!son) start();
  });
  if (!auto) return;
  var ctrl = document.createElement('div');
  ctrl.className = 'c-ctrl';
  pause = document.createElement('button');
  pause.type = 'button';
  pause.className = 'c-pause';
  pause.hidden = true;
  pause.textContent = 'Pause';
  pause.addEventListener('click', function () {
    arret = !v.paused;
    if (arret) v.pause();
    else {
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    }
    pause.textContent = arret ? 'Lecture' : 'Pause';
  });
  ctrl.appendChild(pause);
  v.parentNode.appendChild(ctrl);
  new IntersectionObserver(
    function (e) {
      var r = e[0].isIntersecting ? e[0].intersectionRatio : 0;
      if (son) {
        if (r < 0.2 && !v.paused) v.pause();
        return;
      }
      // la pub ne part jamais seule si la personne l'a mise en pause, ni quand le focus clavier est sur l'un de ses boutons
      if (r >= 0.6 && !arret && v.paused && !box.contains(document.activeElement)) {
        v.dataset.muet = '1';
        v.muted = true;
        v.loop = true;
        var p = v.play();
        if (p && p.catch)
          p.catch(function () {
            muet(false);
          });
        muet(true);
      } else if (r < 0.6 && box.classList.contains('is-muet')) {
        v.pause();
        muet(false);
      }
    },
    { threshold: [0, 0.2, 0.6, 1] },
  ).observe(v);
})();

/* 5. La pub en situation : muette, en boucle, seulement quand elle est à l'écran
   (rien ne se charge avant, aucun ralentissement). « Pause » la fige : elle ne repart plus seule. */
(function () {
  var fig = document.querySelector('[data-loop]');
  if (!fig || !('IntersectionObserver' in window)) return;
  var v = fig.querySelector('video'),
    arret = false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  v.removeAttribute('controls');
  var pause = document.createElement('button');
  pause.type = 'button';
  pause.className = 'c-pause c-pause--loop';
  pause.textContent = 'Pause';
  pause.addEventListener('click', function () {
    arret = !arret;
    if (arret) v.pause();
    else {
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    }
    pause.textContent = arret ? 'Lecture' : 'Pause';
  });
  v.parentNode.appendChild(pause);
  new IntersectionObserver(
    function (e) {
      if (e[0].isIntersecting && !arret) {
        var p = v.play();
        if (p && p.catch)
          p.catch(function () {
            v.setAttribute('controls', '');
            pause.hidden = true;
          });
      } else v.pause();
    },
    { threshold: 0.35 },
  ).observe(fig);
})();

/* 6. La planche du logo : trois versions, deux fonds, sur la même planche. */
(function () {
  var plate = document.querySelector('[data-plate]');
  if (!plate) return;
  function set(group, attr, val) {
    plate.setAttribute(attr, val);
    plate.querySelectorAll('[' + group + ']').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute(group) === val ? 'true' : 'false');
    });
  }
  plate.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-set-v')) set('data-set-v', 'data-v', b.getAttribute('data-set-v'));
    if (b.hasAttribute('data-set-bg')) set('data-set-bg', 'data-bg', b.getAttribute('data-set-bg'));
  });
})();

/* 7. La fiche sécurité : elle se déverrouille et se déplie dans la page, sans calque.
   Deux déclencheurs : le bouton au-dessus de la fiche, et « Déverrouiller la fiche » sur le bas de l'aperçu. */
(function () {
  var dos = document.querySelector('[data-dos]');
  if (!dos) return;
  var btn = dos.querySelector('[data-open]'),
    lbl = dos.querySelector('[data-open-l]'),
    doc = dos.querySelector('[data-doc]'),
    bas = dos.querySelector('[data-open-bas]');
  btn.hidden = false;
  bas.hidden = false;
  function toggle(open) {
    if (open) doc.style.setProperty('--doc-h', doc.scrollHeight + 40 + 'px');
    dos.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    bas.hidden = open;
    lbl.textContent = open ? 'Refermer la fiche' : 'Lire la fiche sécurité';
    if (!open) {
      var top = dos.getBoundingClientRect().top + window.scrollY - 80;
      if (window.scrollY > top) window.scrollTo({ top: top, behavior: 'smooth' });
    }
  }
  btn.addEventListener('click', function () {
    toggle(!dos.classList.contains('is-open'));
  });
  bas.addEventListener('click', function () {
    toggle(true);
    btn.focus({ preventScroll: true });
  });
  doc.addEventListener('click', function () {
    if (!dos.classList.contains('is-open')) toggle(true);
  });
  window.addEventListener('resize', function () {
    if (dos.classList.contains('is-open'))
      doc.style.setProperty('--doc-h', doc.scrollHeight + 40 + 'px');
  });
})();
