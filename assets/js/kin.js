/* Kin Euphorics · interactions de la page */

/* 0. Le rebond, commun à toutes les canettes : un clic, elle saute et lâche quelques bulles.
   host reçoit .is-hop (la scène de l'en-tête, ou la case de la canette dans « Le système ») ;
   spot dit d'où partent les bulles (en % de host), sur quelle largeur, et de combien elles montent (px).
   Si l'appareil demande moins de mouvement : un simple éclat, sans saut ni bulles (voir kin.css). */
var kinReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function kinHop(host, spot) {
  host.classList.remove('is-hop');
  void host.offsetWidth; // relance l'animation à chaque clic
  host.classList.add('is-hop');
  if (kinReduce || host.querySelectorAll('.k-fizz').length > 20) return;
  for (var i = 0; i < 7; i++) {
    var b = document.createElement('span');
    b.className = 'k-fizz';
    b.setAttribute('aria-hidden', 'true');
    b.style.setProperty('--s', (7 + Math.random() * 9).toFixed(1) + 'px');
    b.style.setProperty('--x', (spot.x + (Math.random() - 0.5) * spot.spread).toFixed(1) + '%');
    b.style.setProperty('--y', spot.y + '%');
    b.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 40) + 'px');
    b.style.setProperty('--dy', -Math.round(spot.rise * (0.6 + Math.random() * 0.5)) + 'px');
    b.style.setProperty('--d', Math.round(700 + Math.random() * 500) + 'ms');
    b.style.setProperty('--w', Math.round(60 + i * 45 + Math.random() * 60) + 'ms');
    b.addEventListener('animationend', function () {
      this.remove();
    });
    host.appendChild(b);
  }
}

/* 1. La canette de l'en-tête traverse la journée : matin, pause, focus, soir.
   Elle tourne seule tant que la scène est visible, s'arrête dès qu'on choisit un moment
   ou que le focus clavier entre dans la scène, se met en pause au survol, et reste immobile si l'appareil demande moins de mouvement.
   L'aura prend les deux couleurs de la canette (data-m, voir kin.css).
   La canette est un bouton : un clic, elle rebondit. */
(function () {
  var stage = document.querySelector('[data-stage]');
  if (!stage) return;
  var order = ['matin', 'pause', 'focus', 'soir'];
  var names = {
    matin: 'Actual Sunshine',
    pause: 'Kin Spritz',
    focus: 'Kin Bloom',
    soir: 'Lightwave',
  };
  var cans = {},
    words = {},
    picks = {};
  order.forEach(function (m) {
    cans[m] = stage.querySelector('[data-can="' + m + '"]');
    words[m] = stage.querySelector('[data-word="' + m + '"]');
    picks[m] = stage.querySelector('[data-pick="' + m + '"]');
  });
  var label = stage.querySelector('[data-canname]');
  var toggle = stage.querySelector('[data-toggle]');
  var hopBtn = stage.querySelector('[data-hop]');
  var cur = 'matin',
    timer = null,
    visible = true,
    hover = false,
    stopped = kinReduce;

  function show(m) {
    if (m === cur) return;
    var prev = cans[cur];
    prev.classList.remove('is-on');
    prev.classList.add('is-out');
    setTimeout(function () {
      prev.classList.remove('is-out');
    }, 460);
    words[cur].classList.remove('is-on');
    picks[cur].setAttribute('aria-pressed', 'false');
    cur = m;
    void cans[m].offsetWidth; // relance l'animation d'arrivée
    cans[m].classList.add('is-on');
    words[m].classList.add('is-on');
    picks[m].setAttribute('aria-pressed', 'true');
    stage.setAttribute('data-m', m);
    // le nom n'est annoncé que s'il change à la demande de la personne, jamais pendant la rotation
    label.setAttribute('aria-live', stopped ? 'polite' : 'off');
    label.textContent = names[m];
    if (hopBtn) hopBtn.setAttribute('aria-label', 'Faire rebondir la canette ' + names[m]);
  }
  function next() {
    show(order[(order.indexOf(cur) + 1) % order.length]);
  }
  function tick() {
    clearTimeout(timer);
    if (stopped) return;
    timer = setTimeout(function () {
      if (visible && !hover && !document.hidden) next();
      tick();
    }, 3200);
  }
  function setStopped(v) {
    stopped = v;
    // libellé fixe « Pause » : l'état est porté par aria-pressed seul
    if (toggle) toggle.setAttribute('aria-pressed', v ? 'true' : 'false');
    stage.classList.toggle('is-paused', v);
    tick();
  }
  order.forEach(function (m) {
    picks[m].addEventListener('click', function () {
      setStopped(true);
      show(m);
    });
  });
  if (toggle && !kinReduce) {
    toggle.hidden = false;
    toggle.addEventListener('click', function () {
      setStopped(!stopped);
    });
  }
  if (hopBtn) {
    hopBtn.addEventListener('click', function () {
      kinHop(stage, { x: 50, y: 13, spread: 18, rise: 140 });
      tick(); // pas de changement de moment en plein saut
    });
  }
  // au clavier, la rotation s'arrête dès que le focus entre dans la scène
  stage.addEventListener('focusin', function () {
    if (!stopped) setStopped(true);
  });
  stage.addEventListener('mouseenter', function () {
    hover = true;
  });
  stage.addEventListener('mouseleave', function () {
    hover = false;
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      function (e) {
        visible = e[0].isIntersecting;
      },
      { threshold: 0.2 },
    ).observe(stage);
  }
  // les trois autres canettes se chargent pendant que la première s'affiche
  order.forEach(function (m) {
    var i = cans[m].querySelector('img');
    if (i && !i.complete) i.loading = 'eager';
  });
  tick();
})();

