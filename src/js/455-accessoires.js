/* ---------- accessoires : viseurs, poignées, lasers, bouches, chargeurs ---------- */
// s : emplacement ; r : rareté 0 à 2 ; w, h : cases dans le sac ; t : nom court ; d : ce que ça change
// viseurs : zoom, scope (image de lunette), cy : hauteur de l'œil au-dessus du rail, lz : place de la vitre ou de l'oculaire
const EMPL = {vis: 'Viseur', poi: 'Poignée', las: 'Laser', bou: 'Canon', cha: 'Chargeur'};
const PIECES = {
  rouge: {
    s: 'vis',
    r: 0,
    w: 1,
    h: 1,
    n: 'Point rouge',
    t: '×1',
    d: 'Un point net, épaulé très vite',
    zoom: 1.2,
    ads: 0.86,
    cy: 0.036,
    lz: -0.018
  },
  holo: {
    s: 'vis',
    r: 0,
    w: 1,
    h: 1,
    n: 'Viseur holographique',
    t: '×1',
    d: 'Large vitre et cercle, facile à garder sur la cible',
    zoom: 1.3,
    ads: 0.93,
    cy: 0.037,
    lz: -0.02,
    par: 0.6
  },
  x2: {
    s: 'vis',
    r: 1,
    w: 1,
    h: 1,
    n: 'Viseur à prisme ×2',
    t: '×2',
    d: 'Grossit deux fois et garde la vue autour',
    zoom: 2,
    fixe: 1,
    ads: 1.02,
    cy: 0.037,
    lz: -0.03
  },
  x3: {
    s: 'vis',
    r: 1,
    w: 2,
    h: 1,
    n: 'Lunette ×3',
    t: '×3',
    d: 'Moyenne distance ; plus lente à épauler',
    zoom: 3,
    scope: 1,
    ads: 1.2,
    cy: 0.0385,
    lz: 0.118
  },
  x6: {
    s: 'vis',
    r: 2,
    w: 2,
    h: 1,
    n: 'Lunette ×6',
    t: '×6',
    d: 'Longue distance ; recul très visible',
    zoom: 6,
    scope: 1,
    ads: 1.38,
    cy: 0.0415,
    lz: 0.178
  },
  vari: {
    s: 'vis',
    r: 2,
    w: 2,
    h: 1,
    n: 'Lunette variable ×2 à ×5',
    t: '×2-5',
    get d() {
      return `${K('zoom')} change le grossissement`;
    },
    zoom: 2.2,
    zooms: [2.2, 5],
    scope: 1,
    ads: 1.28,
    cy: 0.04,
    lz: 0.15
  },
  vert: {
    s: 'poi',
    r: 0,
    w: 1,
    h: 1,
    n: 'Poignée verticale',
    t: 'vert.',
    d: 'Le canon monte moins : recul −24 %',
    v: 0.76,
    ads: 1.03,
    main: [0, -0.048, 0.002, 0]
  },
  incl: {
    s: 'poi',
    r: 0,
    w: 1,
    h: 1,
    n: 'Poignée inclinée',
    t: 'incl.',
    d: 'On épaule 22 % plus vite',
    ads: 0.78,
    l: 0.92,
    main: [0, -0.03, 0.012, 0.55]
  },
  courte: {
    s: 'poi',
    r: 0,
    w: 1,
    h: 1,
    n: 'Poignée courte',
    t: 'courte',
    d: 'Moins de balancement en marchant et au jugé',
    v: 0.92,
    m: 0.6,
    j: 0.82,
    main: [0, -0.034, 0.002, 0.12]
  },
  bipied: {s: 'poi', r: 1, w: 2, h: 1, n: 'Bipied', t: 'bipied', d: "Accroupi ou allongé, l'arme ne bouge presque plus", bip: 1, ads: 1.12},
  lrouge: {
    s: 'las',
    r: 0,
    w: 1,
    h: 1,
    n: 'Laser rouge',
    t: 'rouge',
    d: 'Montre où part la balle au jugé ; les ennemis le voient',
    j: 0.62,
    col: '#ff2a1c',
    vu: 1.25
  },
  lvert: {
    s: 'las',
    r: 1,
    w: 1,
    h: 1,
    n: 'Laser vert',
    t: 'vert',
    d: 'Très visible et très stable au jugé ; se repère de loin',
    j: 0.45,
    col: '#38ff4e',
    vu: 1.5
  },
  linfra: {
    s: 'las',
    r: 1,
    w: 1,
    h: 1,
    n: 'Laser infrarouge',
    t: 'infra',
    d: 'Toi seul le vois ; un peu moins stable',
    j: 0.74,
    col: '#c98bff',
    vu: 1
  },
  sil: {
    s: 'bou',
    r: 2,
    w: 2,
    h: 1,
    n: 'Silencieux',
    t: 'silence',
    d: "Les ennemis n'entendent presque rien, pas de flamme",
    sil: 1,
    vel: 0.94,
    v: 0.94,
    ads: 1.05,
    long: 0.17
  },
  comp: {
    s: 'bou',
    r: 1,
    w: 1,
    h: 1,
    n: 'Compensateur',
    t: 'comp.',
    d: "L'arme part moins de côté : dérive −40 %",
    l: 0.6,
    v: 0.92,
    long: 0.05
  },
  grand: {
    s: 'cha',
    r: 1,
    w: 1,
    h: 2,
    n: 'Grand chargeur',
    t: '+50 %',
    d: 'Moitié plus de balles, recharge un peu plus lente',
    mag: 1.5,
    rt: 1.12
  },
  rapide: {s: 'cha', r: 0, w: 1, h: 1, n: 'Chargeur à tirette', t: 'rapide', d: 'Recharge 28 % plus vite', rt: 0.72}
};
const TV = ['rouge', 'holo', 'x2', 'x3', 'x6', 'vari'],
  TP = ['vert', 'incl', 'courte', 'bipied'],
  TL = ['lrouge', 'lvert', 'linfra'],
  TB = ['sil', 'comp'],
  TC = ['grand', 'rapide'];
