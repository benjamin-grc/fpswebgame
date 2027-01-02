/* ---------- le marchand ---------- */
// Quelques étals sur chaque carte, les mêmes pour tout le monde. Chaque kill rapporte de l'argent, qu'on dépense ici ; à la partie suivante, on repart
// de zéro. On y achète sans pause : pendant ce temps, on est debout devant l'étal, et les autres jouent.
// Les gains et les prix sont dans 715-valeurs.js ; les étals sont posés avec le décor (465-village.js, 468-ville.js).
const A_PORTEE = 2.5; // à cette distance du comptoir, on peut parler au marchand
let etal_ = null, // l'étal à portée
  chez = null, // celui où l'on achète
  choisi = '', // l'article choisi
  payeT = -99; // la dernière fois qu'on a gagné de l'argent
// en 5 contre 5, on s'équipe dans son camp (774-achat.js) : les marchands sont rentrés chez eux
const yaMarchand = () => cur.etals.length && jeu && !jeu.stand && !jeu.equipe,
  francs = n => `${n} F`;
function gagner(tete) {
  const G = jeu.equipe ? GAIN_EQ : GAIN,
    n = G.kill + (tete ? G.tete : 0);
  me.fric += n;
  payeT = tm;
  gain(`+${francs(n)}`);
  hud();
  // une grenade peut encore faire un kill pendant qu'on achète
  if (chez) dessiner();
}
/* les marchands eux-mêmes : le même modèle que les soldats, sans arme, un chapeau de paille et un tablier */
const VENDEUR = (() => {
  const paille = C('#d8b566'),
    ruban = C('#7d3024'),
    drap = C('#d9ccb0'),
    poche = C('#bfb08f'),
    cy = (a, b, h) => new T.CylinderGeometry(a, b, h, 24).scale(1, 1, 1.06),
    un = k => k.geo(k.m.get('x'));
  return {
    // à la place de la coiffe des soldats
    chapeau: un(
      new Mk()
        .add(cy(0.268, 0.285, 0.014), 'x', 0, 0.782, 0, 0, 0, 0, paille)
        .add(cy(0.112, 0.138, 0.115), 'x', 0, 0.84, 0, 0, 0, 0, paille)
        .add(cy(0.137, 0.1405, 0.03), 'x', 0, 0.803, 0, 0, 0, 0, ruban)
    ),
    // à la place du gilet
    tablier: un(
      new Mk()
        .add(rb(0.28, 0.33, 0.05, 0.02), 'x', 0, 0.02, -0.172, 0.07, 0, 0, drap)
        .add(rb(0.37, 0.44, 0.05, 0.02), 'x', 0, -0.31, -0.165, 0.03, 0, 0, drap)
        .add(rb(0.17, 0.12, 0.02, 0.006), 'x', 0, -0.24, -0.197, 0.03, 0, 0, poche)
        .add(rb(0.385, 0.035, 0.36, 0.012), 'x', 0, -0.12, -0.02, 0, 0, 0, poche)
        .add(rb(0.04, 0.03, 0.33, 0.01), 'x', 0.1, 0.19, -0.035, 0, 0, 0, poche)
        .add(rb(0.04, 0.03, 0.33, 0.01), 'x', -0.1, 0.19, -0.035, 0, 0, 0, poche)
    )
  };
})();
// appelé une fois le modèle des soldats chargé (63-survivant.js)
function installerVendeurs(M) {
  M.etals.forEach((e, n) => {
    const b = new Bot('Le marchand');
    scene.remove(b.g);
    M.g.add(b.g);
    b.w = 0;
    b.vendeur = VENDEUR;
    b.dress([4, 1, 3, 0, 2][n % 5]);
    b.hold.visible = false;
    b.p.set(e.vx, e.y, e.vz);
    b.g.position.copy(b.p);
    b.g.rotation.y = b.yaw = e.yaw;
    b.g.visible = false;
    M.vendeurs.push({b, e, t: rnd(9), regard: 0});
  });
}
const _vm = V(),
  _vn = V();
