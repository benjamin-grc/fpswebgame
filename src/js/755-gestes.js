/* ---------- les gestes : recharger, armer, changer d'arme, vérifier, lancer, soigner ---------- */
// Un geste est une partition : des pistes de points [instant de 0 à 1, valeurs…], jouées ensemble.
//   arme : [x, y, z, tangage, lacet, roulis] ; mag : le chargeur [x, y, z, tangage, roulis] ; cul : recul de la culasse ;
//   lvr : recul du levier d'armement ; cap : ouverture du couvercle ; bar : bascule des canons ou du barillet ;
//   G, D : les mains [instant, où, prise, décalage] ; bruits : [instant, ce qui se passe]
// Les pistes passent par leurs points sans jamais s'arrêter dessus : c'est ce qui rend le mouvement coulé.
const PENTES = new WeakMap();
function courbe(t, k) {
  const n = k.length,
    m = k[0].length - 1;
  if (t <= k[0][0]) return k[0].slice(1);
  if (t >= k[n - 1][0]) return k[n - 1].slice(1);
  let P = PENTES.get(k);
  if (!P) {
    // pente en chaque point : nulle aux extrêmes et aux bouts, sinon la moyenne des deux côtés, sans dépasser
    P = k.map((q, i) =>
      Array.from({length: m}, (_, j) => {
        if (!i || i === n - 1) return 0;
        const a = k[i - 1],
          b = k[i + 1],
          u = (q[j + 1] - a[j + 1]) / (q[0] - a[0] || 1e-6),
          v = (b[j + 1] - q[j + 1]) / (b[0] - q[0] || 1e-6);
        return u * v <= 0 ? 0 : (2 * u * v) / (u + v);
      })
    );
    PENTES.set(k, P);
  }
  let i = 1;
  while (t > k[i][0]) i++;
  const a = k[i - 1],
    b = k[i],
    h = b[0] - a[0] || 1e-6,
    s = (t - a[0]) / h,
    s2 = s * s,
    s3 = s2 * s,
    r = [];
  for (let j = 0; j < m; j++)
    r.push((2 * s3 - 3 * s2 + 1) * a[j + 1] + (s3 - 2 * s2 + s) * h * P[i - 1][j] + (3 * s2 - 2 * s3) * b[j + 1] + (s3 - s2) * h * P[i][j]);
  return r;
}
// la main gauche sur la crosse du pistolet éclairant : le reflet exact de la main droite sur une poignée.
// Le pistolet suit la main (placerTenus) ; ici, on dit où il pointe et on en déduit la main
const FUSEE_D = [0.16, -0.2, -1],
  FUSEE_N = [1, 0.05, 0.12];
