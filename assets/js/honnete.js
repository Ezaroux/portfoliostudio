/* Honnête : 1. ouverture du logo au chargement ; 2. bouton « Retourner la barre » ;
   3. onglets des pages produit (flèches, Début, Fin) ; 4. rangées d’images qui défilent sur téléphone. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. le logo */
  var logo = document.querySelector('.h-logo');
  if (logo) {
    if (reduce) logo.classList.add('is-on');
    else {
      var go = function () { setTimeout(function () { logo.classList.add('is-on'); }, 380); };
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
    }
  }

  /* 2. le séparateur de caisse */
  var barre = document.getElementById('barre');
  var btn = document.querySelector('.h-btn[aria-controls="barre"]');
  if (barre && btn) {
    var faces = barre.querySelectorAll('.h-face--a, .h-face--b');
    var cote = document.querySelector('.h-cote');
    var coupe = document.querySelector('.h-coupe');
    var noms = ['face côté client', 'face côté caisse'];
    btn.addEventListener('click', function () {
      var i = barre.getAttribute('data-face') === '1' ? 0 : 1;
      barre.setAttribute('data-face', String(i));
      if (coupe) coupe.setAttribute('data-face', String(i));
      faces.forEach(function (f, k) { f.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
      if (cote) cote.textContent = noms[i];
    });
  }

  /* 3. les pages produit, une par heure */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.h-heures [role="tab"]'));
  function select(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab, panel = document.getElementById(t.getAttribute('aria-controls'));
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      if (panel) { panel.classList.toggle('is-on', on); panel.setAttribute('aria-hidden', on ? 'false' : 'true'); }
    });
    if (focus) tab.focus();
  }
  /* les panneaux masqués ne le sont que par le script : sans lui, les trois pages restent lisibles */
  if (tabs.length) select(tabs[0], false);
  tabs.forEach(function (t, k) {
    t.addEventListener('click', function () { select(t, false); });
    t.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight') n = tabs[(k + 1) % tabs.length];
      else if (e.key === 'ArrowLeft') n = tabs[(k - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') n = tabs[0];
      else if (e.key === 'End') n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); select(n, true); }
    });
  });
})();

/* 4. les rangées d'images ne sont un arrêt clavier, et l'indice « faire défiler » n'apparaît,
   que lorsqu'elles débordent (téléphone) ; sinon tout est visible : ni tabindex, ni région, ni libellé, ni indice. */
(function () {
  var rows = Array.prototype.slice.call(document.querySelectorAll('.h-row'));
  if (!rows.length) return;
  rows.forEach(function (r) { r.dataset.label = r.getAttribute('aria-label') || ''; });
  function sync() {
    rows.forEach(function (r) {
      var defile = r.scrollWidth > r.clientWidth + 1;
      var indice = r.nextElementSibling;
      if (indice && indice.classList.contains('h-hint')) indice.hidden = !defile;
      if (defile) {
        r.tabIndex = 0; r.setAttribute('role', 'region'); r.setAttribute('aria-label', r.dataset.label);
      } else {
        r.removeAttribute('tabindex'); r.removeAttribute('role'); r.removeAttribute('aria-label');
      }
    });
  }
  sync(); window.addEventListener('resize', sync);
})();
