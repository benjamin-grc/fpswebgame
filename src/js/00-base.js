// three.js vient d'internet : sans connexion, autant le dire plutôt que de rester sur « Chargement… »
if (!window.THREE) {
  document.getElementById('play').textContent = 'Pas de connexion : recharge la page';
  throw new Error('three.js absent');
}
const $ = id => document.getElementById(id),
  T = THREE,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const {sin, cos, abs, min, max, PI, floor, sqrt, exp, atan2, tan} = Math;
// le hasard du jeu ; entre amis, on le remplace un instant par une suite connue, pour semer le même butin chez tous
let alea = Math.random;
const random = () => alea();
// Math.hypot est dix fois plus lent, et on s'en sert des milliers de fois par image
const hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t,
  ss = t => t * t * (3 - 2 * t),
  rnd = (a = 1, b) => (b === undefined ? random() * a : a + random() * (b - a)),
  sr = () => random() * 2 - 1,
  centi = v => Math.round(v * 100) / 100,
  damp = (a, b, k, dt) => lerp(a, b, 1 - exp(-k * dt)),
  deg = PI / 180;
// l'interface est mise à jour à chaque image : n'écrire dans la page que ce qui change vraiment, car chaque écriture,
// même identique, oblige le navigateur à refaire sa mise en page
const inscrire = (e, t) => {
    if (e.textContent !== t) e.textContent = t;
  },
  montre = (e, oui) => {
    if (e.hidden === oui) e.hidden = !oui;
  },
  habit_ = (e, c) => {
    if (e.className !== c) e.className = c;
  },
  styler = (e, k, v) => {
    const vu = e.vu_ || (e.vu_ = {});
    if (vu[k] !== v) e.style[k] = vu[k] = v;
  };
let seed = 7;
const R = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  },
  // chaque carte repart de sa propre graine : en modifier une ne déplace rien dans les autres
  graine = n => {
    seed = n;
  };
// couleur écrite « #rrggbb » → couleur linéaire ; lire le texte coûte cher, on garde le résultat
const COUL = new Map();
const C = h => {
  if (!COUL.has(h)) COUL.set(h, new T.Color(h).convertSRGBToLinear());
  return COUL.get(h).clone();
};
// géométrie à partir de listes de nombres : positions, normales, couleurs
function geom(P, N, K) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  if (N) g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  if (K) g.setAttribute('color', new T.Float32BufferAttribute(K, 3));
  return g;
}