function viserCiel(p, haut) {
  const q = new T.Quaternion().setFromEuler(new T.Euler(haut, -0.12, 0.06, 'YXZ')),
    t = l =>
      V(...l)
        .applyQuaternion(q)
        .toArray();
  return ['corps', p, t(FUSEE_D), t(FUSEE_N)];
}
/* où vont les mains. Chaque lieu : [ce qui le porte, creux de la paume, direction des doigts, direction de la paume] */
// porteurs : arme, mag, cul (culasse), lvr (levier), corps (le joueur, sans l'arme)
const LIEUX = {
  // au repos, à droite : la poignée
  crosse: w => [
    'arme',
    [w.R0.x + 0.021, w.R0.y + 0.004 - (w.lv || 0) * 0.05, w.R0.z + 0.012 - (w.lv || 0) * 0.055],
    [-0.16, w.lv ? -0.2 - w.lv * 0.7 : -0.2, -1],
    [-1, 0.05, 0.12]
  ],
  // au repos, à gauche, selon l'arme et sa poignée avant
  repos: w => {
    const {x, y, z} = w.L0,
      ou = w.pump && !w.lev ? 'cul' : 'arme',
      p = w.at && w.at.poi;
    if (w.pis && !w.g.lvr) return ['arme', [-0.026, w.R0.y - 0.012, w.R0.z - 0.022], [0.5, -0.12, -0.86], [0.88, 0.02, 0.48]];
    if (w.make === gVX) return ['arme', [-0.017, y - 0.004, z + 0.004], [0.1, -0.1, -1], [1, 0, 0.05]];
    if (p === 'vert' || p === 'courte') return [ou, [-0.019, y + 0.002, z + 0.004], [0.12, -0.04, -1], [1, 0, 0.05]];
    return [
      w.brk ? 'mag' : ou,
      w.brk ? [-0.006, -0.03, -0.135] : [x - 0.002, p ? y + 0.006 : w.g.bas, z],
      [0.72, 0.14, -0.68],
      [0.3, 0.95, 0.08]
    ];
  },
  // le bas du chargeur, tenu par l'arrière et par la gauche
  mag: w => ['mag', [-0.018, w.g.prise ?? -0.115, 0.012], [0.34, 0.16, -0.93], [0.92, 0.2, 0.34]],
  // la poche, à la ceinture, hors de vue
  poche: () => ['corps', [-0.2, -0.46, -0.24], [0.1, -0.7, -0.7], [1, -0.1, 0.1]],
  pocheD: () => ['corps', [0.24, -0.46, -0.2], [-0.1, -0.7, -0.7], [-1, -0.1, 0.1]],
  // l'arrêtoir de culasse, sur le flanc gauche
  arret: () => ['arme', [-0.036, 0.002, -0.066], [0.24, 0.42, -0.87], [0.96, 0, 0.28]],
  // un levier d'armement : au-dessus et à l'arrière ; sur l'avant gauche ; dessus
  tireur: () => ['lvr', [-0.012, 0.088, 0.092], [0.78, -0.3, -0.55], [0.1, -0.9, -0.42]],
  claque: () => ['lvr', [-0.062, 0.066, -0.196], [0.75, 0.3, -0.6], [0.55, -0.82, 0.1]],
  bouton: w => ['lvr', [-0.022, w.make === gBP ? 0.098 : 0.09, w.make === gBP ? -0.02 : -0.026], [0.75, -0.2, -0.62], [0.12, -0.96, -0.2]],
  // la glissière d'un pistolet, pincée par-dessus
  glissiere: w => ['cul', [-0.012, w.g.sy + 0.008, -0.026], [0.66, -0.1, -0.74], [0.2, -0.97, 0.05]],
  // le levier de culasse, à droite, pour la main droite
  levier: w => ['cul', [w.g.ej.x + 0.03, w.g.ej.y + 0.012, w.g.levZ ?? -0.075], [-0.62, 0.12, -0.78], [-0.42, -0.9, 0]],
  // la boule du verrou
  verrou: () => ['cul', [0.078, 0.03, 0.098], [-0.5, 0.02, -0.86], [-0.42, -0.86, -0.28]],
  // la fenêtre de chargement, sous l'arme : une cartouche au bout des doigts
  fente: w => [
    'arme',
    w.lev ? [0.056, 0.014, -0.022] : [-0.012, -0.066, -0.03],
    w.lev ? [-0.86, -0.1, -0.5] : [0.3, 0.72, -0.62],
    w.lev ? [-0.4, 0.2, 0.9] : [0.6, 0.35, 0.72]
  ],
  // le barillet ouvert, et la baguette qui chasse les douilles
  barillet: () => ['mag', [-0.026, -0.004, 0.045], [0.62, 0.02, -0.78], [0.6, 0.1, -0.79]],
  baguette: () => ['mag', [-0.03, 0.0, -0.075], [0.5, 0.2, 0.84], [0.86, 0.1, 0.5]],
  // deux cartouches devant les canons ouverts
  canons: () => ['mag', [-0.0561, 0.0494, 0.0735], [0.8, 0, -0.6], [0.35, -0.8, -0.3]],
  // le couvercle de la mitrailleuse, puis sa caisse
  couvercle: () => ['cap', [-0.03, 0.026, -0.16], [0.86, 0.05, -0.5], [0.2, -0.97, 0]],
  // les mains nues : la garde, et le bout du coup
  gardeD: () => ['arme', [0.13, -0.015, 0.02], [-0.35, 0.3, -0.89], [-0.85, -0.35, 0.3]],
  gardeG: () => ['arme', [-0.13, -0.01, -0.06], [0.35, 0.3, -0.89], [0.85, -0.35, 0.3]],
  coupD: () => ['arme', [0.03, 0.09, -0.36], [-0.1, 0.05, -1], [-0.35, -0.94, 0]],
  coupG: () => ['arme', [-0.03, 0.09, -0.38], [0.1, 0.05, -1], [0.35, -0.94, 0]],
  // le bras armé pour lancer, le lâcher, la suite du mouvement
  arme_: () => ['corps', [-0.25, 0.06, -0.3], [-0.05, 0.85, 0.5], [0.35, -0.3, -0.88]],
  lache: () => ['corps', [-0.1, 0.02, -0.62], [0.12, 0.5, -0.86], [0.2, -0.86, -0.47]],
  suite: () => ['corps', [-0.02, -0.3, -0.62], [0.3, -0.5, -0.8], [0.3, -0.8, 0.5]],
  // le pistolet éclairant, bras gauche tendu vers le ciel ; puis le coup qui le relève
  leve: () => viserCiel([-0.15, -0.11, -0.43], 0.3),
  cabre: () => viserCiel([-0.15, -0.06, -0.37], 0.72),
  // l'injecteur : devant soi, puis contre l'avant-bras
  montre: () => ['corps', [-0.05, -0.13, -0.46], [0.75, 0.25, -0.6], [0.35, 0.1, 0.93]],
  pique: () => ['corps', [0.02, -0.135, -0.45], [0.82, -0.1, -0.55], [0.3, -0.93, 0.2]],
  brasD: () => ['corps', [0.12, -0.205, -0.56], [-0.72, 0.34, -0.6], [0.15, 0.85, 0.5]]
};
// « ^ » devant un lieu : là où la main lâche la pièce tirée à fond, qui repart sans elle
const TIRE = {levier: 0.055, glissiere: 0.045, tireur: 0.062, bouton: 0.062};
const lieu_ = {q: new T.Quaternion(), e: new T.Euler(), O: new Map()};
// position et orientation d'un lieu, dans le repère du joueur
function trouver(w, nom, dec) {
  const lache = nom[0] === '^' ? nom.slice(1) : '',
    [ou, p, d, n] = LIEUX[lache || nom](w),
    cle = d + '/' + n;
  let q = lieu_.O.get(cle);
  if (!q) lieu_.O.set(cle, (q = orienter(d, n)));
  const r = {p: V(...p), q: q.clone()},
    g = w.g,
    o = {mag: g.mag, cul: g.bolt, lvr: g.lvr || g.bolt, cap: g.cap}[ou];
  if (dec) r.p.add(_v.set(...dec));
  // l'échelle du chargeur agrandi ne compte pas : la main reste à sa taille
  if (lache) r.p.z += lache === 'bouton' && w.make === gVX ? 0.055 : TIRE[lache];
  else if (o) {
    r.p.applyQuaternion(o.quaternion).add(o.position);
    // la boule du verrou tourne dans la main sans l'entraîner
    if (nom !== 'verrou') r.q.premultiply(o.quaternion);
  }
  if (ou !== 'corps') {
    r.p.applyQuaternion(g.quaternion).add(g.position);
    r.q.premultiply(g.quaternion);
  }
  return r;
}
// au repos, la prise dépend de l'arme ; ailleurs, la partition la donne
const prise_ = (w, k) => PRISES[k[1] === 'repos' ? priseRepos(w) : k[2]];
// où en est une main sur sa piste : elle quitte un lieu en douceur et arrive de même, en s'écartant un peu au passage
function suivre(w, k, t, cote) {
  let i = 1;
  while (i < k.length - 1 && t > k[i][0]) i++;
  const a = k[i - 1],
    b = k[i] || a,
    s = clamp((t - a[0]) / (b[0] - a[0] || 1), 0, 1),
    e = s * s * s * (s * (6 * s - 15) + 10) * 0.55 + ss(s) * 0.45,
    A_ = trouver(w, a[1], a[3]),
    B = trouver(w, b[1], b[3]),
    ec = a[1] === b[1] ? 0 : min(0.05, A_.p.distanceTo(B.p) * 0.16) * sin(PI * e);
  A_.p.lerp(B.p, e);
  A_.p.x += cote * 0.5 * ec;
  A_.p.z += ec;
  A_.q.slerp(B.q, e);
  return {p: A_.p, q: A_.q, prise: melangePrise(prise_(w, a), prise_(w, b), e)};
}
/* les partitions du rechargement. e : chargeur vide, il faut aussi armer ; n : cartouches à mettre une par une */
const RIEN = [0, 0, 0, 0, 0, 0],
  SORT = [
    [0.185, 0, 0, 0, 0, 0],
    [0.245, 0, -0.07, 0.006, 0.06, 0],
    [0.34, -0.1, -0.34, 0.12, 0.5, 0.35],
    [0.4, -0.12, -0.4, 0.14, 0.55, 0.4]
  ];