// les deux mains sur le comptoir ; de temps en temps il se penche ; quand on approche, il nous suit des yeux
function animer(v, dt) {
  const {b, e} = v,
    B = b.bn,
    d = hypot(me.p.x - b.p.x, me.p.z - b.p.z);
  v.t += dt;
  b.mx.update(dt);
  let a = 0;
  if (d < 9 && state === 'play' && !me.dead) a = clamp(angle(atan2(b.p.x - me.p.x, b.p.z - me.p.z) - e.yaw), -0.9, 0.9);
  v.regard = damp(v.regard, a, 5, dt);
  b.g.rotation.y = e.yaw + v.regard * 0.35;
  b.g.updateMatrixWorld(true);
  rotW(B.Head, _vm.set(0, 1, 0), v.regard * 0.65 + sin(v.t * 0.5) * 0.12 * (1 - abs(v.regard)));
  rotW(B.Head, _vm.set(cos(e.yaw), 0, -sin(e.yaw)), -0.06 + 0.03 * sin(v.t * 1.3));
  for (const s of [-1, 1]) {
    // à droite et à gauche de lui, sur le bois
    const u = s * (0.33 + 0.02 * sin(v.t * 0.7 + s)),
      f = 0.47;
    _vm.set(b.p.x + u * cos(e.yaw) - f * sin(e.yaw), e.y + 1.03, b.p.z - u * sin(e.yaw) - f * cos(e.yaw));
    _vn.set(s * cos(e.yaw) + 0.5 * sin(e.yaw), -0.35, -s * sin(e.yaw) + 0.5 * cos(e.yaw));
    const c = s > 0 ? 'R' : 'L';
    ik(B['UpperArm' + c], B['LowerArm' + c], B['Wrist' + c], _vm, _vn);
  }
}
function marchandTick(dt) {
  etal_ = null;
  const joue = state === 'play' && yaMarchand() && !me.dead;
  for (const v of cur.vendeurs) {
    const {b, e} = v,
      l = b.p.distanceTo(cam.position);
    b.g.visible = l < 60 && !(jeu && jeu.equipe);
    if (l < 26 && b.g.visible) animer(v, dt);
    if (joue && abs(me.p.y - e.y) < 1.4 && hypot(me.p.x - e.ax, me.p.z - e.az) < A_PORTEE) etal_ = e;
  }
}
const etalTip = () =>
  etal_
    ? isT
      ? 'Voir ce que vend le marchand'
      : `${K('agit')} pour voir ce que vend le marchand`
    : yaMarchand() && tm - payeT < 7 && me.fric === GAIN.kill
      ? 'Dépensez votre argent chez un marchand : les pièces d’or sur la carte'
      : '';