// points de fixation dans le repère de chaque arme ; po : pièce mobile qui porte l'accessoire
const MONT = [
  {
    vis: [0.079, -0.05],
    poi: [0.005, -0.33],
    las: [0.031, 0.036, -0.42],
    bou: [0.036, -0.69],
    ok: {vis: TV, poi: TP, las: TL, bou: TB, cha: TC}
  },
  {
    vis: [0.0565, -0.07],
    poi: [-0.034, -0.29],
    las: [0.028, 0.0, -0.27],
    bou: [0.036, -0.912],
    ok: {vis: TV, poi: ['incl', 'bipied'], las: TL, bou: TB, cha: TC}
  },
  {
    vis: [0.0415, 0.006],
    las: [0, -0.022, -0.105],
    bou: [0.026, -0.165],
    po: {vis: 'bolt'},
    ok: {vis: ['rouge'], las: TL, bou: TB, cha: TC}
  },
  {
    vis: [0.051, -0.05],
    poi: [-0.02, -0.33],
    las: [0.022, 0.022, -0.5],
    bou: [0.036, -0.682],
    po: {poi: 'bolt'},
    ok: {vis: ['rouge', 'holo', 'x2'], poi: ['vert', 'courte', 'incl'], las: TL, bou: TB}
  },
  {
    vis: [0.0665, -0.075],
    poi: [0.002, -0.285],
    las: [0.027, 0.028, -0.27],
    bou: [0.034, -0.438],
    ok: {vis: ['rouge', 'holo', 'x2'], poi: ['vert', 'incl', 'courte'], las: TL, bou: TB, cha: TC}
  },
  {
    vis: [0.0575, -0.03],
    poi: [-0.01, -0.3],
    las: [0.03, 0.014, -0.31],
    bou: [0.02, -0.692],
    ok: {vis: TV, poi: TP, las: TL, bou: TB, cha: TC}
  },
  {
    vis: [0.075, -0.09],
    poi: [-0.03, -0.33],
    las: [0.034, 0.008, -0.33],
    bou: [0.036, -0.803],
    ok: {vis: ['rouge', 'holo', 'x2', 'x3'], poi: TP, las: TL, bou: TB}
  },
  {
    vis: [0.0745, -0.06],
    poi: [0.007, -0.4],
    las: [0.03, 0.034, -0.45],
    bou: [0.036, -0.907],
    ok: {vis: TV, poi: TP, las: TL, bou: TB, cha: TC}
  },
  {
    vis: [0.0545, -0.04],
    poi: [-0.014, -0.25],
    las: [0.028, 0.004, -0.25],
    ok: {vis: ['rouge', 'holo', 'x2', 'x3'], poi: ['vert', 'incl', 'courte'], las: TL, cha: TC}
  },
  {vis: [0.0475, -0.05], las: [0, -0.014, -0.19], ok: {vis: ['rouge', 'x2'], las: TL}},
  {vis: [0.0415, -0.03], las: [0, -0.03, -0.16], ok: {vis: ['rouge'], las: TL}},
  {
    vis: [0.125, -0.07],
    poi: [-0.014, -0.225],
    las: [0.03, 0.014, -0.24],
    bou: [0.026, -0.515],
    ok: {vis: TV, poi: TP, las: TL, bou: TB, cha: TC}
  },
  {
    vis: [0.056, -0.05],
    las: [0.028, 0.012, -0.08],
    bou: [0.03, -0.18],
    ok: {vis: ['rouge', 'holo'], las: TL, bou: TB, cha: TC}
  },
  {
    vis: [0.057, -0.06],
    las: [0.026, 0.02, -0.3],
    bou: [0.036, -0.64],
    ok: {vis: ['rouge', 'holo', 'x2', 'x3'], las: TL, bou: ['sil']}
  },
  {
    vis: [0.081, -0.08],
    poi: [-0.008, -0.38],
    las: [0.034, 0.03, -0.4],
    ok: {vis: TV, poi: ['bipied', 'incl'], las: TL, cha: TC}
  },
  {
    vis: [0.064, -0.06],
    poi: [-0.016, -0.3],
    las: [0.031, 0.018, -0.3],
    bou: [0.03, -0.72],
    ok: {vis: ['rouge', 'holo', 'x2'], poi: ['vert', 'courte', 'incl'], las: TL, bou: TB, cha: TC}
  },
  {
    vis: [0.063, -0.125],
    las: [0, -0.024, -0.13],
    ok: {vis: ['rouge', 'x2'], las: TL, cha: TC}
  }
];
const va = (i, id) => {
  const m = MONT[i],
    p = PIECES[id];
  return !!(m && p && m.ok[p.s] && m.ok[p.s].includes(id));
};
// hors du butin, les armes gardent une optique d'origine
const ORIG = W.map(
  (w, i) => ({0: {vis: 'holo'}, 1: {vis: 'x6'}, 7: {vis: 'x3'}, 8: {vis: 'rouge'}, 11: {vis: 'rouge'}, 14: {vis: 'x6'}})[i] || {}
);
/* modèles, l'origine au point de fixation */
TEINTES[FIST] = ['#5f6670', '#2f333b', '#3c424a', '#676a4e'];
const reti = (dess, t) =>
  new T.MeshBasicMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: T.EqualStencilFunc,
    map: tex(128, g => {
      g.clearRect(0, 0, 128, 128);
      g.strokeStyle = g.fillStyle = t;
      dess(g);
    })
  });