// la même partition, à un autre rythme
function etirer(f, r) {
  for (const k in f)
    if (k === 'plein') f[k] = r(f[k]);
    else if (Array.isArray(f[k])) f[k] = f[k].map(([t, ...q]) => [r(t), ...q]);
  return f;
}
const PARTITIONS = {
  // chargeur devant la détente : on bascule l'arme, on tire l'ancien, on enfonce le neuf d'une paume
  mag: (w, e) =>
    etirer(PARTITIONS.chargeur(w, e), t => (t < 0.245 ? t : t < 0.6 ? 0.245 + (t - 0.245) * 0.845 : 0.545 + (t - 0.6) * 1.1375)),
  chargeur(w, e) {
    const cote = w.g.cote, // levier à droite, tiré par la main droite
      bas = w.g.bascule, // chargeur qu'on accroche par l'avant avant de le redresser
      f = {
        arme: [
          [0, ...RIEN],
          [0.13, -0.035, 0.055, 0.045, 0.16, 0.2, -0.44],
          [0.2, -0.042, 0.078, 0.05, 0.2, 0.22, -0.52],
          [0.4, -0.046, 0.1, 0.055, 0.24, 0.24, -0.55],
          [0.545, -0.042, 0.09, 0.05, 0.2, 0.22, -0.48],
          [0.6, -0.038, 0.112, 0.044, 0.26, 0.18, -0.42],
          ...(e
            ? cote || w.bolt
              ? [
                  [0.68, -0.03, 0.035, 0.05, 0.1, 0.02, 0.1],
                  [0.76, -0.03, 0.03, w.bolt ? -0.05 : 0.02, 0.06, -0.06, 0.34],
                  [0.82, -0.028, 0.03, w.bolt ? -0.03 : 0.045, 0.1, -0.06, 0.36],
                  [0.87, -0.02, 0.02, 0.03, 0.03, -0.02, 0.2],
                  [1, ...RIEN]
                ]
              : [
                  [0.68, -0.036, 0.058, 0.05, 0.14, 0.2, -0.4],
                  [0.77, -0.03, w.g.arret ? 0.05 : 0.02, w.g.arret ? 0.05 : -0.1, 0.12, 0.12, -0.28],
                  [0.83, -0.02, w.g.arret ? 0.03 : 0.01, w.g.arret ? 0.05 : -0.085, 0.1, 0.06, -0.16],
                  [1, ...RIEN]
                ]
            : [
                [0.67, -0.034, 0.05, 0.045, 0.14, 0.16, -0.34],
                [0.85, -0.008, 0.008, 0.01, 0.03, 0.02, 0.03],
                [1, ...RIEN]
              ])
        ],
        mag: [
          ...SORT.map(l => [...l]),
          [0.41, -0.12, -0.4, 0.14, 0.5, 0.4],
          ...(bas
            ? [
                [0.535, -0.004, -0.06, -0.03, 0.52, 0],
                [0.565, 0, -0.034, -0.03, 0.42, 0],
                [0.605, 0, 0, 0, 0, 0]
              ]
            : [
                [0.525, -0.004, -0.105, 0.004, 0.08, 0.04],
                [0.56, 0, -0.082, 0, 0, 0],
                [0.6, 0, 0, 0, 0, 0]
              ])
        ],
        G: [
          [0, 'repos', 'garde'],
          [0.13, 'mag', 'souple', [-0.012, 0, 0.004]],
          [0.175, 'mag', 'chargeur'],
          [0.61, 'mag', 'chargeur']
        ],
        D: [
          [0, 'crosse', 'crosse'],
          [1, 'crosse', 'crosse']
        ],
        bruits: [
          [0.19, 'sort'],
          [0.595, 'entre']
        ],
        plein: 0.6
      };
    if (bas) f.mag[1] = [0.245, 0, -0.045, -0.03, 0.45, 0];
    // chargeur derrière la poignée : on tend l'arme et on la couche, pour voir ce qu'on fait
    if (w.make === gBP)
      f.arme.splice(
        1,
        5,
        [0.14, -0.1, 0.13, -0.12, 0.04, 0.3, -0.42],
        [0.2, -0.12, 0.165, -0.14, 0.06, 0.36, -0.5],
        [0.4, -0.125, 0.18, -0.14, 0.08, 0.38, -0.54],
        [0.545, -0.12, 0.165, -0.14, 0.05, 0.36, -0.48],
        [0.6, -0.11, 0.195, -0.14, 0.1, 0.32, -0.42]
      );
    if (!e) {
      f.G.push([0.68, 'mag', 'chargeur'], [0.86, 'repos', 'garde']);
      return f;
    }
    if (cote) {
      // la main gauche soutient l'arme par le chargeur pendant que la droite arme
      f.G.push([0.85, 'mag', 'chargeur'], [0.97, 'repos', 'garde']);
      f.D = [
        [0, 'crosse', 'crosse'],
        [0.625, 'crosse', 'crosse'],
        [0.735, 'levier', 'crochet'],
        [0.834, 'levier', 'crochet'],
        [0.835, '^levier', 'crochet'],
        [0.865, '^levier', 'ouverte', [0.02, 0.016, 0.02]],
        [0.96, 'crosse', 'crosse']
      ];
      f.cul = [
        [0.75, 0],
        [0.8, 0.052],
        [0.835, 0.055],
        [0.855, 0]
      ];
      f.bruits.push([0.79, 'tire'], [0.853, 'culasse']);
    } else if (w.g.claque) {
      // levier déjà bloqué en arrière : une claque le libère
      f.lvr = [
        [0, 0],
        [0.06, 0.055],
        [0.795, 0.055],
        [0.815, 0]
      ];
      f.G.push(
        [0.63, 'mag', 'chargeur'],
        [0.735, 'claque', 'ouverte', [-0.02, 0.07, 0]],
        [0.795, 'claque', 'ouverte'],
        [0.835, 'claque', 'souple', [0.02, -0.04, 0]],
        [0.97, 'repos', 'garde']
      );
      f.bruits.push([0.8, 'culasse']);
    } else if (w.g.arret) {
      // la culasse est retenue par un cran, à gauche : une tape le libère
      f.G.push(
        [0.63, 'mag', 'chargeur'],
        [0.735, 'arret', 'ouverte', [-0.05, -0.01, 0.01]],
        [0.785, 'arret', 'ouverte'],
        [0.82, 'arret', 'ouverte', [-0.03, -0.01, 0.01]],
        [0.96, 'repos', 'garde']
      );
      f.bruits.push([0.78, 'culasse']);
    } else if (w.g.lvr) {
      // levier tiré en arrière par la main gauche, puis lâché
      const o = w.make === gBP ? 'bouton' : 'tireur';
      f.lvr = [
        [0.755, 0],
        [0.82, 0.062],
        [0.84, 0.062],
        [0.862, 0]
      ];
      f.G.push(
        [0.63, 'mag', 'chargeur'],
        [0.745, o, 'crochet'],
        [0.839, o, 'crochet'],
        [0.84, '^' + o, 'crochet'],
        [0.87, '^' + o, 'souple', [-0.01, 0.02, 0.02]],
        [0.98, 'repos', 'garde']
      );
      f.bruits.push([0.8, 'tire'], [0.86, 'culasse']);
    } else {
      // fusil à verrou : la droite manœuvre la culasse
      f.tour = [
        [0.7, 0],
        [0.75, 1],
        [0.86, 1],
        [0.905, 0]
      ];
      f.cul = [
        [0.75, 0],
        [0.795, 0.085],
        [0.815, 0.085],
        [0.865, 0]
      ];
      f.G.push([0.68, 'mag', 'chargeur'], [0.84, 'repos', 'garde']);
      f.D = [
        [0, 'crosse', 'crosse'],
        [0.6, 'crosse', 'crosse'],
        [0.7, 'verrou', 'pince'],
        [0.91, 'verrou', 'pince'],
        [0.985, 'crosse', 'crosse']
      ];
      f.bruits.push([0.79, 'tire'], [0.865, 'culasse']);
    }
    return f;
  },
  // pistolets : le chargeur tombe tout seul, un neuf monte de la ceinture, puis la glissière
  poing: (w, e) =>
    etirer(PARTITIONS.pistolet(w, e), t => (t < 0.18 ? t : t < 0.615 ? 0.18 + (t - 0.18) * 0.8 : 0.528 + ((t - 0.615) * 0.472) / 0.385)),
  pistolet(w, e) {
    const f = {
      arme: [
        [0, ...RIEN],
        [0.14, -0.022, 0.045, 0.03, 0.34, 0.3, -0.26],
        [0.3, -0.026, 0.055, 0.035, 0.42, 0.34, -0.34],
        [0.55, -0.024, 0.05, 0.035, 0.38, 0.3, -0.3],
        [0.62, -0.02, 0.078, 0.03, 0.46, 0.26, -0.26],
        ...(e
          ? [
              [0.7, -0.03, 0.035, -0.05, 0.2, 0.22, -0.1],
              [0.82, -0.036, 0.03, -0.035, 0.2, 0.26, 0.06],
              [0.87, -0.026, 0.024, -0.06, 0.06, 0.12, 0.04]
            ]
          : [[0.72, -0.012, 0.034, 0.02, 0.16, 0.12, -0.1]]),
        [1, ...RIEN]
      ],
      mag: [
        [0.15, 0, 0, 0, 0, 0],
        [0.2, 0, -0.08, 0.016, 0, 0],
        [0.3, -0.02, -0.4, 0.09, 0.3, 0.2],
        [0.34, -0.1, -0.42, 0.1, 0.4, 0.2],
        [0.53, -0.004, -0.125, 0.028, 0.05, 0.04],
        [0.57, 0, -0.098, 0.02, 0, 0],
        [0.615, 0, 0, 0, 0, 0]
      ],
      G: [
        [0, 'repos', 'appui'],
        [0.22, 'poche', 'souple'],
        [0.33, 'poche', 'chargeur'],
        [0.44, 'mag', 'chargeur'],
        [0.62, 'mag', 'chargeur'],
        [0.67, 'mag', 'ouverte', [-0.012, -0.03, 0.012]]
      ],
      D: [
        [0, 'crosse', 'crosse'],
        [1, 'crosse', 'crosse']
      ],
      bruits: [
        [0.15, 'sort'],
        [0.608, 'entre']
      ],
      plein: 0.61
    };
    if (w.make === gVX) {
      f.G[0][2] = 'poing';
      if (e) {
        f.lvr = [
          [0.78, 0],
          [0.835, 0.055],
          [0.855, 0.055],
          [0.875, 0]
        ];
        f.G.push(
          [0.765, 'bouton', 'crochet'],
          [0.854, 'bouton', 'crochet'],
          [0.855, '^bouton', 'crochet'],
          [0.885, '^bouton', 'souple', [0, 0.02, 0.02]],
          [1, 'repos', 'poing']
        );
      } else f.G.push([0.86, 'repos', 'poing']);
    } else if (e) {
      f.cul = [
        [0, 0.034],
        [0.78, 0.034],
        [0.825, 0.045],
        [0.85, 0.045],
        [0.87, 0]
      ];
      f.G.push(
        [0.765, 'glissiere', 'crochet'],
        [0.849, 'glissiere', 'crochet'],
        [0.85, '^glissiere', 'crochet'],
        [0.88, '^glissiere', 'souple', [-0.01, 0.02, 0.02]],
        [1, 'repos', 'appui']
      );
    } else f.G.push([0.86, 'repos', 'appui']);
    if (e) f.bruits.push([0.82, 'tire'], [0.87, 'culasse']);
    return f;
  },
  // mitrailleuse : on ouvre le couvercle, on change la caisse, on referme, on arme
  bande(w, e) {
    const f = {
      arme: [
        [0, ...RIEN],
        [0.07, -0.04, 0.03, 0.05, 0.1, 0.16, -0.26],
        [0.2, -0.05, 0.02, 0.055, 0.06, 0.2, -0.3],
        [0.34, -0.052, 0.05, 0.06, 0.16, 0.22, -0.42],
        [0.52, -0.052, 0.04, 0.06, 0.14, 0.22, -0.4],
        [0.58, -0.05, 0.062, 0.055, 0.18, 0.2, -0.36],
        [0.72, -0.045, 0.02, 0.055, 0.05, 0.17, -0.26],
        [0.765, -0.042, 0.002, 0.06, 0.02, 0.15, -0.2],
        [0.86, -0.025, 0.02, 0.05, 0.06, -0.02, 0.14],
        [0.9, -0.02, 0.015, 0.07, 0.08, -0.02, 0.14],
        [1, ...RIEN]
      ],
      cap: [
        [0.09, 0],
        [0.17, 1.15],
        [0.21, 1.05],
        [0.7, 1.05],
        [0.765, 0]
      ],
      mag: [
        [0.27, 0, 0, 0, 0, 0],
        [0.31, 0, -0.05, 0, 0, 0],
        [0.4, -0.16, -0.36, 0.08, 0.2, 0.3],
        [0.43, -0.16, -0.4, 0.08, 0.2, 0.3],
        [0.53, -0.012, -0.06, 0, 0, 0.05],
        [0.57, 0, 0, 0, 0, 0]
      ],
      G: [
        [0, 'repos', 'garde'],
        [0.08, 'couvercle', 'souple'],
        [0.17, 'couvercle', 'crochet'],
        [0.26, 'mag', 'chargeur'],
        [0.58, 'mag', 'chargeur'],
        [0.69, 'couvercle', 'ouverte', [0, 0.02, 0]],
        [0.77, 'couvercle', 'ouverte'],
        [0.93, 'repos', 'garde']
      ],
      D: [
        [0, 'crosse', 'crosse'],
        [0.78, 'crosse', 'crosse'],
        [0.85, 'levier', 'crochet'],
        [0.905, 'levier', 'crochet'],
        [0.99, 'crosse', 'crosse']
      ],
      cul: [
        [0.855, 0],
        [0.885, 0.06],
        [0.9, 0.06],
        [0.915, 0]
      ],
      bruits: [
        [0.1, 'clic'],
        [0.28, 'sort'],
        [0.565, 'entre'],
        [0.76, 'entre'],
        [0.88, 'tire'],
        [0.912, 'culasse']
      ],
      plein: 0.77
    };
    if (!e) {
      f.D = [
        [0, 'crosse', 'crosse'],
        [1, 'crosse', 'crosse']
      ];
      delete f.cul;
      f.bruits.length = 4;
      f.arme.splice(8, 2);
    }
    return f;
  },
  // revolver : le barillet s'ouvre à gauche, une claque chasse les douilles, un chargeur rond remet tout
  barillet() {
    return {
      arme: [
        [0, ...RIEN],
        [0.13, -0.03, 0.035, 0.03, 0.2, 0.3, -0.3],
        [0.24, -0.035, 0.06, 0.03, 0.95, 0.35, -0.42],
        [0.32, -0.035, 0.05, 0.03, 0.9, 0.35, -0.4],
        [0.46, -0.04, 0.03, 0.045, -0.12, 0.34, -0.36],
        [0.66, -0.04, 0.028, 0.045, -0.08, 0.34, -0.34],
        [0.71, -0.036, 0.018, 0.045, -0.12, 0.3, -0.3],
        [0.85, -0.02, 0.03, 0.03, 0.16, 0.12, 0.12],
        [1, ...RIEN]
      ],
      bar: [
        [0.12, 0],
        [0.19, 1],
        [0.78, 1],
        [0.84, 0]
      ],
      tiges: [
        [0.24, 0],
        [0.27, 1],
        [0.31, 0]
      ],
      G: [
        [0, 'repos', 'appui'],
        [0.13, 'barillet', 'souple', [-0.02, 0, 0]],
        [0.22, 'baguette', 'ouverte', [-0.01, 0, -0.03]],
        [0.265, 'baguette', 'ouverte', [0, 0, 0.012]],
        [0.33, 'baguette', 'souple', [-0.04, -0.05, 0]],
        [0.44, 'poche', 'pince'],
        [0.5, 'poche', 'pince'],
        [0.63, 'barillet', 'pince', [0, 0, 0.03]],
        [0.69, 'barillet', 'pince', [0, 0, 0.006]],
        [0.75, 'barillet', 'ouverte', [-0.03, 0, 0.03]],
        [0.8, 'barillet', 'ouverte', [-0.012, 0, 0]],
        [0.96, 'repos', 'appui']
      ],
      D: [
        [0, 'crosse', 'crosse'],
        [1, 'crosse', 'crosse']
      ],
      rapide: [0.5, 0.72],
      bruits: [
        [0.14, 'clic'],
        [0.265, 'douilles'],
        [0.68, 'entre'],
        [0.835, 'culasse']
      ],
      plein: 0.7
    };
  },
  // canons basculés : les douilles sautent, deux cartouches, un coup de poignet referme
  bascule() {
    return {
      arme: [
        [0, ...RIEN],
        [0.12, -0.03, 0.035, 0.03, 0.12, 0.22, -0.12],
        [0.2, -0.035, 0.035, 0.05, 0.42, 0.28, -0.2],
        [0.34, -0.038, 0.03, 0.06, 0.36, 0.3, -0.22],
        [0.7, -0.038, 0.026, 0.06, 0.34, 0.3, -0.2],
        [0.77, -0.03, 0.008, 0.05, 0.22, 0.22, -0.12],
        [0.83, -0.016, 0.06, 0.02, 0.2, 0.08, 0.04],
        [1, ...RIEN]
      ],
      bar: [
        [0.1, 0],
        [0.19, 1.08],
        [0.24, 0.98],
        [0.76, 1],
        [0.835, 0]
      ],
      G: [
        [0, 'repos', 'garde'],
        [0.24, 'repos', 'garde'],
        [0.38, 'poche', 'pince'],
        [0.44, 'poche', 'pince'],
        [0.57, 'canons', 'pince', [0, 0.006, 0.04]],
        [0.65, 'canons', 'pince', [0, 0, -0.026]],
        [0.69, 'canons', 'ouverte', [-0.02, -0.01, 0.04]],
        [0.82, 'repos', 'garde']
      ],
      D: [
        [0, 'crosse', 'crosse'],
        [1, 'crosse', 'crosse']
      ],
      deux: [0.44, 0.66],
      bruits: [
        [0.12, 'clic'],
        [0.19, 'douilles'],
        [0.64, 'entre'],
        [0.83, 'culasse']
      ],
      plein: 0.66
    };
  }
};
// cartouche par cartouche : la durée dépend de ce qui manque ; tirer interrompt et referme aussitôt
function cartouches(w, e, n) {
  const a = 0.5,
    p = w.lev ? 0.4 : 0.46,
    z = e ? 0.95 : 0.42,
    D = a + n * p + z,
    t = s => s / D,
    o = w.lev ? 1 : -1,
    main = w.lev ? 'D' : 'G',
    r = w.lev ? 'crosse' : 'repos',
    pr = w.lev ? 'crosse' : 'garde',
    po = w.lev ? 'pocheD' : 'poche',
    P = w.lev ? [-0.045, 0.07, 0.045, 0.1, -0.1, 0.62] : [-0.03, 0.085, 0.045, 0.24, 0.2, -0.62],
    f = {
      duree: D,
      arme: [
        [0, ...RIEN],
        [t(a * 0.9), ...P]
      ],
      G: [
        [0, 'repos', 'garde'],
        [1, 'repos', 'garde']
      ],
      D: [
        [0, 'crosse', 'crosse'],
        [1, 'crosse', 'crosse']
      ],
      bruits: [],
      un: [],
      fin: t(a + n * p),
      z,
      cart: []
    },
    m = [
      [0, r, pr],
      [t(a * 0.9), po, 'pince', [0, 0.16, -0.06]]
    ];
  for (let i = 0; i < n; i++) {
    const s = a + i * p;
    m.push([t(s + p * 0.05), po, 'pince', [0, 0.2, -0.08]]);
    m.push([t(s + p * 0.42), 'fente', 'pince', [o * 0.006, -0.03, 0.02]]);
    m.push([t(s + p * 0.66), 'fente', 'pince', [0, 0.006, -0.028]]);
    // l'arme encaisse chaque cartouche
    const q = [...P];
    q[1] += 0.013;
    q[3] += 0.045;
    f.arme.push([t(s + p * 0.5), ...P], [t(s + p * 0.68), ...q]);
    f.un.push(t(s + p * 0.64));
    f.cart.push([t(s), t(s + p * 0.66)]);
  }
  f.arme.push([t(a + n * p), ...P]);
  if (e && !w.lev) {
    f.arme.push([t(D - 0.62), -0.012, 0.03, 0.03, 0.1, 0.06, -0.1], [t(D - 0.38), -0.012, 0.022, 0.055, 0.12, 0.05, -0.08]);
    f.cul = [
      [t(D - 0.55), 0],
      [t(D - 0.4), 0.085],
      [t(D - 0.34), 0.085],
      [t(D - 0.2), 0]
    ];
    f.bruits.push([t(D - 0.44), 'pompe1'], [t(D - 0.21), 'pompe2']);
    m.push([t(D - 0.64), 'repos', 'garde'], [1, 'repos', 'garde']);
  } else if (e) {
    f.lev = [
      [t(D - 0.55), 0],
      [t(D - 0.38), 1],
      [t(D - 0.32), 1],
      [t(D - 0.16), 0]
    ];
    f.arme.push([t(D - 0.6), 0, 0.02, 0.02, 0.1, 0.04, 0.1], [t(D - 0.35), 0, 0.02, 0.03, 0.2, 0.04, 0.1]);
    f.bruits.push([t(D - 0.42), 'pompe1'], [t(D - 0.17), 'pompe2']);
    m.push([t(D - 0.6), 'crosse', 'crosse'], [1, 'crosse', 'crosse']);
  } else m.push([t(D - 0.06), r, pr]);
  f.arme.push([1, ...RIEN]);
  f[main] = m;
  return f;
}

