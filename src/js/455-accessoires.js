/* ---------- accessoires : viseurs, poignées, lasers, bouches, chargeurs ---------- */
// s : emplacement ; r : rareté 0 à 2 ; w, h : cases dans le sac ; t : nom court ; d : ce que ça change
// viseurs : zoom, cy : hauteur de l'œil au-dessus du rail, lz : place de la vitre ou de l'oculaire
// scope : l'image grossie est dans le verre (165-oculaire.js) ; rv : son rayon ; osc : balancement du regard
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
    d: 'Grossit deux fois, presque aussi rapide qu’un point rouge',
    zoom: 2,
    scope: 1,
    osc: 0.4,
    ads: 1.02,
    cy: 0.037,
    lz: 0.0377,
    rv: 0.0219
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
    osc: 0.8,
    ads: 1.2,
    cy: 0.0385,
    lz: 0.1186,
    rv: 0.0196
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
    lz: 0.1686,
    rv: 0.0216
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
    osc: 0.9,
    ads: 1.28,
    cy: 0.04,
    lz: 0.1456,
    rv: 0.0211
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
    d: 'Vous seul le voyez ; un peu moins stable',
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
}, '#ff3a20');
const LASM = {};
// verres des lunettes : un fond sombre, un halo et deux reflets, en aplats
const VERRE = ['#171a22', '#262a3d', '#3b3d5c', '#9a94c4'].map(q => new T.MeshBasicMaterial({color: C(q), toneMapped: false}));
for (const m of VERRE) m.userData.nu = 1; // sans trait d'encre
// les accessoires se taillent au même atelier que les armes, en millimètres
const etabli = k => Object.assign(Object.create(Forge.prototype), {k});
// tube creux aux deux bagues, avec sa molette de réglage : les viseurs où l'œil passe au travers
const oeilleton = (f, r, z0, z1, y) => {
  f.k
    .add(tube(r / 1e3, (z0 - z1) / 1e3, 26), dk, 0, y / 1e3, (z0 + z1) / 2e3)
    .add(
      new T.CylinderGeometry((r + 2.6) / 1e3, (r + 2.6) / 1e3, (z0 - z1 - 6) / 1e3, 26, 1, true).rotateX(PI / 2),
      dk,
      0,
      y / 1e3,
      (z0 + z1) / 2e3
    );
  for (const z of [z0, z1]) f.k.add(new T.TorusGeometry((r + 1) / 1e3, 0.0026, 8, 26), dk, 0, y / 1e3, z / 1e3);
};
// verre peint : un fond sombre et deux reflets ; s : vers l'arrière (1) ou l'avant (-1)
function vitre(f, y, r, z, s) {
  for (const [m, q, x, h] of [
    [0, 1, 0, 0],
    [1, 0.82, 0, 0],
    [2, 0.5, -0.2, 0.22],
    [3, 0.17, -0.42, 0.44],
    [3, 0.07, -0.2, 0.62]
  ])
    f.k.add(
      new T.CircleGeometry((r * q) / 1e3, 24),
      VERRE[m],
      (x * r) / 1e3,
      (y + h * r) / 1e3,
      (z + s * (0.1 + 0.15 * (1 - q))) / 1e3,
      0,
      s < 0 ? PI : 0
    );
}
// une lunette : objectif, corps, oculaire, tourelles et colliers. o : rayon de l'objectif, c : corps, e : oculaire
function lunette(f, y, {o, c, e, za, zo, zc, ze, tour = 0, bague}) {
  f.t(dk, c, zc, za, y, c, 0, 18)
    .t(dk, o, zo, za - 6, y, o, 0, 22)
    .t(dk, o, za - 4, za + 34, y, c, 0, 22)
    .t(gm, o + 1.2, zo + 3, zo + 9, y, o + 1.2, 0, 22)
    .t(dk, c, zc - 26, zc, y, e, 0, 22)
    .t(dk, e, zc - 2, ze, y, e, 0, 48)
    .t(gm, e + 1.2, ze - 9, ze - 3, y, e + 1.2, 0, 48);
  // bague crantée de l'oculaire
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * PI * 2;
    f.b(gm, 3.4, 2, 15, cos(a) * (e + 0.4), y + sin(a) * (e + 0.4), ze - 22, 0, 0, a + PI / 2);
  }
  // tourelles : hauteur dessus, dérive à droite, parallaxe à gauche
  const T0 = (r, h, p, rz) => {
    f.k.add(
      tourne(
        [
          [0, 0],
          [r * 0.8, 0],
          [r * 0.8, h * 0.35],
          [r, h * 0.4],
          [r, h - 1.6],
          [r - 1.6, h],
          [0, h]
        ],
        12
      ).rotateX(-PI / 2),
      gm,
      p[0] / 1e3,
      p[1] / 1e3,
      p[2] / 1e3,
      0,
      0,
      rz
    );
  };
  T0(10, 19, [0, y + c - 2, tour], 0);
  T0(9.4, 17, [c - 2, y, tour], -PI / 2);
  T0(8.4, 13, [2 - c, y, tour], PI / 2);
  f.p(
    dk,
    [
      [tour + 15, y + c - 5],
      [tour + 13, y + c + 3],
      [tour - 13, y + c + 3],
      [tour - 15, y + c - 5]
    ],
    22,
    2.4
  );
  if (bague) f.t(tn, c + 3.4, bague + 9, bague - 9, y, c + 3.4, 0, 22).b(tn, 6, 17, 7, 9, y + c + 8, bague, 0, 0, -0.5);
  // colliers vissés sur le rail
  for (const z of [za + 52, zc - 44]) {
    f.t(gm, c + 3.4, z + 9, z - 9, y, c + 3.4, 0, 18).p(
      gm,
      [
        [z + 11, 0],
        [z + 9, y - c + 3],
        [z - 9, y - c + 3],
        [z - 11, 0]
      ],
      27,
      2.4
    );
    miroir(s => f.a(dk, 2.6, 4, y - 2, z + 4.5, s * (c + 3.6), 8).a(dk, 2.6, 4, y - 2, z - 4.5, s * (c + 3.6), 8));
    f.a(dk, 5, 34, 5, z, 0, 8);
  }
  vitre(f, y, o - 2.4, zo, -1);
  vitre(f, y, e - 2.6, ze, 1);
}
// une pièce déjà montée, versée dans une autre
function verser(k, g, y) {
  for (const m of g.children) k.add(m.geometry.clone(), m.material, 0, y);
}
const FAB = {
  rouge: k => {
    const f = etabli(k);
    oeilleton(f, 21.5, 30, -30, 36);
    f.p(
      dk,
      [
        [27, 0],
        [24, 15],
        [-24, 15],
        [-27, 0]
      ],
      27,
      2.4
    )
      .p(
        dk,
        [
          [15, 52],
          [11, 63],
          [-11, 63],
          [-15, 52]
        ],
        15,
        2
      )
      .a(gm, 8, 12, 36, 2, 29, 12)
      .a(gm, 2.4, 13.4, 36, 2, 29, 8)
      .a(gm, 3.4, 31, 6, 14, 0, 8)
      .a(gm, 3.4, 31, 6, -14, 0, 8);
  },
  holo: k => {
    const f = etabli(k);
    f.p(
      dk,
      [
        [46, 0],
        [46, 12],
        [40, 18],
        [-38, 18],
        [-44, 10],
        [-44, 0]
      ],
      44,
      3
    );
    // capot : deux joues ajourées et un toit
    miroir(s =>
      f.p(
        dk,
        [
          [24, 14],
          [22, 60],
          [16, 64],
          [-30, 64],
          [-34, 58],
          [-34, 14]
        ],
        5,
        1.4,
        [
          [
            [14, 26],
            [13, 48],
            [-22, 48],
            [-24, 26]
          ]
        ],
        s * 25.4
      )
    );
    f.p(
      dk,
      [
        [21, 58.6],
        [18, 64.4],
        [-32, 64.4],
        [-34, 58.6]
      ],
      54,
      1.6
    )
      .a(gm, 7.5, 9, 21, 28, 27, 12)
      .a(gm, 4, 6, 8, 34, -23, 10)
      .a(gm, 4, 6, 8, 20, -23, 10)
      .a(dk, 4, 48, 5, -20, 0, 8)
      .b(py, 20, 1.6, 22, 0, 18.2, 34);
  },
  // prisme : un tube court, le verre presque au ras du bord
  x2: k => {
    const f = etabli(k);
    f.t(dk, 23.4, 37, -44, 37, 23.4, 0, 48)
      .t(gm, 24.6, 31, 24, 37, 24.6, 0, 48)
      .t(gm, 25, -36, -45, 37, 25, 0, 40)
      .p(
        tn,
        [
          [32, 0],
          [30, 17],
          [-32, 17],
          [-36, 0]
        ],
        33,
        3
      )
      .p(
        dk,
        [
          [16, 56],
          [13, 68],
          [-13, 68],
          [-18, 56]
        ],
        17,
        2.4
      )
      .a(gm, 9, 15, 37, 6, 30, 12)
      .a(gm, 4, 36, 7, 18, 0, 8)
      .a(gm, 4, 36, 7, -18, 0, 8);
    vitre(f, 37, 21, -45, -1);
    vitre(f, 37, 21.6, 37, 1);
  },
  x3: k => lunette(etabli(k), 38.5, {o: 23.5, c: 15.5, e: 21, za: -120, zo: -194, zc: 62, ze: 118, tour: -18}),
  x6: k => lunette(etabli(k), 41.5, {o: 27.5, c: 16, e: 23, za: -150, zo: -254, zc: 96, ze: 168, tour: -8}),
  vari: k => lunette(etabli(k), 40, {o: 23, c: 17, e: 22.5, za: -120, zo: -180, zc: 84, ze: 145, tour: -20, bague: 70}),
  vert: k => {
    const f = etabli(k);
    f.p(
      gm,
      [
        [27, 0],
        [25, -11],
        [-25, -11],
        [-27, 0]
      ],
      26,
      2
    ).p(
      py,
      [
        [15, -9],
        [17, -32],
        [14, -58],
        [18, -86],
        [12, -92],
        [-13, -92],
        [-18, -86],
        [-14, -58],
        [-17, -32],
        [-15, -9]
      ],
      30,
      6
    );
    for (let i = 0; i < 5; i++) f.b(dk, 31.4, 3, 24, 0, -26 - i * 12, 0);
  },
  incl: k =>
    etabli(k)
      .p(
        gm,
        [
          [56, 0],
          [54, -9],
          [-52, -9],
          [-55, 0]
        ],
        26,
        1.8
      )
      .p(
        py,
        [
          [54, -7],
          [54, -40],
          [44, -46],
          [30, -42],
          [-46, -16],
          [-52, -7]
        ],
        28,
        5
      )
      .p(
        dk,
        [
          [40, -38],
          [36, -43],
          [-30, -20],
          [-28, -15]
        ],
        20,
        1.4
      ),
  courte: k =>
    etabli(k)
      .p(
        gm,
        [
          [24, 0],
          [22, -11],
          [-22, -11],
          [-24, 0]
        ],
        26,
        2
      )
      .p(
        py,
        [
          [16, -9],
          [19, -30],
          [16, -54],
          [-16, -54],
          [-20, -30],
          [-16, -9]
        ],
        31,
        6
      )
      .p(
        tn,
        [
          [18, -52],
          [16, -60],
          [-16, -60],
          [-18, -52]
        ],
        33,
        2
      ),
  bipied: k =>
    etabli(k).p(
      gm,
      [
        [18, 0],
        [18, -16],
        [-18, -18],
        [-18, 0]
      ],
      37,
      3
    ),
  lrouge: (k, id) => {
    const L = LASM[id] || (LASM[id] = new T.MeshBasicMaterial({color: C(PIECES[id].col), toneMapped: false}));
    const f = etabli(k);
    f.p(
      py,
      [
        [32, -11],
        [32, 9],
        [27, 13],
        [-28, 13],
        [-33, 8],
        [-33, -11]
      ],
      24,
      3
    )
      .p(
        dk,
        [
          [20, 11],
          [18, 17],
          [-8, 17],
          [-10, 11]
        ],
        18,
        2
      )
      .t(dk, 7.6, -30, -40, 1, 7.6, -4, 12)
      .t(dk, 5, -30, -37, 1, 5, 7, 10)
      .a(gm, 2.4, 25.4, -4, 22, 0, 8)
      .a(gm, 2.4, 25.4, -4, -22, 0, 8);
    k.add(new T.SphereGeometry(0.0048, 10, 8), L, -0.004, 0.001, -0.039).add(bloc(0.008, 0.004, 0.012), L, 0, 0.0175, 0.006);
  },
  sil: k => {
    const f = etabli(k);
    f.t(dk, 20.5, 0, -168, 0, 20.5, 0, 20).t(gm, 17, 4, -6, 0, 17, 0, 16);
    for (const z of [-14, -64, -114, -156]) f.t(gm, 21.6, z, z - 7, 0, 21.6, 0, 20);
    // cannelures
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2;
      for (const z of [-42, -92, -138]) f.b(gm, 4, 1.8, 26, cos(a) * 20.4, sin(a) * 20.4, z, 0, 0, a + PI / 2);
    }
    f.t(py, 6.4, -164, -169, 0, 6.4, 0, 12);
  },
  comp: k => {
    const f = etabli(k);
    frein(f, gm, 19, 0, -52, 0, 3);
    f.b(dk, 11, 8, 40, 0, 18, -26).t(dk, 20, 1, -7, 0, 20, 0, 18);
  },
  grand: k => verser(k, chargeurDe(py, dk, 210, 62, 0.4, 25), 0.108),
  rapide: k => {
    verser(k, chargeurDe(py, tn, 150, 62, 0.3, 25), 0.073);
    k.add(
      profil(
        [
          [4, -78],
          [6, -108],
          [-40, -104],
          [-38, -72]
        ],
        9,
        2,
        [
          [
            [-2, -84],
            [-1, -100],
            [-32, -97],
            [-31, -80]
          ]
        ]
      ),
      tn
    );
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
  if (p.scope) {
    const ln = new T.Mesh(new T.CircleGeometry(p.rv, 64), oculM);
    ln.position.set(0, p.cy, p.lz);
    ln.renderOrder = 5;
    ln.userData.nu = 1;
    g.add(ln);
  } else if (p.s === 'vis') {
    const lr = id === 'holo' ? new T.PlaneGeometry(0.046, 0.044) : new T.CircleGeometry(0.0208, 26),
      ln = new T.Mesh(lr, HOLO),
      q = id === 'holo' ? [dotM, 2.5] : [ptM, 0.95],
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
  Object.assign(w, {zoom: B.zoom, scope: 0, osc: 1, zooms: null, ads: B.ads, mag: B.mag, rt: B.rt, vel: B.vel, sil: B.sil});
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
      w.osc = p.osc || 1;
      if (p.zooms) {
        w.zooms = p.zooms;
        w.zoom = p.zooms[w.zi || 0];
      }
      const q = reduit(i),
        z = m.vis[1];
      g.sy = m.vis[0] + p.cy * q;
      // à l'oculaire, l'œil est à sept centimètres ; au bout des bras, un pistolet reste plus loin
      const re = w.pis ? 0.17 : 0.074;
      g.sz = p.scope ? -re - (z + p.lz * q) : w.pis ? B.sz : -0.36 - (z + p.lz);
      if (p.scope) {
        w.ocu = V(0, g.sy, z + p.lz * q);
        w.ocu.r = p.rv * q;
        w.ocu.f = w.ocu.r / re / tan((vc.fov * deg) / 2);
      }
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
