/* Criarde, maquette de page produit : changement de teinte, galerie, coulée du bandeau, favoris */
(function () {
  var root = document.querySelector('.crs');
  if (!root) return;

  var NB = ' ';
  var T = {
    'blue-noise':   { name: ['Blue', 'Noise'],   shade: '#1900FA', accent: '#FF0D8B',
                      rem: 'T’es sûre' + NB + '?', rep: 'Tu vois une autre option' + NB + '?' },
    'pink-echo':    { name: ['Pink', 'Echo'],    shade: '#FF0D8B', accent: '#1900FA',
                      rem: 'C’est un peu trop.', rep: 'Un peu' + NB + '? Dommage.' },
    'orange-siren': { name: ['Orange', 'Siren'], shade: '#FF4A00', accent: '#1900FA',
                      rem: 'Tu vas où comme ça' + NB + '?', rep: 'Loin.' },
    'red-alarm':    { name: ['Red', 'Alarm'],    shade: '#E8120F', accent: '#E8120F',
                      rem: 'Ça fait un peu vulgaire, non' + NB + '?', rep: 'Merci.' },
    'black-static': { name: ['Black', 'Static'], shade: '#101010', accent: '#FF4A00',
                      rem: 'T’es en deuil' + NB + '?', rep: 'Oui. Ça me va bien.' }
  };
  var VIEWS = [['ferme', 'tube fermé'], ['ouvert', 'tube ouvert, applicateur debout'], ['dessus', 'bouchon vu de dessus, symbole Criarde']];
  var IMG = root.getAttribute('data-img');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var $ = function (s) { return root.querySelector(s); };
  var base = $('.crs-ink--base'), pour = $('.crs-ink--pour');
  var stageImgs = root.querySelectorAll('.crs-stage img');
  var sticker = $('.crs-sticker'), stickerP = $('.crs-sticker p');
  var thumbs = root.querySelectorAll('.crs-thumb');
  var chips = document.querySelectorAll('.crs-chip, .c-teinte');
  var fav = $('.crs-fav');
  var live = $('.crs-live');
  var state = { t: root.getAttribute('data-teinte') || 'blue-noise', v: 0, front: 0 };

  function src(key, v, thumb) {
    var file = 'criarde-' + key + '-' + VIEWS[v][0] + (thumb ? '-vignette' : '') + '.webp';
    return IMG + file;
  }
  function alt(key, v) { return 'Encre à lèvres Criarde ' + T[key].name.join(' ') + ', ' + VIEWS[v][1] + '.'; }

  function showImage() {
    var next = stageImgs[1 - state.front], cur = stageImgs[state.front];
    var s = src(state.t, state.v);
    if (cur.getAttribute('src') === s) return;
    next.onload = function () { next.onload = null; next.classList.remove('is-out'); cur.classList.add('is-out'); state.front = 1 - state.front; };
    next.alt = alt(state.t, state.v);
    next.src = s;
    if (next.complete && next.naturalWidth && next.onload) next.onload();
  }

  function applyText(key) {
    var t = T[key];
    root.style.setProperty('--crs-shade', t.shade);
    root.style.setProperty('--crs-accent', t.accent);
    $('.crs-name').innerHTML = '<span>' + t.name[0] + '</span><span>' + t.name[1] + '</span>';
    $('.crs-rem').textContent = '«' + NB + t.rem + NB + '»';
    $('.crs-pick-l b').textContent = t.name.join(' ');
    $('.crs-crumb b').textContent = t.name.join(' ');
    $('.crs-url b').textContent = key;
    stickerP.textContent = t.rep;
    if (!reduce) { sticker.classList.remove('is-slap'); void sticker.offsetWidth; sticker.classList.add('is-slap'); }
    thumbs.forEach(function (b, i) {
      b.querySelector('img').src = src(key, i, true);
      b.setAttribute('aria-label', 'Voir le ' + VIEWS[i][1]);
    });
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-t') === key)); });
    if (live) live.textContent = 'Teinte ' + t.name.join(' ') + '. Remarque' + NB + ': ' + t.rem + ' Réplique' + NB + ': ' + t.rep.replace('\n', ' ');
  }

  function select(key) {
    if (key === state.t || !T[key]) return;
    state.t = key;
    applyText(key);
    showImage();
  }

  chips.forEach(function (c) { c.addEventListener('click', function () { select(c.getAttribute('data-t')); }); });
  thumbs.forEach(function (b, i) {
    b.addEventListener('click', function () {
      state.v = i;
      thumbs.forEach(function (x, j) { x.setAttribute('aria-pressed', String(j === i)); });
      showImage();
    });
  });

  /* favoris : le cœur prend la couleur de l'encre affichée */
  fav.addEventListener('click', function () {
    var on = fav.getAttribute('aria-pressed') !== 'true';
    fav.setAttribute('aria-pressed', String(on));
    fav.setAttribute('aria-label', on ? 'Retirer des favoris' : 'Ajouter aux favoris');
    root.classList.toggle('is-fav', on);
    if (on && !reduce) { fav.classList.remove('is-pop'); void fav.offsetWidth; fav.classList.add('is-pop'); }
  });

  /* état initial, puis une seule coulée quand la maquette entre à l'écran */
  applyText(state.t);
  stageImgs[0].src = src(state.t, 0); stageImgs[0].alt = alt(state.t, 0);
  if (!reduce && 'IntersectionObserver' in window) {
    base.style.visibility = 'hidden';
    root.classList.add('is-waiting');
    var io = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      io.disconnect();
      pour.classList.add('is-pouring');
      setTimeout(function () { base.style.visibility = ''; }, 1000);
      setTimeout(function () { root.classList.remove('is-waiting'); }, 320);
    }, { threshold: 0.25 });
    io.observe(root);
  }

  /* sous 820 px, les boutons de la maquette réduite sortent du parcours clavier */
  var small = window.matchMedia('(max-width: 820px)');
  function inertMockup() {
    root.querySelectorAll('.crs-win button').forEach(function (b) {
      if (small.matches) b.setAttribute('tabindex', '-1'); else b.removeAttribute('tabindex');
    });
  }
  if (small.addEventListener) small.addEventListener('change', inertMockup);
  inertMockup();

  /* mise à l'échelle de la fenêtre dessinée à 1280 px */
  var fit = $('.crs-fit'), win = $('.crs-win');
  function resize() {
    var k = Math.min(1, fit.clientWidth / 1280);
    win.style.transform = 'scale(' + k + ')';
    fit.style.height = Math.ceil(win.offsetHeight * k) + 'px';
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(fit);
  window.addEventListener('resize', resize);
  resize();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
})();