/* ---------- mise en scène, à chaque image ---------- */
// la partition du rechargement qui commence, et combien de temps elle dure
function partition(w, e, n) {
  const t = w.rev ? 'barillet' : w.brk ? 'bascule' : w.g.cap ? 'bande' : w.pis || w.make === gVX ? 'poing' : 'mag';
  return w.tube ? cartouches(w, e, n) : PARTITIONS[t](w, e);
}
// un coup d'œil au chargeur
const VERIF = {
  arme: [
    [0, ...RIEN],
    [0.2, -0.04, 0.075, 0.05, 0.24, 0.26, -0.56],
    [0.42, -0.045, 0.08, 0.055, 0.28, 0.24, -0.66],
    [0.7, -0.042, 0.075, 0.05, 0.24, 0.26, -0.54],
    [1, ...RIEN]
  ],
  mag: [
    [0.24, 0, 0, 0, 0, 0],
    [0.36, -0.006, -0.085, 0.01, 0.08, 0.1],
    [0.56, -0.008, -0.09, 0.012, 0.06, 0.16],
    [0.7, 0, 0, 0, 0, 0]
  ],
  G: [
    [0, 'repos', 'garde'],
    [0.2, 'mag', 'chargeur'],
    [0.72, 'mag', 'chargeur'],
    [0.98, 'repos', 'garde']
  ],
  D: [
    [0, 'crosse', 'crosse'],
    [1, 'crosse', 'crosse']
  ]
};
const VERIF_SEC = {arme: VERIF.arme, D: VERIF.D, G: [VERIF.G[0], [1, 'repos', 'garde']]};
// verrou : la main droite quitte la poignée, lève, tire, pousse et rabat
const VERROU = {
  arme: [
    [0, ...RIEN],
    [0.24, -0.02, 0.012, -0.05, 0.05, 0.03, 0.12],
    [0.46, -0.028, 0.006, -0.03, 0.09, 0.02, 0.2],
    [0.62, -0.022, 0.01, -0.05, 0.05, 0.02, 0.15],
    [0.8, -0.01, 0.004, -0.02, 0.03, 0, 0.05],
    [1, ...RIEN]
  ],
  tour: [
    [0.22, 0],
    [0.34, 1],
    [0.66, 1],
    [0.79, 0]
  ],
  cul: [
    [0.33, 0],
    [0.47, 0.085],
    [0.52, 0.085],
    [0.67, 0]
  ],
  D: [
    [0, 'crosse', 'crosse'],
    [0.23, 'verrou', 'pince'],
    [0.79, 'verrou', 'pince'],
    [0.98, 'crosse', 'crosse']
  ],
  G: [
    [0, 'repos', 'garde'],
    [1, 'repos', 'garde']
  ]
};
const JET = [
    [0, 'repos', 'garde'],
    [0.16, 'arme_', 'poing'],
    [0.25, 'arme_', 'poing', [-0.01, 0.02, 0.05]],
    [0.4, 'lache', 'ouverte'],
    [0.62, 'suite', 'souple'],
    [1, 'repos', 'garde']
  ],
  // le pistolet éclairant : on le sort de la ceinture, on vise le ciel, le coup part à 0,48 s
  TIR_FUSEE = [
    [0, 'repos', 'garde'],
    [0.13, 'poche', 'poing'],
    [0.31, 'leve', 'crosse'],
    [0.4, 'leve', 'crosse'],
    [0.45, 'cabre', 'crosse'],
    [0.6, 'leve', 'crosse', [0, 0.01, 0.02]],
    [0.8, 'poche', 'poing'],
    [1, 'repos', 'garde']
  ],
  PIQURE = {
    G: [
      [0, 'repos', 'garde'],
      [0.1, 'poche', 'poing'],
      [0.24, 'montre', 'poing'],
      [0.36, 'montre', 'poing', [0.02, 0.012, 0]],
      [0.46, 'pique', 'poing', [-0.03, 0.09, 0]],
      [0.51, 'pique', 'poing'],
      [0.76, 'pique', 'poing', [0, -0.004, 0]],
      [0.82, 'pique', 'poing', [-0.04, 0.05, 0.02]],
      [0.93, 'poche', 'souple'],
      [1, 'repos', 'garde']
    ],
    D: [
      [0, 'crosse', 'crosse'],
      [0.24, 'brasD', 'poing', [0.05, -0.05, 0]],
      [0.42, 'brasD', 'poing'],
      [0.52, 'brasD', 'poing', [0, -0.008, 0.004]],
      [0.76, 'brasD', 'souple'],
      [0.96, 'crosse', 'crosse']
    ]
  };
