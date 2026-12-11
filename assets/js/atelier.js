/* Atelier · 1. la salle traversée prête sa couleur au Z du logo
              2. la visionneuse (série, position et description de l'œuvre ; clavier,
                 glisser du doigt, image voisine préchargée) */
(function () {
  var body = document.body;
  var top = document.querySelector('.top');
  function measure() { if (top) document.documentElement.style.setProperty('--th', top.offsetHeight + 'px'); }
  measure(); window.addEventListener('resize', measure);

  /* ---------- 1. salle en cours ---------- */
  var series = Array.prototype.slice.call(document.querySelectorAll('.ch'));
  var current = null;
  function setSerie(s) {
    if (s === current) return;
    current = s;
    if (s) body.style.setProperty('--accent', s.getAttribute('data-salle-accent'));
    else body.style.removeProperty('--accent');   // hors des salles : l'accent de atelier.css
  }
  if ('IntersectionObserver' in window && series.length) {
    var seen = new Map();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { seen.set(e.target, e.isIntersecting); });
      var on = series.filter(function (s) { return seen.get(s); });
      setSerie(on.length ? on[on.length - 1] : null);
    }, { rootMargin: '-40% 0px -55% 0px' });
    series.forEach(function (s) { io.observe(s); });
  }

  /* ---------- 2. visionneuse ---------- */
  var dlg = document.querySelector('.lb');
  if (!dlg || typeof dlg.showModal !== 'function') return;   // sans <dialog>, le lien ouvre l'image seule
  // l'image est créée ici : un img sans src dans le HTML n'est pas valide
  var img = document.createElement('img');
  img.className = 'lb-img'; img.alt = '';
  dlg.querySelector('.lb-fig').prepend(img);
  var cap = {
    serie: dlg.querySelector('.lb-serie'), count: dlg.querySelector('.lb-count'), desc: dlg.querySelector('.lb-desc')
  };
  function visible() {                                // deux mises en page (bureau, téléphone) : on suit celle qui est affichée
    return Array.prototype.slice.call(document.querySelectorAll('.a-open')).filter(function (a) { return a.offsetParent !== null; });
  }
  var items = [];
  function build() {
    items = visible().map(function (a) {
      var sec = a.closest('.ch'), fig = a.closest('.w'), im = a.querySelector('img');
      var mine = Array.prototype.filter.call(sec.querySelectorAll('.a-open'), function (x) { return x.offsetParent !== null; });
      return {
        a: a, src: a.getAttribute('data-full'), alt: im.getAttribute('alt'),
        serie: sec.querySelector('.sh-t').lastChild.textContent.trim(), lang: sec.querySelector('.sh-t').lang, c: sec.getAttribute('data-salle-accent'),
        g: fig && fig.style.getPropertyValue('--g'), n: mine.length, pos: mine.indexOf(a) + 1
      };
    });
  }
  var idx = 0, opener = null;
  function preload(i) { var it = items[(i + items.length) % items.length]; var p = new Image(); p.src = it.src; }
  function show(i) {
    idx = (i + items.length) % items.length;
    var it = items[idx];
    img.classList.remove('is-in'); void img.offsetWidth;
    img.src = it.src; img.alt = it.alt;
    dlg.style.setProperty('--c', it.c); dlg.style.setProperty('--g', it.g || it.c);
    if (cap.serie) {
      cap.serie.textContent = it.serie;
      if (it.lang) cap.serie.lang = it.lang; else cap.serie.removeAttribute('lang');   // noms de salles en anglais
    }
    cap.count.textContent = String(it.pos).padStart(2, '0') + ' / ' + String(it.n).padStart(2, '0');
    if (cap.desc) cap.desc.textContent = it.alt;   // la description de l'œuvre, lue aussi avec la légende (aria-live)
    img.classList.add('is-in');
    preload(idx + 1); preload(idx - 1);
  }
  document.querySelectorAll('.a-open').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;   // ouvrir dans un onglet reste possible
      e.preventDefault(); build(); opener = a;
      show(items.findIndex(function (it) { return it.a === a; })); dlg.showModal();
    });
  });
  dlg.querySelector('.lb-prev').addEventListener('click', function () { show(idx - 1); });
  dlg.querySelector('.lb-next').addEventListener('click', function () { show(idx + 1); });
  dlg.querySelector('.lb-close').addEventListener('click', function () { dlg.close(); });
  var swiped = false;
  dlg.addEventListener('click', function (e) {             // clic dans le vide : on ferme (sauf juste après un glissé)
    if (swiped) { swiped = false; return; }
    if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener('close', function () { if (opener) opener.focus({ preventScroll: true }); });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
  });
  var x0 = null;   // glisser du doigt
  dlg.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') x0 = e.clientX; });
  dlg.addEventListener('pointerup', function (e) {
    if (x0 === null) return;
    var dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) { swiped = true; show(idx + (dx < 0 ? 1 : -1)); setTimeout(function () { swiped = false; }, 400); }
  });
})();
