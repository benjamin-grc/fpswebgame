/* ---------- la collection : les skins, les caisses et les copeaux ---------- */
// Les caisses se gagnent en jouant, et seulement en jouant : elles ne s'achètent pas, et leurs chances sont affichées.
// Aucun de ces nombres ne diminue jamais (on note les caisses gagnées et les caisses ouvertes, pas celles qui restent) : deux appareils
// se remettent ainsi d'accord en gardant le plus grand de chaque nombre, ici comme sur le serveur (serveur/collection.js)
const neuve_ = () => ({
  p: 0, // points ramassés en jouant : une caisse du village tous les cent
  w: 0, // victoires : un largage chacune
  n: 1, // plus haut niveau atteint : une malle à chaque marche
  o: {v: 0, m: 0, l: 0}, // caisses ouvertes, par sorte
  s: {}, // skins trouvés : arme et motif (« 5coq »), ou couteau (« 17bow ») → combien de fois
  a: {}, // skins fabriqués avec des copeaux
  e: {} // ce que porte chaque arme : [motif ou '', heure du choix]
});
const CENT = 100,
  CAISSES = {
    v: {
      n: 'Caisse du village',
      d: 'Une tous les 100 points gagnés en jouant.',
      c: [64, 26, 8.5, 1.5],
      cop: 5,
      gagnees: g => 1 + floor(g.p / CENT) // la première est offerte
    },
    m: {n: 'Malle du marchand', d: 'Une à chaque niveau passé.', c: [35, 42, 18, 5], cop: 15, gagnees: g => g.n - 1},
    l: {n: 'Largage', d: 'Un pour chaque victoire, seul ou entre amis.', c: [0, 60, 30, 10], cop: 25, gagnees: g => g.w}
  },
  // copeaux rendus par un skin qu'on a déjà, et copeaux pour en fabriquer un, selon la rareté
  DOUBLE = [10, 30, 90, 300],
  PRIX_SKIN = [40, 120, 360, 1200],
  // points gagnés en jouant
  POINTS = {bot: 8, victoire: 40, podium: 15, fin: 5, ami: 6, finAmis: 15};
let coll = neuve_();
const cleC = () => 'ldr-col-' + carnet.code,
  possede = (i, id) => !!(coll.s[i + id] || coll.a[i + id]),
  restantes = k => max(0, CAISSES[k].gagnees(coll) - coll.o[k]),
  aOuvrir = () => Object.keys(CAISSES).reduce((n, k) => n + restantes(k), 0),
  porte_de = i => {
    const e = coll.e[i];
    return e && e[0] && skinsDe(+i).includes(skin_(e[0])) && possede(i, e[0]) ? e[0] : '';
  };