// ce que la main gauche tient parfois : une grenade, l'injecteur, deux cartouches, un chargeur rond
const TENU = new T.Group();
rig.add(TENU);
const tenus = {};
function tenir(nom, faire) {
  for (const k in tenus) tenus[k].visible = k === nom;
  TENU.visible = !!nom;
  if (nom && !tenus[nom]) {
    const o = (tenus[nom] = faire());
    o.traverse(q => {
      if (q.isMesh) q.frustumCulled = false;
    });
    encrer(o);
    TENU.add(o);
  }
  return TENU;
}
const FAIRE = {
  injecteur: () =>
    new Forge()
      .t(S('#e9ece6', 0.6, 0), 9, 46, -34, 0)
      .t(S('#d8782f', 0.6, 0), 10, -30, -46, 0, 8)
      .t(S('#1f9a5b', 0.6, 0), 9.6, 30, 12, 0)
      .t(dk, 6, 58, 46, 0)
      .fini(),
  deux: () => {
    const g = new T.Group();
    miroir(s => {
      const c = cartouche(am_('ca', '#a83222', 0.55, 0, 'poly'), 9.6, 52);
      c.position.x = s * 0.0135;
      g.add(c);
    });
    return g;
  },
  rond: () => {
    const f = new Forge();
    f.t(dk, 12, 34, 14, 0).t(gm, 17, 18, 12, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3 + PI / 6;
      f.t(br, 5.4, 13, -12, sin(a) * 13.6, 5.4, cos(a) * 13.6, 10).t(gm, 4.6, -12, -22, sin(a) * 13.6, 2, cos(a) * 13.6, 8);
    }
    return f.fini();
  }
};
for (const id in GREN)
  FAIRE[id] = () => {
    if (id === 'fusee') return new T.Group().add(pistoletEclairant());
    const o = LM[GREN[id].k].clone();
    o.scale.setScalar(0.42);
    o.position.y = -0.045;
    return new T.Group().add(o);
  };