// les pièces d'or de la petite carte ; la plus proche reste au bord quand elle est loin
function carteEtals(g) {
  if (!yaMarchand()) return;
  let pres_ = null,
    m = 1e9;
  for (const e of cur.etals) {
    const d = hypot(e.x - me.p.x, e.z - me.p.z);
    if (d < m) [pres_, m] = [e, d];
  }
  for (const e of cur.etals) {
    const x = e.x - me.p.x,
      z = e.z - me.p.z,
      d = hypot(x, z);
    if (d > 55 && e !== pres_) continue;
    const k = min(1, 54 / (d || 1));
    g.fillStyle = '#e8b03c';
    g.strokeStyle = '#1e2636';
    g.lineWidth = 1.1;
    g.beginPath();
    g.arc(x * k, z * k, 4.6, 0, 7);
    g.fill();
    g.stroke();
    g.lineWidth = 0.7;
    g.beginPath();
    g.arc(x * k, z * k, 2.5, 0, 7);
    g.stroke();
  }
}
/* l'étal, à la place de ce qui est à terre dans l'écran du sac */
function ouvrirEtal() {
  chez = etal_;
  choisi = '';
  A.piece(1);
  ouvrir();
}
const bourse = () => {
  $('sProfil').hidden = !chez;
  $('sProfil').textContent = francs(me.fric);
};
// pourquoi on ne peut pas prendre cet article, même avec l'argent
function refus(it) {
  if (it.k === 'w') return me.inv.includes(it.i) ? 'Déjà à vous' : '';
  if (it.k === 'p') return me.ar >= 100 ? 'Au complet' : '';
  if (it.k === 'a') return '';
  const id = it.k === 'x' ? it.id : PARK[it.k];
  return (it.k === 'x' && pourArme(id, 1) !== undefined) || place_(id) ? '' : 'Sac plein';
}
function rayonsDe() {
  const tri = l => l.sort((a, b) => prix(a) - prix(b)),
    divers = tri((jeu.butin ? ['m', 'p', 'g', 'f', 'l', 'e'] : ['p', 'g', 'f', 'l', 'e']).map(k => ({k})));
  // toutes les armes en main, avec des balles sans fin : il ne reste que les gadgets
  if (!jeu.butin) return [['Grenades et blindage', divers]];
  const mes = mesArmes().filter(i => !W[i].melee);
  return [
    ['Armes', tri(PRIX.map((_, i) => ({k: 'w', i, rar: 0, m: BASEW[i].mag, att: {}})))],
    ['Soins, blindage et grenades', divers],
    ['Balles pour vos armes', tri(mes.map(i => ({k: 'a', i, q: deuxCharg(i)})))],
    [
      'Accessoires pour vos armes',
      tri(
        Object.keys(PIECES)
          .filter(id => TARIF[id] && mes.some(i => va(i, id)))
          .map(id => ({k: 'x', id, rar: PIECES[id].r}))
      )
    ]
  ];
}
const img_ = src => {
  const i = el('img');
  i.src = src;
  i.alt = '';
  i.draggable = false;
  return i;
};
const nomDe = it => {
  const id = it.k === 'x' ? it.id : PARK[it.k];
  return it.k === 'w' ? W[it.i].name : id ? inf(id).n : NOMS[it.k](it).replace('\n', ' ');
};
// les balles et les plaques n'ont pas de photo : un dessin
const dessinEtal = k =>
  ({
    a: trait_(
      34,
      30,
      '<g fill="#1e2636"><path d="M4 28V13c0-4 1.8-7 3.5-9C9.2 6 11 9 11 13v15zM14 28V13c0-4 1.8-7 3.5-9C19.2 6 21 9 21 13v15zM24 28V13c0-4 1.8-7 3.5-9C29.2 6 31 9 31 13v15z"/></g><path d="M4 23h7M14 23h7M24 23h7" stroke="#c9a45a" stroke-width="2.2"/>'
    ).m,
    p: trait_(
      30,
      30,
      '<path fill="#6b8296" d="M7 2h5c0 3.5 6 3.5 6 0h5v7c0 3 2 4 3.5 5v14H3.5V14C5 13 7 12 7 9z"/><path d="M3.5 20h23M15 14v14" stroke="#1e2636" stroke-width="1.8"/>'
    ).m
  })[k];