const ptM = reti(g => {
    const q = g.createRadialGradient(64, 64, 8, 64, 64, 54);
    q.addColorStop(0, '#ff4a2c');
    q.addColorStop(0.42, '#ff3a20');
    q.addColorStop(1, 'rgba(255,40,20,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, 128, 128);
  }, '#ff3a20'),
  chM = reti(g => {
    g.lineWidth = 11;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(34, 96);
    g.lineTo(64, 62);
    g.lineTo(94, 96);
    g.stroke();
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(64, 100);
    g.lineTo(64, 124);
    g.moveTo(4, 64);
    g.lineTo(24, 64);
    g.moveTo(104, 64);
    g.lineTo(124, 64);
    g.stroke();
  }, '#ff4a26');
const LASM = {};
const FAB = {
  rouge: k => {
    k.add(bloc(0.028, 0.016, 0.05), dk, 0, 0.008, 0).add(tube(0.0215, 0.056, 24), dk, 0, 0.036, 0);
    for (const z of [-0.028, 0.028]) {
      const t = new T.TorusGeometry(0.0215, 0.0028, 8, 26);
      k.add(t, dk, 0, 0.036, z);
    }
    k.add(tige(0.0075, 0.012), gm, 0.027, 0.036, 0, 0, PI / 2);
  },
  holo: k =>
    k
      .add(bloc(0.044, 0.016, 0.085), dk, 0, 0.008, 0)
      .add(bloc(0.0045, 0.046, 0.055), dk, -0.025, 0.036, -0.005)
      .add(bloc(0.0045, 0.046, 0.055), dk, 0.025, 0.036, -0.005)
      .add(bloc(0.0545, 0.0045, 0.055), dk, 0, 0.06, -0.005)
      .add(tige(0.007, 0.01), gm, 0.031, 0.021, 0.02, 0, PI / 2),
  x2: k => {
    k.add(bloc(0.032, 0.018, 0.07), tn, 0, 0.009, 0).add(tube(0.0225, 0.085, 24), dk, 0, 0.037, -0.005);
    for (const z of [-0.047, -0.02, 0.038]) {
      const t = new T.TorusGeometry(0.0228, 0.0034, 8, 26);
      k.add(t, z === -0.02 ? gm : dk, 0, 0.037, z);
    }
    k.add(bloc(0.012, 0.012, 0.022), gm, 0, 0.064, 0.004).add(tige(0.008, 0.014), gm, 0.028, 0.037, 0.006, 0, PI / 2);
  },
  x3: k => {
    k.add(tige(0.0165, 0.17), dk, 0, 0.0385, -0.02)
      .add(tige(0.0165, 0.05, 0.024), dk, 0, 0.0385, -0.13)
      .add(tige(0.024, 0.04), dk, 0, 0.0385, -0.175)
      .add(tige(0.022, 0.055), dk, 0, 0.0385, 0.09)
      .add(tige(0.011, 0.04), gm, 0, 0.0595, -0.02, PI / 2)
      .add(tige(0.011, 0.034), gm, 0.02, 0.0385, -0.02, 0, PI / 2);
    for (const z of [-0.075, 0.04]) k.add(bloc(0.028, 0.034, 0.02), gm, 0, 0.014, z);
  },
  x6: k => {
    k.add(tige(0.0165, 0.24), dk, 0, 0.0415, -0.02)
      .add(tige(0.0165, 0.07, 0.028), dk, 0, 0.0415, -0.17)
      .add(tige(0.028, 0.05), dk, 0, 0.0415, -0.23)
      .add(tige(0.024, 0.075), dk, 0, 0.0415, 0.13)
      .add(tige(0.012, 0.05), gm, 0, 0.0635, -0.01, PI / 2)
      .add(tige(0.012, 0.05), gm, 0.02, 0.0415, -0.01, 0, PI / 2);
    for (const z of [-0.09, 0.06]) k.add(bloc(0.028, 0.037, 0.022), gm, 0, 0.0155, z);
  },
  vari: k => {
    k.add(tige(0.018, 0.18), dk, 0, 0.04, -0.02)
      .add(tige(0.018, 0.04, 0.0235), dk, 0, 0.04, -0.13)
      .add(tige(0.0235, 0.03), dk, 0, 0.04, -0.165)
      .add(tige(0.0235, 0.06), dk, 0, 0.04, 0.115)
      .add(tige(0.0255, 0.018), tn, 0, 0.04, 0.07)
      .add(bloc(0.006, 0.03, 0.008), tn, 0.018, 0.066, 0.07, 0, 0, -0.5)
      .add(tige(0.012, 0.04), gm, 0, 0.062, -0.02, PI / 2)
      .add(bloc(0.03, 0.036, 0.11), gm, 0, 0.0145, -0.025);
  },
  vert: k =>
    k
      .add(bloc(0.026, 0.012, 0.052), gm, 0, -0.005, 0)
      .add(bloc(0.029, 0.078, 0.032), py, 0, -0.048, 0)
      .add(bloc(0.031, 0.01, 0.034), dk, 0, -0.088, 0),
  incl: k =>
    k
      .add(bloc(0.026, 0.01, 0.11), gm, 0, -0.004, 0)
      .add(bloc(0.028, 0.03, 0.1), py, 0, -0.022, -0.004, 0.3)
      .add(bloc(0.028, 0.034, 0.03), py, 0, -0.026, 0.036),
  courte: k =>
    k
      .add(bloc(0.026, 0.012, 0.046), gm, 0, -0.005, 0)
      .add(bloc(0.03, 0.044, 0.036), py, 0, -0.03, 0)
      .add(bloc(0.032, 0.008, 0.038), tn, 0, -0.054, 0),
  bipied: k => k.add(bloc(0.036, 0.018, 0.036), gm, 0, -0.008, 0),
  lrouge: (k, id) =>
    k
      .add(bloc(0.024, 0.024, 0.062), py, 0, 0, 0)
      .add(bloc(0.026, 0.008, 0.026), dk, 0, 0.013, 0.008)
      .add(tige(0.0075, 0.012), dk, 0, 0, -0.034)
      .add(
        new T.SphereGeometry(0.0052, 10, 8),
        LASM[id] || (LASM[id] = new T.MeshBasicMaterial({color: C(PIECES[id].col), toneMapped: false})),
        0,
        0,
        -0.04
      )
      .add(bloc(0.008, 0.006, 0.014), LASM[id], 0, 0.0155, 0.02),
  sil: k => {
    k.add(tige(0.0205, 0.165), dk, 0, 0, -0.0835).add(tige(0.0165, 0.014), gm, 0, 0, -0.004);
    for (let i = 0; i < 3; i++) k.add(tige(0.0215, 0.006), gm, 0, 0, -0.05 - i * 0.045);
  },
  comp: k => {
    k.add(tige(0.0185, 0.05), gm, 0, 0, -0.026);
    for (let i = 0; i < 3; i++) k.add(bloc(0.042, 0.007, 0.008), dk, 0, 0.004, -0.014 - i * 0.013);
    k.add(bloc(0.012, 0.012, 0.034), dk, 0, 0.016, -0.026);
  },
  grand: k => {
    for (let i = 0; i < 6; i++) k.add(bloc(0.026, 0.04, 0.062), i === 5 ? dk : py, 0, 0.09 - i * 0.034, -i * i * 0.0018, i * 0.045);
    k.add(tige(0.0045, 0.03), br, 0, 0.114, 0);
  },
  rapide: k => {
    for (let i = 0; i < 4; i++) k.add(bloc(0.026, 0.04, 0.062), py, 0, 0.055 - i * 0.034, -i * i * 0.0022, i * 0.05);
    k.add(bloc(0.03, 0.012, 0.05), tn, 0, -0.075, -0.022, 0.2)
      .add(bloc(0.008, 0.03, 0.034), tn, 0, -0.094, -0.026, 0.2)
      .add(tige(0.0045, 0.03), br, 0, 0.079, 0);
  }
};
FAB.lvert = FAB.linfra = FAB.lrouge;
const PROTO = {};
// fabrique une fois chaque modèle, puis on n'en fait que des copies
function proto(id) {
  if (PROTO[id]) return PROTO[id];
  const p = PIECES[id],
    k = new Mk();
  FAB[id](k, id);
  const g = k.out();
  if (id === 'bipied') {
    const j = new Mk();
    for (const s of [-1, 1])
      j.add(tige(0.0062, 0.18), dk, s * 0.013, 0, -0.09, 0, s * 0.05).add(bloc(0.016, 0.012, 0.016), py, s * 0.0175, 0, -0.182);
    const pieds = j.out();
    pieds.position.set(0, -0.014, -0.004);
    pieds.userData.bip = 1;
    g.add(pieds);
  }
  finir(g, FIST);
  encrer(g);
  if (p.s === 'vis' && !p.scope) {
    const lr = id === 'holo' ? new T.PlaneGeometry(0.046, 0.044) : new T.CircleGeometry(id === 'x2' ? 0.0218 : 0.0208, 26),
      ln = new T.Mesh(lr, HOLO),
      q = id === 'holo' ? [dotM, 2.5] : id === 'x2' ? [chM, 3.4] : [ptM, 0.95],
      dt = new T.Mesh(new T.PlaneGeometry(q[1], q[1]), q[0]);
    ln.position.set(0, p.cy, p.lz);
    ln.renderOrder = 5;
    dt.position.set(0, p.cy, -60);
    dt.renderOrder = 6;
    ln.userData.nu = dt.userData.nu = 1;
    g.add(ln, dt);
  }
  return (PROTO[id] = g);
}
// verre : garder la vitre, le réticule et le contour (seulement pour l'arme en main)
function piece(id, verre) {
  const g = proto(id).clone(),
    x = [];
  g.traverse(o => {
    if ((o.userData.nu || o.userData.ct) && !verre) x.push(o);
    if (!verre && o.isMesh) o.castShadow = true;
  });
  for (const o of x) o.parent.remove(o);
  return g;
}
// sur les armes de poing, les viseurs sont un peu plus petits
const reduit = i => (i === 2 ? 0.8 : W[i].pis ? 0.85 : 1);
// pose les accessoires d'une arme sur un modèle (arme en main, au sol ou en vignette)
function garnir(g, i, at, verre, fab = piece) {
  const m = MONT[i],
    l = [];
  for (const s in at) {
    const id = at[s];
    if (!id || !m || s === 'cha' || !m[s]) continue;
    const p = fab(id, verre),
      v = m[s],
      par = verre && m.po && m.po[s] ? g[m.po[s]] : g;
    p.position.set(v.length > 2 ? v[0] : 0, v.length > 2 ? v[1] : v[0], v[v.length - 1]);
    if (s === 'vis') p.scale.setScalar(reduit(i));
    par.add(p);
    l.push(p);
  }
  return l;
}
/* effets : l'arme repart de ses valeurs d'origine, puis chaque accessoire compte */
const BASEW = W.map(w => ({
  zoom: w.zoom,
  ads: w.ads,
  mag: w.mag,
  rt: w.rt,
  vel: w.vel,
  sil: w.sil || 0,
  sy: w.g.sy,
  sz: w.g.sz,
  mz: w.g.mz && w.g.mz.clone(),
  L0: w.L0.clone(),
  rL: w.g.L.rotation.clone()
}));
const NEUTRE = {v: 1, l: 1, j: 1, m: 1, bip: 0, par: 1, vu: 1, las: null};
for (const w of W) w.mo = {...NEUTRE};
function monter(i, at) {
  const w = W[i],
    B = BASEW[i],
    g = w.g,
    m = MONT[i];
  if (w.melee || !m) return;
  at = at || {};
  w.at = at;
  Object.assign(w, {zoom: B.zoom, scope: 0, fixe: 0, zooms: null, ads: B.ads, mag: B.mag, rt: B.rt, vel: B.vel, sil: B.sil});
  const mo = (w.mo = {...NEUTRE});
  for (const o of w.pos || []) o.parent && o.parent.remove(o);
  w.pos = garnir(g, i, at, 1);
  g.sy = B.sy;
  g.sz = B.sz;
  g.mz.copy(B.mz);
  w.L0.copy(B.L0);
  g.L.rotation.copy(B.rL);
  g.mag.scale.y = 1;
  if (g.fer) g.fer.visible = !at.vis;
  w.bip = null;
  for (const s in at) {
    const p = PIECES[at[s]];
    if (!p) continue;
    for (const k of ['v', 'l', 'j', 'm', 'par']) if (p[k]) mo[k] *= p[k];
    if (p.ads) w.ads *= p.ads;
    if (p.vel) w.vel *= p.vel;
    if (p.rt) w.rt = w.rt.map(t => t * p.rt);
    if (p.mag) w.mag = Math.round(B.mag * p.mag);
    if (p.sil) w.sil = 1;
    if (p.bip) mo.bip = 1;
    if (p.long) g.mz.z -= p.long;
    if (s === 'vis') {
      w.zoom = p.zoom;
      w.scope = p.scope || 0;
      w.fixe = p.fixe || 0;
      if (p.zooms) {
        w.zooms = p.zooms;
        w.zoom = p.zooms[w.zi || 0];
      }
      const q = reduit(i),
        z = m.vis[1];
      g.sy = m.vis[0] + p.cy * q;
      g.sz = p.scope ? -0.0625 - (z + p.lz) : w.pis ? B.sz : -0.36 - (z + p.lz);
    }
    if (s === 'las') {
      mo.las = at[s];
      mo.vu = p.vu;
    }
    if (s === 'cha' && p.mag) g.mag.scale.y = 1.32;
    if (s === 'poi' && p.main) {
      const [a, b, c, r] = p.main,
        v = m.poi;
      w.L0.set(B.L0.x + a, v[0] + b, v[1] + c);
      g.L.rotation.set(0, 0, r);
    }
  }
  g.traverse(o => {
    if (o.userData.bip) w.bip = o;
  });
  w.fl.position.copy(g.mz);
  const a = typeof me !== 'undefined' && me.am && me.am[i];
  if (a && a.m > w.mag) {
    a.r += a.m - w.mag;
    a.m = w.mag;
  }
}
const signe = at => {
  let s = '';
  for (const k in EMPL) if (at && at[k]) s += k + at[k];
  return s;
};
// tirage au sort : les pièces communes sortent plus souvent
function tirer(ok) {
  const l = Object.keys(PIECES).filter(id => !ok || ok(id)),
    p = id => [1, 0.5, 0.24][PIECES[id].r];
  let t = l.reduce((a, id) => a + p(id), 0) * random();
  for (const id of l) if ((t -= p(id)) < 0) return id;
  return l[0];
}
// accessoires déjà posés sur une arme trouvée, selon sa rareté
function habiller(i, n) {
  const at = {};
  for (let k = 0; k < n; k++) {
    const id = tirer(q => va(i, q) && !at[PIECES[q].s]);
    if (id && va(i, id)) at[PIECES[id].s] = id;
  }
  return at;
}