const priseRepos = w => {
  const p = w.at && w.at.poi;
  return w.melee || w.make === gVX || p === 'vert' || p === 'courte' ? 'poing' : w.pis ? 'appui' : 'garde';
};
// la dernière pose de chaque main : d'un geste à l'autre, on y glisse au lieu de sauter
const suite_ = {G: null, D: null};
const COUDES = {D: V(0.33, -0.5, 0.06), G: V(-0.36, -0.52, -0.2)};
function placerMains(dt, w, ges, P, hors) {
  const pr = priseRepos(w),
    pose = {},
    tir = clamp(1 - me.since / 0.09, 0, 1) * (w.melee ? 0 : 1);
  let G = ges && ges.G,
    D = ges && ges.D,
    pG = P,
    pD = P,
    qui = ges ? 'g' + ges.no : 'r';
  if (me.jT > 0) {
    G = me.jI === 'fusee' ? TIR_FUSEE : JET;
    pG = me.jT / me.jD;
    qui = 'jet';
  } else if (me.heal > 0) {
    ({G, D} = PIQURE);
    pG = pD = 1 - me.heal / 2.2;
    qui = 'soin';
  }
  if (w.melee && !(me.heal > 0)) {
    // un poing après l'autre, l'autre main garde le visage
    const c = me.since < 0.42 ? me.since / 0.42 : 1,
      e = c < 0.3 ? ss(c / 0.3) : 1 - ss((c - 0.3) / 0.7);
    for (const [k, s] of [
      ['D', 1],
      ['G', -1]
    ]) {
      if (k === 'G' && me.jT > 0) continue;
      const a = trouver(w, 'garde' + k),
        b = trouver(w, 'coup' + k),
        f = (me.pn || 1) === s ? e : 0;
      a.p.lerp(b.p, f);
      a.q.slerp(b.q, f);
      a.p.z += (1 - f) * e * 0.03;
      pose[k] = {...a, prise: PRISES.poing};
    }
  }
  if (!pose.D) {
    pose.D = D ? suivre(w, D, pD, 1) : {...trouver(w, 'crosse'), prise: PRISES.crosse};
    // l'index presse la détente
    if (tir > 0) pose.D.prise = pose.D.prise.map((q, i) => (i ? q : [q[0], q[1] + tir * 0.3, q[2] + tir * 0.2, q[3]]));
  }
  if (!pose.G) {
    if (G) pose.G = suivre(w, w.melee ? G.map(k => (k[1] === 'repos' ? [k[0], 'gardeG', 'poing'] : k)) : G, pG, -1);
    else pose.G = {...trouver(w, 'repos'), prise: PRISES[pr]};
  }
  for (const k of ['G', 'D']) {
    const q = pose[k],
      a = suite_[k],
      cle = k === 'G' ? qui : (ges && ges.D) || me.heal > 0 ? qui : 'r';
    if (a && a.cle !== cle) {
      a.de = {p: a.p.clone(), q: a.q.clone(), prise: a.prise};
      a.f = 1;
      a.cle = cle;
    }
    const s = a || (suite_[k] = {cle, f: 0, p: V(), q: new T.Quaternion()});
    s.f = max(0, s.f - dt / 0.13);
    if (s.f > 0) {
      const e = ss(1 - s.f);
      q.p.lerpVectors(s.de.p, q.p, e);
      q.q.copy(s.de.q.clone().slerp(q.q, e));
      q.prise = melangePrise(s.de.prise, q.prise, e);
    }
    s.p.copy(q.p);
    s.q.copy(q.q);
    s.prise = q.prise;
    _v.copy(COUDES[k]);
    // en visée, les coudes se resserrent
    _v.x *= 1 - 0.35 * ss(me.ads);
    poserMain(MAIN[k], q.p, q.q, q.prise, _v);
  }
  MAIN.D.visible = MAIN.G.visible = !hors;
  return pose;
}
// au creux des doigts, vu du poignet
const PINCEE = V(-0.012, -0.05, -0.118);
function pincee(k, s) {
  const h = MAIN[k];
  return s
    .set(PINCEE.x * h.userData.s, PINCEE.y, PINCEE.z)
    .applyQuaternion(h.quaternion)
    .add(h.position);
}
// ce qui s'entend, et ce que l'arme encaisse
const BRUITS = {
  sort() {
    A.meca('sort', heft());
    sp.rx.v -= 0.35;
  },
  entre() {
    A.meca('entre', heft());
    sp.rx.v += 0.9;
    sp.z.v += 0.25;
  },
  tire() {
    A.click(1500, 0.5, 0.05);
    sp.z.v += 0.5;
  },
  culasse() {
    A.meca('culasse', heft());
    sp.z.v -= 0.6;
    sp.rx.v -= 0.45;
  },
  clic() {
    A.click(1500, 0.35, 0.04);
  },
  douilles(w) {
    for (let i = 0, n = w.mag - me.am[me.wi].m; i < n; i++) eject(w);
    A.click(1900, 0.3, 0.05);
    sp.rx.v += 0.4;
  },
  pompe1(w) {
    A.click(1700, 0.5, 0.05);
    sp.z.v += 0.7;
    if (!w.tube) eject(w);
  },
  pompe2() {
    A.click(1200, 0.55, 0.05);
    sp.z.v -= 0.7;
  },
  une() {
    A.click(1350, 0.42, 0.05);
    sp.rx.v += 0.35;
  }
};
// avance le rechargement ; rend l'instant de 0 à 1, ou 0 quand il est fini
function recharger(dt, w) {
  if (!me.rel) return 0;
  const f = me.ges,
    a = me.am[me.wi];
  me.rel += dt;
  const P = me.rel / me.rD,
    prend = n => {
      a.m += n;
      if (!sansFin()) a.r -= n;
      hud();
    };
  while (me.ev < f.bruits.length && P > f.bruits[me.ev][0]) BRUITS[f.bruits[me.ev++][1]](w);
  if (f.un) {
    while (me.dn < f.un.length && P > f.un[me.dn]) {
      me.dn++;
      prend(1);
      BRUITS.une();
    }
    // la détente interrompt : on referme et l'arme est prête
    if ((inp.fire || inp.q > 0) && a.m > 0 && P < f.fin && me.dn) {
      me.rel = f.fin * me.rD;
      me.dn = f.un.length;
      suite_.G && (suite_.G.cle = suite_.D.cle = '');
    }
  } else if (!me.dn && P > f.plein) {
    me.dn = 1;
    prend(min(w.mag + (a.m > 0 && !w.nc ? 1 : 0) - a.m, a.r));
  }
  if (P >= 1) {
    me.rel = me.dn = 0;
    return 0;
  }
  return P;
}

