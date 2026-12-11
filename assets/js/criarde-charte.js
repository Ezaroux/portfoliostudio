/* Charte Criarde — deux interactions : copier un code couleur, et la règle fond × taille → version du logo */
(function () {
  var root = document.querySelector('.cr');
  if (!root) return;

  /* Copier les codes couleur : le résultat est annoncé dans une région dédiée */
  var annonce = root.querySelector('[data-cr-annonce]');
  root.querySelectorAll('[data-cr-copy]').forEach(function (btn) {
    var lbl = btn.querySelector('.cr-copy-lbl');
    var minuteur;
    function say(t) {
      lbl.textContent = t;
      if (annonce) annonce.textContent = btn.getAttribute('data-cr-copy') + ' ' + t.toLowerCase();
      clearTimeout(minuteur);
      minuteur = setTimeout(function () { lbl.textContent = 'Copier'; }, 1600);
    }
    function select() {
      var code = btn.parentNode.querySelector('code');
      if (!code) return;
      var r = document.createRange();
      r.selectNodeContents(code);
      var s = window.getSelection();
      s.removeAllRanges();
      s.addRange(r);
    }
    btn.addEventListener('click', function () {
      var v = btn.getAttribute('data-cr-copy');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(v).then(function () { say('Copié'); }, function () { select(); say('Sélectionné'); });
      } else { select(); say('Sélectionné'); }
    });
  });

  /* La règle : quel logo sur quel fond */
  var stage = root.querySelector('.cr-rule-stage');
  var out = root.querySelector('.cr-rule-out');
  if (!stage || !out) return;
  var NB = ' ';
  var V = {
    'principale':   { fill: '#FFFFFF', sh: '#101010', name: 'Version principale', desc: 'blanc, ombre Black Static.' },
    'fond-blanc':   { fill: '#FF0D8B', sh: '#1900FA', name: 'Version fond blanc', desc: 'Pink Echo, ombre Blue Noise.' },
    'blanc-a-plat': { fill: '#FFFFFF', sh: null,      name: 'Blanc à plat', desc: 'blanc, sans ombre.' },
    'noir-a-plat':  { fill: '#101010', sh: null,      name: 'Noir à plat', desc: 'Black Static, sans ombre.' }
  };
  var BG = {
    blue:   { c: '#1900FA', n: 'Blue Noise' },
    pink:   { c: '#FF0D8B', n: 'Pink Echo' },
    orange: { c: '#FF4A00', n: 'Orange Siren' },
    red:    { c: '#E8120F', n: 'Red Alarm' },
    black:  { c: '#101010', n: 'Black Static' },
    white:  { c: '#FFFFFF', n: 'blanc pur' }
  };
  var state = { bg: 'blue', size: 'grande' };

  function pick() {
    if (state.size === 'petite') return state.bg === 'white' ? 'noir-a-plat' : 'blanc-a-plat';
    if (state.bg === 'white') return 'fond-blanc';
    if (state.bg === 'black') return 'blanc-a-plat';
    return 'principale';
  }
  function why(k) {
    var on = 'Sur ' + BG[state.bg].n;
    if (state.size === 'petite') return 'Sous le seuil, l' + '’' + 'ombre se lit comme un défaut d' + '’' + 'impression' + NB + ': version à plat.';
    if (k === 'fond-blanc') return on + ', le blanc disparaît' + NB + ': c' + '’' + 'est la seule place du lettrage en couleur.';
    if (k === 'blanc-a-plat') return on + ', une ombre noire ne se verrait plus' + NB + ': on la retire.';
    return on + ', le logo garde sa version de référence.';
  }
  function render() {
    var k = pick(), v = V[k];
    stage.style.backgroundColor = BG[state.bg].c;
    stage.classList.toggle('cr-rule-stage--small', state.size === 'petite');
    stage.classList.toggle('cr-rule-stage--onwhite', state.bg === 'white');
    stage.querySelectorAll('.cr-u-fill').forEach(function (u) { u.setAttribute('fill', v.fill); });
    stage.querySelectorAll('.cr-u-sh').forEach(function (u) {
      if (v.sh) { u.setAttribute('fill', v.sh); u.removeAttribute('display'); }
      else { u.setAttribute('display', 'none'); }
    });
    var svg = stage.querySelector('svg');
    if (svg) svg.setAttribute('aria-label', 'Logo Criarde, ' + v.name.toLowerCase() + ', sur ' + BG[state.bg].n);
    out.innerHTML = '<strong>' + v.name + '</strong>' + NB + ': ' + v.desc + ' ' + why(k);
    root.querySelectorAll('[data-cr-bg]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-cr-bg') === state.bg)); });
    root.querySelectorAll('[data-cr-size]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-cr-size') === state.size)); });
  }
  root.querySelectorAll('[data-cr-bg]').forEach(function (b) {
    b.addEventListener('click', function () { state.bg = b.getAttribute('data-cr-bg'); render(); });
  });
  root.querySelectorAll('[data-cr-size]').forEach(function (b) {
    b.addEventListener('click', function () { state.size = b.getAttribute('data-cr-size'); render(); });
  });
  render();
})();
