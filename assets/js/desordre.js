/* Bouchon du flacon ouvert : position tirée au hasard à chaque visite. */

(function () {
  var zone = document.querySelector('.d-flacon-zone');
  if (!zone) return;
  var places = [
    { x: '103%', b: '4%', r: '-8deg' },
    { x: '108%', b: '3%', r: '5deg' },
    { x: '104%', b: '5%', r: '-2deg' },
    { x: '110%', b: '4%', r: '11deg' }
  ];
  var p = places[Math.floor(Math.random() * places.length)];
  zone.style.setProperty('--cap-x', p.x);
  zone.style.setProperty('--cap-bottom', p.b);
  zone.style.setProperty('--cap-rotation', p.r);
})();

/* Les films tournent en boucle quand ils sont à l'écran ; à l'arrêt si le visiteur a demandé moins de mouvement
   ou moins de données (rien n'est téléchargé avant son clic sur Lecture).
   Le bouton Pause de chaque film l'arrête ; un film arrêté par le visiteur n'est pas relancé au défilement. */
(function () {
  var films = document.querySelectorAll('.d-film video');
  if (!films.length) return;
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function jouer(v) {
    if (v.dataset.arret) return;
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }
  films.forEach(function (v) {
    var btn = v.closest('.d-film').querySelector('.btn-pause');
    if (!btn) return;
    var etat = btn.querySelector('.btn-pause-etat');
    // le libellé suit l'état réel du film : « Pause » quand il tourne, « Lecture » quand il est arrêté
    function libelle() { etat.textContent = v.paused ? 'Lecture' : 'Pause'; }
    v.addEventListener('play', libelle);
    v.addEventListener('pause', libelle);
    btn.addEventListener('click', function () {
      if (v.paused) { delete v.dataset.arret; jouer(v); } else { v.dataset.arret = '1'; v.pause(); }
    });
    libelle();
  });
  var econome = navigator.connection && navigator.connection.saveData;
  // commandes natives (présentes dans le HTML) gardées si le film ne doit pas démarrer seul
  if (econome) return;
  if (calme) { films.forEach(function (v) { v.preload = 'metadata'; }); return; }
  films.forEach(function (v) { v.controls = false; });
  if (!('IntersectionObserver' in window)) { films.forEach(jouer); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) jouer(e.target); else e.target.pause(); });
  }, { rootMargin: '200px 0px', threshold: 0.01 });
  films.forEach(function (v) { io.observe(v); });
})();

/* Le shooting : un clic ouvre l'image en grand ; flèches pour passer, Échap pour fermer. */
(function () {
  var vues = Array.prototype.slice.call(document.querySelectorAll('.d-pv'));
  var lb = document.querySelector('.d-lb');
  if (!vues.length || !lb || typeof lb.showModal !== 'function') return;
  // l'image est créée ici : un img sans src dans le HTML n'est pas valide
  var img = document.createElement('img');
  img.className = 'd-lb-img';
  img.alt = '';
  lb.prepend(img);
  var num = lb.querySelector('.d-lb-n');
  var courant = 0, origine = null;
  function montrer(i) {
    courant = (i + vues.length) % vues.length;
    var v = vues[courant], vignette = v.querySelector('img');
    img.src = v.getAttribute('data-full');
    img.width = +v.getAttribute('data-w');
    img.height = +v.getAttribute('data-h');
    img.alt = vignette ? vignette.alt : '';
    num.textContent = (courant + 1) + ' / ' + vues.length;
  }
  vues.forEach(function (v, i) {
    v.addEventListener('click', function () { origine = v; montrer(i); lb.showModal(); });
  });
  lb.querySelector('.d-lb-prev').addEventListener('click', function () { montrer(courant - 1); });
  lb.querySelector('.d-lb-next').addEventListener('click', function () { montrer(courant + 1); });
  lb.querySelector('.d-lb-close').addEventListener('click', function () { lb.close(); });
  lb.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); montrer(courant - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); montrer(courant + 1); }
  });
  img.addEventListener('click', function () { montrer(courant + 1); });
  lb.addEventListener('close', function () { img.removeAttribute('src'); if (origine) origine.focus(); });
})();