// ce que tiennent les doigts : la cartouche qu'on pousse, le chargeur rond, la grenade, l'injecteur
function placerTenus(w, ges, P) {
  const g = w.g;
  if (w.tube) {
    // la cartouche du modèle n'apparaît que dans la main
    const c = ges && ges.cart.some(([a, b]) => P > a && P < b);
    g.mag.visible = !!c;
    if (c) {
      pincee(w.lev ? 'D' : 'G', g.mag.position)
        .sub(g.position)
        .applyQuaternion(lieu_.q.copy(g.quaternion).invert());
      g.mag.rotation.set(0, 0, 0);
    }
  }
  const h = MAIN.G,
    q = ges && ((ges.rapide && ['rond', ges.rapide]) || (ges.deux && ['deux', ges.deux]));
  if (me.jT > 0 && me.jI === 'fusee') {
    // la crosse au creux de la main gauche
    const t = tenir(me.jT > 0.13 * me.jD && me.jT < 0.8 * me.jD ? 'fusee' : '', FAIRE.fusee);
    placerTenus.q ||= orienter(FUSEE_D, FUSEE_N).invert();
    t.quaternion.copy(h.quaternion).multiply(placerTenus.q);
    // de l'origine du pistolet au creux de la paume, posée sur le flanc gauche de la crosse
    t.position.set(0.019, 0.056, -0.046).applyQuaternion(t.quaternion).add(h.position).add(_v.copy(CREUX).applyQuaternion(h.quaternion));
    const o = tenus.fusee;
    if (o) {
      if (!o.flamme) {
        o.add((o.flamme = fl()));
        o.flamme.position.set(0, 0, -0.17);
        o.flamme.scale.setScalar(0.24);
      }
      o.flamme.visible = me.jT > 0.48 && me.jT < 0.55;
    }
  } else if (me.jT > 0 && me.jT < 0.2) {
    const t = tenir(me.jI, FAIRE[me.jI]);
    t.position.set(0.004, -0.05, -0.085).applyQuaternion(h.quaternion).add(h.position);
    t.quaternion.copy(h.quaternion);
  } else if (me.heal > 0 && me.heal < 2 && me.heal > 0.3) {
    const t = tenir('injecteur', FAIRE.injecteur);
    t.position.set(0, -0.038, -0.072).applyQuaternion(h.quaternion).add(h.position);
    t.quaternion.copy(h.quaternion).multiply(lieu_.q.setFromEuler(lieu_.e.set(0, PI / 2, 0)));
  } else if (q && P > q[1][0] && P < q[1][1]) {
    const t = tenir(q[0], FAIRE[q[0]]);
    pincee('G', t.position);
    t.quaternion.copy(g.quaternion).multiply(g.mag.quaternion);
  } else tenir('');
}
// où est, dans le monde, le bout du canon du pistolet éclairant
const boucheFusee = () => vm2w(V(0, 0, -0.17).applyMatrix4(TENU.matrixWorld));
// arrivée souple, avec un léger dépassement
const retourSouple = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const MONTEE = {
  no: 'm',
  G: [
    [0, 'poche', 'souple'],
    [0.25, 'poche', 'souple'],
    [1, 'repos', 'garde']
  ]
};
const POMPE = [
    [0.08, 0],
    [0.4, 1],
    [0.52, 1],
    [0.86, 0]
  ],
  POMPE_LEV = [
    [0.05, 0],
    [0.42, 1],
    [0.54, 1],
    [0.9, 0]
  ];