/* 2. Apparitions au défilement : titres, puis images qui se dévoilent. */
(function () {
  var els = document.querySelectorAll('.k-rv, .k-rvi');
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
    { rootMargin: '0px 0px -6% 0px', threshold: 0.08 },
  );
  els.forEach(function (e) {
    io.observe(e);
  });
})();

/* 3. Carrousel Instagram : glisser au doigt, tirer à la souris, flèches sur l'image, points ;
   le compteur « 1/5 » et la légende suivent la slide.
   À sa première apparition, s'il n'a pas encore été touché, il glisse d'un cran pour montrer
   la slide suivante puis revient : on comprend tout de suite qu'il défile. */
(function () {
  var view = document.querySelector('[data-ig]');
  if (!view) return;
  var track = view.querySelector('.k-track');
  var slides = track.querySelectorAll('figure');
  var dotsBox = view.querySelector('[data-dots]');
  var prev = view.querySelector('[data-prev]'),
    nextB = view.querySelector('[data-next]');
  var pill = view.querySelector('[data-count]');
  var qs = document.querySelectorAll('[data-q]');
  var n = slides.length,
    idx = -1,
    dots = [],
    touched = false;
  for (var i = 0; i < n; i++) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Slide ' + (i + 1));
    (function (k) {
      b.addEventListener('click', function () {
        go(k);
      });
    })(i);
    dotsBox.appendChild(b);
    dots.push(b);
  }
  dotsBox.hidden = false;
  pill.hidden = false;
  // les cinq slides se chargent dès que le carrousel approche : aucun blanc au glissement
  if ('IntersectionObserver' in window) {
    var pre = new IntersectionObserver(
      function (e) {
        if (e[0].isIntersecting) {
          track.querySelectorAll('img').forEach(function (im) {
            im.loading = 'eager';
          });
          pre.disconnect();
        }
      },
      { rootMargin: '600px 0px' },
    );
    pre.observe(view);
  }
  function clamp(k) {
    return Math.max(0, Math.min(n - 1, k));
  }
  function go(k) {
    touched = true;
    track.scrollTo({ left: clamp(k) * track.clientWidth, behavior: kinReduce ? 'auto' : 'smooth' });
  }
  function update() {
    var k = clamp(Math.round(track.scrollLeft / track.clientWidth));
    if (k === idx) return;
    idx = k;
    dots.forEach(function (d, j) {
      d.setAttribute('aria-current', j === k ? 'true' : 'false');
    });
    qs.forEach(function (q) {
      q.hidden = +q.getAttribute('data-q') !== k;
    });
    pill.textContent = k + 1 + '/' + n;
    var had = document.activeElement;
    prev.hidden = k === 0;
    nextB.hidden = k === n - 1;
    // une flèche qui disparaît sous le clavier rend la main au carrousel
    if ((had === prev && prev.hidden) || (had === nextB && nextB.hidden))
      track.focus({ preventScroll: true });
  }
  prev.addEventListener('click', function () {
    go(idx - 1);
  });
  nextB.addEventListener('click', function () {
    go(idx + 1);
  });
  track.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(idx + 1);
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(idx - 1);
    }
  });
  var raf = null;
  track.addEventListener(
    'scroll',
    function () {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = null;
        update();
      });
    },
    { passive: true },
  );
  window.addEventListener('resize', update);

  // à la souris : on attrape l'image et on la tire, comme au doigt
  var drag = null,
    freeT = null;
  track.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    touched = true;
    clearTimeout(freeT);
    drag = { x: e.clientX, left: track.scrollLeft };
    track.classList.add('is-free', 'is-drag');
    track.setPointerCapture(e.pointerId);
  });
  track.addEventListener('pointermove', function (e) {
    if (drag) track.scrollLeft = drag.left - (e.clientX - drag.x);
  });
  function drop(e) {
    if (!drag) return;
    var dx = e.clientX - drag.x,
      w = track.clientWidth,
      k = Math.round(drag.left / w);
    if (dx < -w * 0.12) k += 1;
    else if (dx > w * 0.12) k -= 1;
    drag = null;
    track.classList.remove('is-drag');
    go(k);
    freeT = setTimeout(function () {
      track.classList.remove('is-free');
    }, 450);
  }
  track.addEventListener('pointerup', drop);
  track.addEventListener('pointercancel', drop);
  track.addEventListener('dragstart', function (e) {
    e.preventDefault();
  });
  ['touchstart', 'wheel'].forEach(function (t) {
    track.addEventListener(
      t,
      function () {
        touched = true;
      },
      { passive: true },
    );
  });

  // premier passage : un glissement d'un cran, puis retour
  if (!kinReduce && 'IntersectionObserver' in window) {
    var hint = new IntersectionObserver(
      function (e) {
        if (!e[0].isIntersecting) return;
        hint.disconnect();
        setTimeout(function () {
          if (touched || idx !== 0) return;
          track.classList.add('is-hint');
          nextB.classList.add('is-hint');
          setTimeout(function () {
            track.classList.remove('is-hint');
            nextB.classList.remove('is-hint');
          }, 1500);
        }, 900);
      },
      { threshold: 0.7 },
    );
    hint.observe(track);
  }
  update();
})();