function etiquette(it) {
  const id = it.k === 'x' ? it.id : PARK[it.k],
    q = {t: 'achat', it, id: null},
    b = id ? objet(id, q) : boite_(it),
    non = refus(it),
    e = el('i', 'eq', non || francs(prix(it)));
  srcs.set(b, q);
  if (it.k === 'w') b.style.setProperty('--t', taille_(it.i, it.att));
  if (!id && it.k !== 'w') b.replaceChildren(img_(dessinEtal(it.k)));
  if (non) b.classList.add('ferme');
  else if (prix(it) > me.fric) b.classList.add('cher');
  b.append(el('span', 'no', nomDe(it)), e);
  b.dataset.c = 'v' + it.k + (it.id ?? it.i ?? '');
  return b;
}
const etale = () => [...document.querySelectorAll('#sSol .obj')].find(b => b.dataset.c === choisi);
function etalage(s) {
  const z = el('div', 'def');
  s.append(z);
  for (const [t, l] of rayonsDe()) {
    if (!l.length) continue;
    const g = el('div', 'li ma' + (l[0].k === 'w' ? '' : ' pi'));
    g.append(...l.map(etiquette));
    z.append(el('h3', '', t), g);
  }
  // au début, rien n'est choisi ; après un achat, le même article qu'avant
  const b = etale();
  if (b) choisir_(b, true);
}
// l'article choisi se pose sur une découpe ; muet : on garde ce que la fiche vient de dire
function choisir_(b, muet) {
  const q = srcs.get(b);
  if (!q) return;
  choisi = b.dataset.c;
  for (const e of document.querySelectorAll('#sSol .sel')) e.classList.remove('sel');
  b.classList.add('sel');
  $('sTraiter').hidden = b.classList.contains('ferme');
  $('sTraiter').disabled = b.classList.contains('cher');
  if (!muet) ficheMarchand(q.it);
}
function ficheMarchand(it) {
  const f = $('fiche'),
    id = it.k === 'x' ? it.id : PARK[it.k],
    p = id && inf(id),
    note = t => f.append(el('small', '', t));
  f.textContent = '';
  if (it.k === 'w') f.append(...jauges(it.i, it));
  else f.append(el('span', '', p ? p.d : it.k === 'p' ? 'Arrête les deux tiers d’un coup, tant qu’elle tient' : 'Deux chargeurs'));
  if (refus(it)) return;
  if (prix(it) > me.fric) note(`Il vous manque ${francs(prix(it) - me.fric)}`);
  else if (it.k === 'w' && !me.inv.includes(-1)) note(`Prend la place de : ${W[me.inv[placeArme()]].name}, posé à vos pieds`);
  else if (it.k === 'x')
    note(
      `Va sur : ${mesArmes()
        .filter(i => va(i, id))
        .map(court)
        .join(', ')}`
    );
}
// ce qu'on achète arrive tout de suite dans les mains ou dans le sac
function acheter({it}) {
  const non = refus(it),
    p = prix(it);
  if (non) return dire(`${nomDe(it)} : ${non.toLowerCase()}`);
  if (p > me.fric) return dire(`Il vous manque ${francs(p - me.fric)}`);
  me.fric -= p;
  const id = it.k === 'x' ? it.id : PARK[it.k];
  if (it.k === 'w') {
    me.sw = 0;
    armer({...it, att: {}, old: 1, y: me.p.y});
    me.am[it.i].r += W[it.i].mag;
  } else if (it.k === 'a') me.am[it.i].r += it.q;
  else if (it.k === 'p') blinder();
  else {
    const i = it.k === 'x' ? pourArme(id, 1) : undefined;
    if (i !== undefined) fixer(i, id);
    else {
      ranger(id);
      premiere(id);
    }
  }
  A.piece();
  hud();
  dessiner();
  $('fiche').textContent = `${nomDe(it)} : à vous.`;
}
Object.assign(A, {
  // une pièce qui tinte ; belle : deux notes de plus, pour dire bonjour
  piece(belle) {
    if (!this.c) return;
    const t = this.c.currentTime + 0.01,
      o = this.gun;
    for (const [d, f, g] of belle
      ? [
          [0, 1960, 0.1],
          [0.07, 2637, 0.1],
          [0.15, 3136, 0.12]
        ]
      : [
          [0, 2350, 0.08],
          [0.05, 3136, 0.09]
        ]) {
      this.tone(t + d, belle ? 0.4 : 0.2, g, f, 0, 'triangle', o);
      this.tone(t + d, 0.09, g * 0.6, f * 2.41, 0, 'sine', o);
    }
  }
});