// par arme : bas, le dessous du garde-main ; prise, hauteur de la main sur le chargeur ; bascule : on l'accroche par l'avant ; cote : levier à droite, à cette profondeur ; claque ; tube
for (const [i, o] of [
  [0, {bas: 0.003, prise: -0.11, arret: 1}],
  [1, {bas: -0.034, prise: -0.045, cote: 0}],
  [2, {prise: -0.035}],
  [3, {bas: -0.022, tube: 1}],
  [4, {bas: -0.002, prise: -0.11, claque: 1}],
  [5, {bas: -0.019, prise: -0.12, bascule: 1, cote: 1, levZ: -0.106}],
  [6, {bas: -0.022, prise: -0.09, cote: 1, levZ: -0.05}],
  [7, {bas: 0.003, prise: -0.06, arret: 1}],
  [8, {bas: -0.023, prise: -0.08, bascule: 1, cote: 1, levZ: -0.09}],
  [11, {bas: -0.015, prise: -0.085}],
  [12, {prise: -0.045}],
  [13, {bas: -0.009, tube: 1}],
  [14, {bas: -0.008, prise: -0.06, cote: 1, levZ: -0.072}],
  [15, {bas: -0.015, prise: -0.075, bascule: 1, cote: 1, levZ: -0.111}],
  [16, {prise: -0.035}]
]) {
  Object.assign(W[i].g, o);
  W[i].tube = o.tube;
}
Object.assign(VERIF, {no: 'v'});
Object.assign(VERIF_SEC, {no: 'w'});
Object.assign(VERROU, {no: 'x'});