/* 4. Les pages produit : onglets au clavier, panier de démonstration (sans paiement) */
(function () {
  var shop = document.querySelector('[data-shop]');
  if (!shop) return;
  var tabs = Array.prototype.slice.call(shop.querySelectorAll('[role="tab"]'));
  var title = shop.querySelector('[data-wintitle]');
  var cart = shop.querySelector('[data-cart]');
  var items = 0;
  function select(t, focus) {
    tabs.forEach(function (o) {
      var on = o === t,
        panel = document.getElementById(o.getAttribute('aria-controls'));
      o.setAttribute('aria-selected', on ? 'true' : 'false');
      o.tabIndex = on ? 0 : -1;
      panel.hidden = !on;
      if (on) {
        title.textContent = 'Kin Euphorics France · ' + panel.getAttribute('data-title');
        panel.querySelectorAll('img').forEach(function (im) {
          im.loading = 'eager';
        });
      }
    });
    if (focus) t.focus();
  }
  // sans JavaScript, les quatre pages se lisent l'une sous l'autre ; le script n'en montre qu'une
  select(tabs[0]);
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () {
      select(t);
    });
    t.addEventListener('keydown', function (e) {
      var k = null;
      if (e.key === 'ArrowRight') k = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft') k = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') k = 0;
      if (e.key === 'End') k = tabs.length - 1;
      if (k !== null) {
        e.preventDefault();
        select(tabs[k], true);
      }
    });
  });
  // les quatre photos se chargent quand la boutique approche
  if ('IntersectionObserver' in window) {
    var pre = new IntersectionObserver(
      function (e) {
        if (e[0].isIntersecting) {
          shop.querySelectorAll('.k-pp img').forEach(function (im) {
            im.loading = 'eager';
          });
          pre.disconnect();
        }
      },
      { rootMargin: '500px 0px' },
    );
    pre.observe(shop);
  }
  shop.querySelectorAll('[data-add]').forEach(function (b) {
    var base = b.textContent;
    b.addEventListener('click', function () {
      items += 1;
      cart.textContent = items;
      b.textContent = 'Ajouté au panier';
      b.classList.add('is-done');
      clearTimeout(b._t);
      b._t = setTimeout(function () {
        b.textContent = base;
        b.classList.remove('is-done');
      }, 1600);
    });
  });
})();

/* 5. « Le système » : chaque canette est un bouton ; un clic, elle rebondit. */
(function () {
  document.querySelectorAll('.k-line [data-hop]').forEach(function (b) {
    b.addEventListener('click', function () {
      kinHop(b.parentNode, { x: 50, y: -2, spread: 50, rise: 80 });
    });
  });
})();
