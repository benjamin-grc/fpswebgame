/* ---------- butin partagé entre amis ---------- */
// Le village est semé de la même façon chez tout le monde, à partir d'un nombre tiré par le serveur : on ne se dit ensuite que ce qui change.
// Ramasser, c'est demander : le serveur sert le premier et prévient les autres. Poser passe aussi par lui, qui numérote l'objet.
const NEUFS = 10000, // numéros des objets posés par les joueurs ; en dessous, ceux que le village avait au départ
  SORTES_SOL = 'wxampgfljye', // toutes les sortes d'objets au sol (72-butin.js), dans un ordre fixe
  IDS = Object.keys(PIECES),
  KIT = 2; // l'arme qu'on a en revenant : le pistolet
let semis = -1; // pendant qu'on sème : nombre d'objets déjà posés
// un objet, en liste de nombres : sorte, arme ou accessoire, balles, rareté, x, y, z, déjà servi, accessoires montés
const enListe = it => [
  SORTES_SOL.indexOf(it.k),
  it.k === 'x' ? IDS.indexOf(it.id) : (it.i ?? 0),
  it.k === 'a' ? balles(it) : it.k === 'j' ? it.q : (it.m ?? 0),
  it.rar ?? 0,
  ...auCm(it),
  it.old ? 1 : 0,
  ...Object.values(it.att || {}).map(id => IDS.indexOf(id))
];
function poserRecu(n, [s, v, m, rar, x, y, z, old, ...att]) {
  const k = SORTES_SOL[s],
    o = {n, y};
  if (k === 'x') return IDS[v] && addX(IDS[v], x, z, o);
  if (k === 'w') {
    if (!gM[v] || !RAR[rar]) return;
    o.att = {};
    for (const id of att.map(a => IDS[a])) if (id && va(v, id)) o.att[PIECES[id].s] = id;
    return addW(v, x, z, rar, {...o, m, old});
  }
  if (k === 'y') return MEDAILLES[v] && addI(k, x, z, {...o, i: v, rar: 2});
  if (k && (k !== 'a' || AMMO[v])) return addI(k, x, z, {...o, i: v, q: m});
}
function semer() {
  look_ = null;
  lootT = tm;
  semis = 0;
  alea = tirage(net.graine);
  try {
    scatter();
  } finally {
    alea = Math.random;
    semis = -1;
  }
  // de quoi remettre un objet à sa place, quand le village se regarnit
  net.semes = new Map();
  for (const it of items) {
    const o = {...it, att: {...it.att}};
    delete o.g;
    delete o.sp;
    net.semes.set(it.n, o);
  }
  accorder();
}
// ne laisse au sol que ce que le serveur y connaît : en arrivant en cours de partie, ou après une coupure
function accorder() {
  for (const it of [...items]) if (it.n < NEUFS ? net.pris.has(it.n) : !net.poses.has(it.n)) drip(it);
  const la = new Set(items.map(it => it.n));
  for (const [n, l] of net.poses) if (!la.has(n)) poserRecu(n, l);
}
// vrai s'il faut d'abord demander l'objet ; f : ce qu'on en fera une fois servi. En solo, il est tout de suite à nous
function demander(it, f) {
  if (!jeu.multi || prep || it.mien) return false;
  if (!(tm - it.dem < 1)) {
    it.dem = tm;
    it.suite = f;
    envoyer(['q', it.n]);
  }
  return true;
}
// pendant une coupure, on garde ce qu'on a posé pour le dire au retour
function direPose(it) {
  const m = ['o', ...enListe(it)];
  net.etat === 'coupe' ? net.aDire.push(m) : envoyer(m);
}
function servir(it) {
  // en train de changer d'arme : l'objet attend que la main soit libre
  if (it.k === 'w' && me.sw > 0 && !me.dead) return apres(0.1, () => servir(it));
  it.mien = 1;
  if (it.suite && !me.dead) it.suite();
  // plus de place, ou tombé entre-temps : on le rend
  if (items.includes(it)) {
    drip(it);
    direPose(it);
  }
  if (sacO) dessiner();
}
Object.assign(RECU, {
  // quelqu'un a pris cet objet
  q(n, id) {
    n < NEUFS ? net.pris.add(n) : net.poses.delete(n);
    const it = dansLeJeu() && items.find(e => e.n === n);
    if (!it) return;
    if (look_ === it) look_ = null;
    if (id === net.id) servir(it);
    else drip(it);
  },
  // quelqu'un en a posé un
  o(n, id, ...l) {
    net.poses.set(n, l);
    const it = dansLeJeu() && poserRecu(n, l);
    // ce que je viens de poser ne revient pas tout seul dans mes poches
    if (it && id === net.id && !me.dead) it.pose = tm;
  },
  // ma vie et mon armure, après un soin ou une plaque
  s(vie, ar) {
    if (!dansLeJeu() || me.dead) return;
    me.hp = vie;
    me.ar = ar;
  }
});
// de quoi se défendre le temps de trouver mieux
function kitDeBase() {
  me.am = W.map(w => ({m: w.melee ? 1 : 0, r: 0}));
  me.am[KIT] = {m: BASEW[KIT].mag, r: BASEW[KIT].mag * 2};
  me.inv = [KIT, -1];
  me.wi = KIT;
  me.sac = [];
  me.med = 1;
}
// ce que je porte, comme autant d'objets à poser ; le pistolet de départ n'intéresse personne, sauf si l'on veut tout
function surMoi(tout) {
  const l = [],
    neuf = i => !tout && i === KIT && !me.rar[i] && !Object.keys(me.att[i]).length;
  for (const i of me.inv) if (i >= 0 && !neuf(i)) l.push({k: 'w', i, rar: me.rar[i], m: me.am[i].m, att: {...me.att[i]}, old: 1});
  for (const {id} of me.sac) l.push(PIECES[id] ? {k: 'x', id, rar: PIECES[id].r} : {k: sorteDe(id)});
  me.am.forEach((a, i) => {
    if (a.r > (i === KIT && !tout ? BASEW[i].mag * 2 : 0) && !W[i].melee) l.push({k: 'a', i, q: a.r});
  });
  for (let n = floor(me.ar / 50); n > 0; n--) l.push({k: 'p'});
  if (me.jet) l.push({k: 'j', q: me.jet});
  for (const i of me.mdl) l.push({k: 'y', i, rar: 2});
  return l;
}
// tout tombe autour de soi, à la portée de celui qui nous a eu
function viderPoches() {
  const o = V(me.p.x, me.p.y + 0.9, me.p.z),
    y = castWorld(o, V(0, -1, 0), 30) ? o.y - hitR.t : me.p.y;
  let k = 0;
  // en spirale, sans traverser les murs
  for (const it of surMoi()) {
    const a = k * 2.4,
      d = V(cos(a), 0, sin(a)),
      r = 0.5 + 0.3 * sqrt(k++),
      l = castWorld(o, d, r + 0.3) ? max(0, hitR.t - 0.3) : r;
    put({...it, x: o.x + d.x * l, y, z: o.z + d.z * l});
  }
  me.inv = [-1, -1];
  me.wi = FIST;
  me.sac = [];
  me.ar = me.jet = 0;
  me.mdl = [];
  hud();
}