function copeaux() {
  let n = 0;
  for (const k in CAISSES) n += coll.o[k] * CAISSES[k].cop;
  for (const c in coll.s) {
    const m = skin_(c.slice(-3));
    if (m) n += (coll.s[c] - (coll.a[c] ? 0 : 1)) * DOUBLE[m.r];
  }
  for (const c in coll.a) {
    const m = skin_(c.slice(-3));
    if (m) n -= PRIX_SKIN[m.r];
  }
  return max(0, n);
}
// réunit deux collections : le plus grand de chaque nombre, et le choix le plus récent pour chaque arme
function reunir(a, b) {
  const g = neuve_(),
    nombre = v => (Number.isFinite(v) && v > 0 ? floor(v) : 0);
  for (const q of [a, b]) {
    if (!q || typeof q !== 'object') continue;
    for (const k of ['p', 'w', 'n']) g[k] = max(g[k], nombre(q[k]));
    for (const k in g.o) g.o[k] = max(g.o[k], nombre(q.o && q.o[k]));
    for (const l of ['s', 'a'])
      for (const c in q[l]) if (/^\d{1,2}[a-z]{3}$/.test(c) && nombre(q[l][c])) g[l][c] = max(g[l][c] || 0, nombre(q[l][c]));
    for (const i in q.e) if (Array.isArray(q.e[i]) && (!g.e[i] || q.e[i][1] > g.e[i][1])) g.e[i] = [String(q.e[i][0]), nombre(q.e[i][1])];
  }
  return g;
}
const memeColl = (a, b) => JSON.stringify(reunir(a)) === JSON.stringify(reunir(b));
let envoi_ = 0;
// garder ici, puis le dire au serveur quand on a fini de cliquer
function garderColl(tard = 1500) {
  memoire(cleC(), JSON.stringify(coll));
  majInventaire();
  if (!enLigne) return;
  clearTimeout(envoi_);
  envoi_ = setTimeout(() => allerAuCarnet({g: coll}).catch(() => {}), tard);
}
// le serveur a répondu : ce qu'il sait de plus vient ici, et ce qu'on sait de plus y repart
function recevoirColl(g) {
  const avant = coll;
  coll = reunir(coll, g);
  if (!memeColl(avant, coll)) {
    memoire(cleC(), JSON.stringify(coll));
    habillerTout();
    majInventaire();
  }
  if (!g || !memeColl(g, coll)) garderColl(3000);
}
function lireColl() {
  let g = null;
  try {
    g = JSON.parse(memoire(cleC()) || 'null');
  } catch (e) {}
  coll = reunir(g);
  habillerTout();
  majInventaire();
}
// les skins choisis passent sur les armes, et les amis l'apprennent
function habillerTout() {
  for (let i = 0; i < W.length; i++) vetir(i, porte_de(i));
  direHabits();
}
function porter(i, id) {
  coll.e[i] = [id, Math.round(Date.now() / 1000)];
  vetir(i, porte_de(i));
  direHabits();
  garderColl();
}
// à la fin d'une partie : p points, et une victoire peut-être ; rend de quoi le dire
function recolter(p, gagne) {
  const avant = aOuvrir();
  coll.p += Math.round(p);
  if (gagne) coll.w++;
  garderColl(300);
  const n = aOuvrir() - avant;
  return n > 0
    ? `${n > 1 ? n + ' caisses gagnées' : 'une caisse gagnée'} : elle${n > 1 ? 's vous attendent' : ' vous attend'} dans l’inventaire`
    : '';
}
function niveauVu(n) {
  if (n <= coll.n) return;
  coll.n = n;
  garderColl();
}
const nbOuvertes = () => coll.o.v + coll.o.m + coll.o.l;
// une caisse sur dix contient au moins un épique
const promise = () => nbOuvertes() % 10 === 9;
// une caisse sur huit contient un couteau
const CHANCE_COUTEAU = 1 / 8;
// ce que contient la caisse : d'abord la rareté, puis l'arme et le motif ; si on l'a déjà, on retire une fois
function tirerSkin(k) {
  const c = CAISSES[k].c,
    hasard = Math.random;
  let t = hasard() * 100,
    r = 0;
  while (r < 3 && (t -= c[r]) >= 0) r++;
  if (promise()) r = max(2, r);
  const un = () => {
    const i = hasard() < CHANCE_COUTEAU ? FIST : floor(hasard() * FIST),
      l = skinsDe(i).filter(m => m.r === r);
    return [i, l[floor(hasard() * l.length)].id];
  };
  let [i, id] = un();
  if (possede(i, id)) [i, id] = un();
  return {i, id, r};
}
// ouvre : le contenu est acquis tout de suite, l'animation ne fait que le montrer
function ouvrirCaisse(k) {
  if (!restantes(k)) return null;
  const q = tirerSkin(k),
    c = q.i + q.id,
    neuf = !possede(q.i, q.id);
  coll.o[k]++;
  coll.s[c] = (coll.s[c] || 0) + 1;
  garderColl();
  return {...q, k, neuf, cop: CAISSES[k].cop + (neuf ? 0 : DOUBLE[q.r])};
}
function fabriquer(i, id) {
  if (possede(i, id) || copeaux() < PRIX_SKIN[skin_(id).r]) return false;
  coll.a[i + id] = 1;
  porter(i, id);
  return true;
}
// entre amis : chaque arme et son motif, en nombres ; les motifs sont numérotés dans l'ordre de la liste, la même chez tous
function direHabits() {
  if (net.etat !== 'salle') return;
  const l = [];
  for (let i = 0; i < W.length; i++) if (porte_de(i)) l.push(i, skin_(porte_de(i)).num);
  envoyer(['k', ...l]);
}
