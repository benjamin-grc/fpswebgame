/* ---------- carte « ville » : gare, halles, passage couvert, cinéma, chantier, canal, parking souterrain ---------- */
// Bâtie la première fois qu'on la choisit : le jeu ne s'ouvre pas moins vite pour ceux qui restent au village.
// Les rues sont douze centimètres plus bas que les trottoirs ; tout le reste est posé à zéro. Le canal passe au sud, d'ouest en est.
// Trois chemins partout : la rue ; les toits, par des planches ; le parking, sous la rue.
const PARKING = -3,
  QUAI = -2.4,
  // là où l'on passe au-dessus de l'eau : le pont, la passerelle, les deux portes de l'écluse
  PONTS = [
    [-8.6, 43, 8.6, 68],
    [-53.6, 43, -50.4, 68],
    [48.8, 48, 51.2, 64],
    [52.8, 48, 55.2, 64]
  ],
  // lampes du parking
  NEONS = [
    [-6, -24],
    [6, -24],
    [-6, -12],
    [6, -12],
    [-6, 0],
    [6, 0],
    [1.5, -34],
    [1.5, -43],
    [1.5, -52],
    [-8, -60.5],
    [-15, -60.5],
    [10.5, 16],
    [10.5, 24],
    [10.5, 32],
    [10.5, 40],
    [15.5, -25]
  ];
function solDeLaVille() {
  const s = new Sol({
    trottoir: ['dalle', '#cfc3a8'],
    rue: ['asphalte', '#8f8b84'],
    place: ['pave', '#cdbd9b'],
    vieux: ['pave', '#bba98a'],
    quai: ['dalle', '#bfb192'],
    lit: ['gravier', '#6f6a58'],
    gazon: ['gazon', '#86a552'],
    allee: ['gravier', '#d6c498'],
    terre: ['gravier', '#b0926a'],
    ballast: ['gravier', '#958d7e'],
    beton: ['asphalte', '#b3aea2'],
    bassin: ['dalle', '#a5cbc6']
  });
  s.rect(-120, -120, 120, 120, 'trottoir', 0);
  // les rues
  for (const r of [
    [-120, -55, 120, -49],
    [-120, -11, 120, -5],
    [-120, 37, 120, 43],
    [-120, 68, 120, 74],
    [-55, -55, -49, 43],
    [49, -55, 55, 43],
    [-6.5, -56, 6.5, 43],
    [-6.5, 68, 6.5, 97],
    [-55, 68, -49, 97],
    [49, 68, 55, 97]
  ])
    s.rect(...r, 'rue', -0.12);
  // la place des halles, le parvis de la gare, la cour du passage, le petit square au sud
  s.rect(-40, -4, 40, 36, 'place', 0);
  s.rect(-30, -64, 30, -56, 'place', 0);
  s.rect(-40, -40, -16, -20, 'vieux', 0);
  s.rect(-32, -48, -26, -12, 'place', 0);
  s.rect(16, -40, 40, -20, 'vieux', 0);
  s.rect(-8, 78, 8, 97, 'place', 0);
  // jardin : pelouses, allées en croix, rond du kiosque
  s.rect(-95, -4, -56, 36, 'gazon', 0);
  s.rect(-95, 14, -56, 18, 'allee', 0);
  s.rect(-77.5, -4, -73.5, 36, 'allee', 0);
  s.rect(-86, 5, -65, 27, 'allee', 0, (x, z) => hypot(x + 75.5, z - 16) < 8.6);
  s.rect(-67.5, 13, -59, 19, 'allee', 0, (x, z) => hypot((x + 63) / 4.4, (z - 16) / 3) < 1);
  // chantier, vieux quartier, voies, cours
  s.rect(56, -48, 96, -12, 'terre', 0);
  s.rect(56, -4, 96, 36, 'vieux', 0);
  s.rect(-120, -99, 120, -78, 'ballast', -0.1);
  s.rect(56, -78, 96, -56, 'beton', 0);
  s.rect(-96, -78, -52, -56, 'beton', 0);
  s.rect(-95, 75, -56, 98, 'beton', 0);
  s.rect(-48, 75, -9, 98, 'beton', 0);
  s.rect(56, 75, 96, 98, 'beton', 0);
  for (const [a, b] of [
    [-90.5, -87.5],
    [-84.5, -81]
  ]) {
    s.rect(-48, a, 48, b, 'quai', 0.9);
    s.rampe(-54, a, -48, b, 'x', -0.1, 0.9);
    s.rampe(48, a, 54, b, 'x', 0.9, -0.1);
  }
  // le canal : deux quais bas, l'eau au milieu
  s.rect(-120, 44, 120, 49, 'quai', QUAI);
  s.rect(-120, 63, 120, 67, 'quai', QUAI);
  s.rect(-120, 49, 120, 63, 'lit', -2.9);
  s.rect(48.5, 44, 55.5, 49, 'quai', 0);
  s.rect(48.5, 63, 55.5, 67, 'quai', 0);
  for (const x of [-78, -30, 26, 74]) {
    s.rect(x - 2, 44, x, 46, 'quai', 0);
    s.rampe(x, 44, x + 8, 46, 'x', 0, QUAI);
    s.rect(x + 8, 65, x + 10, 67, 'quai', 0);
    s.rampe(x, 65, x + 8, 67, 'x', QUAI, 0);
  }
  // la piscine, vidée pour travaux : on y descend par le petit bain
  s.rect(16, 82, 40, 92, 'bassin', -1.4);
  s.rampe(16, 82, 21, 92, 'x', 0, -1.4);
  // le parking, et ce qui y mène : le parvis de la gare, la cour du commissariat, la place, le quai
  s.sous(-12, -30, 12, 10, PARKING);
  s.sous(0, -62, 3, -30, PARKING);
  s.sous(-19, -62, 0, -59, PARKING);
  s.sous(9, 10, 12, 34, PARKING);
  s.sous(12, -27, 18, -23, PARKING);
  for (const [z0, z1, y] of [
    [34, 37, -2.85],
    [37, 40, -2.7],
    [40, 42, -2.55],
    [42, 44, QUAI]
  ])
    s.sous(9, z0, 12, z1, y);
  s.rampe(-27, -62, -19, -59, 'x', 0, PARKING);
  s.rampe(12, 31, 20, 34, 'x', PARKING, 0);
  s.rampe(18, -27, 28, -23, 'x', PARKING, 0);
  return s;
}
function batirVille() {
  if (MV.bati) return;
  MV.bati = 1;
  const retour = [cur, WG, seed, nuit_.ici, nuit_.on];
  nuit_.ici = false;
  const S = solDeLaVille(),
    pont = (x, z) => PONTS.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);
  Object.assign(MV, {
    sol: S,
    hf: (x, z) => S.haut(x, z),
    marche: (x, z) => (pont(x, z) ? 0 : S.dessus(x, z)),
    eau: -2.5,
    lac: (x, z) => (z > 49 && z < 63 ? 0.5 : 1 + max(49 - z, z - 63) / 25),
    rive: (x, z) => [x, clamp(z, 49, 63)],
    // ni dans l'eau, ni dans les descentes du parking : en bas, les soldats de l'ordinateur se perdraient
    noye: (x, z) => {
      if (pont(x, z)) return false;
      const c = S.case_(x, z);
      return c >= 0 && (S.sorte(x, z) === 'lit' || (S.r[c] && S.rampes[S.r[c]].bas < -2.9));
    },
    dep: (x, z) => {
      const c = S.case_(x, z);
      return c < 0 ? 0 : S.u[c] ? -S.u[c] : S.r[c] && S.rampes[S.r[c]].bas < -2.9 ? -S.pente(S.r[c], x, z) : 0;
    },
    pas: (x, z) => ({gazon: 'herbe', allee: 'terre', terre: 'terre', ballast: 'terre', lit: 'terre'})[S.sorte(x, z)] || 'pierre',
    cloche: [0, 13, -62.6],
    bete: r => (r < 0.6 ? ['canard', rnd(-90, 90), rnd(50, 62)] : ['poule', rnd(-90, -60), rnd(0, 32)]),
    luciole: (u, v, w) => (w < 0.5 ? [-94 + u * 37, -3 + v * 38] : w < 0.8 ? [u * 190 - 95, 45 + v * 21] : null),
    caches: [
      [-9, PARKING + 0.02, -4],
      [10.5, PARKING + 0.02, 28],
      [1.5, PARKING + 0.02, -47]
    ],
    menu: {x: 6.5, z: 33.5, a: 0.42},
    fins: [], // les ornements trop fins pour être vus de loin
    tick() {
      interieurs();
      for (const im of MV.fins) {
        const {center: c, radius: r} = im.geometry.boundingSphere;
        im.visible = hypot(c.x - cam.position.x, c.z - cam.position.z) < r + 38;
      }
    }
  });
  useMap(MV);
  // pendant le chantier, le sol est la rue, même au-dessus du parking ou sur un pont
  HF = MV.marche;
  WG = MV.g;
  graine(774120953);
  const A = chantier(MV),
    immeuble = immeubles(MV, A),
    V_ = {S, A, immeuble, cars: [], pose: poseur(MV, A)};
  leCanal(V_);
  lesIlots(V_);
  laPlace(V_);
  laGare(V_);
  leCinema(V_);
  leChantier(V_);
  leVieuxQuartier(V_);
  leSud(V_);
  leParking(V_);
  lesRues(V_);
  lAnneau(V_);
  finirVille(V_);
  if (SV) installerVendeurs(MV);
  [cur, WG, seed, nuit_.ici, nuit_.on] = retour;
  useMap(retour[0]);
}
// les objets de la rue, réunis par quartiers de cinquante mètres : une vingtaine d'objets à dessiner au lieu de mille
function poseur(M, A) {
  const tas = new Map(),
    pose = (nom, x, z, q = 0, ...o) => pose.a(surface(x, z), nom, x, z, q, ...o);
  pose.a = (y, nom, x, z, q = 0, ...o) => {
    const c = floor((x + 125) / 50) + '_' + floor((z + 125) / 50);
    if (!tas.has(c)) {
      const b = {x: 0, z: 0, L: 0, D: 0, all: [], toujours: 1};
      tas.set(c, new Interieur(b));
      A.dehors.push(b);
    }
    tas.get(c).meubleA(y, nom, x, z, q, ...o);
  };
  pose.fin = () => {
    for (const I of tas.values()) I.fin(M.g);
  };
  return pose;
}
/* ---- outils ---- */
// marches pleines, le long d'une rampe du sol
function marchesVille({deco}, x0, z0, x1, z1, axe, y0, y1, c = ['#c9bc9f', '#bbae91'], m = 'stone') {
  const n = Math.round(abs(y1 - y0) / 0.2),
    L = axe === 'x' ? x1 - x0 : z1 - z0;
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n,
      y = lerp(y0, y1, t) + (y1 > y0 ? 0.05 : 0.05),
      u = lerp(axe === 'x' ? x0 : z0, axe === 'x' ? x1 : z1, t);
    deco(
      m,
      axe === 'x' ? u : (x0 + x1) / 2,
      y - 0.35,
      axe === 'x' ? (z0 + z1) / 2 : u,
      axe === 'x' ? L / n + 0.02 : x1 - x0,
      0.7,
      axe === 'x' ? z1 - z0 : L / n + 0.02,
      c[k % 2]
    );
  }
}
// muret, garde-corps de pierre : plein, un mètre de haut, une couvertine
function parapet({deco}, x0, z0, x1, z1, y = 0, h = 0.95, col = '#cdbf9f', bas = y) {
  const q = abs(x1 - x0) > abs(z1 - z0),
    L = hypot(x1 - x0, z1 - z0),
    x = (x0 + x1) / 2,
    z = (z0 + z1) / 2,
    H = y + h - bas;
  box('pierre', x, bas + H / 2, z, q ? L : 0.36, H, q ? 0.36 : L, col, {hard: 1});
  deco('stone', x, y + h + 0.05, z, q ? L + 0.04 : 0.5, 0.12, q ? 0.5 : L + 0.04, '#ddd0b2');
}
// garde-corps de fer : on voit et on tire au travers des barreaux, mais on ne passe pas
function grilleFer({deco}, x0, z0, x1, z1, y = 0, h = 1.05, col = '#2f3a42', pas = 0.32) {
  const q = abs(x1 - x0) > abs(z1 - z0),
    L = hypot(x1 - x0, z1 - z0),
    x = (x0 + x1) / 2,
    z = (z0 + z1) / 2;
  for (const v of [0.12, h]) deco('steel', x, y + v, z, q ? L : 0.06, 0.06, q ? 0.06 : L, col);
  for (let i = 0, n = max(1, Math.round(L / pas)); i <= n; i++)
    deco('steel', lerp(x0, x1, i / n), y + h / 2, lerp(z0, z1, i / n), i % 6 ? 0.03 : 0.07, h, i % 6 ? 0.03 : 0.07, col);
  // le bas arrête les jambes, la main courante les épaules ; entre les deux, l'air
  box('steel', x, y + 0.2, z, q ? L : 0.08, 0.4, q ? 0.08 : L, '#000', {ghost: 1, hard: 1});
  box('steel', x, y + h - 0.12, z, q ? L : 0.08, 0.24, q ? 0.08 : L, '#000', {ghost: 1, hard: 1});
}
// planche ou passerelle entre deux toits
function planche({deco}, x0, z0, x1, z1, y, l = 1.5) {
  const q = abs(x1 - x0) > abs(z1 - z0),
    L = q ? x1 - x0 : z1 - z0,
    n = Math.round(abs(L) / 0.42),
    x = (x0 + x1) / 2,
    z = (z0 + z1) / 2;
  box('wood', x, y - 0.06, z, q ? abs(L) : l, 0.12, q ? l : abs(L), '#000', {ghost: 1, hard: 1});
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      d = (hz(x0 + i, z0, 3) - 0.5) * 0.1;
    deco(
      'wood',
      q ? lerp(x0, x1, t) : x + d,
      y - 0.03,
      q ? z + d : lerp(z0, z1, t),
      q ? 0.38 : l,
      0.06,
      q ? l : 0.38,
      i % 3 ? '#a8804f' : '#96703f'
    );
  }
  for (const s of [-1, 1])
    deco('wood', q ? x : x + s * l * 0.36, y - 0.14, q ? z + s * l * 0.36 : z, q ? abs(L) : 0.14, 0.18, q ? 0.14 : abs(L), '#7a5a36');
}
// escalier de fer, de y0 à y1, en avançant de (x0, z0) à (x1, z1)
function escalierFer({deco}, x0, z0, x1, z1, y0, y1, l = 1.5, col = '#5f6b70') {
  const q = abs(x1 - x0) > abs(z1 - z0),
    n = Math.round((y1 - y0) / 0.26),
    g = hypot(x1 - x0, z1 - z0) / n,
    an = Math.atan2(y1 - y0, hypot(x1 - x0, z1 - z0)),
    lg = hypot(y1 - y0, x1 - x0, z1 - z0),
    sx = Math.sign(x1 - x0),
    sz = Math.sign(z1 - z0);
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n,
      y = y0 + ((k + 1) / n) * (y1 - y0);
    box('steel', lerp(x0, x1, t), y - 0.04, lerp(z0, z1, t), q ? g + 0.06 : l, 0.08, q ? l : g + 0.06, k % 2 ? col : '#69767b', {hard: 1});
  }
  for (const s of [-1, 1]) {
    const x = (x0 + x1) / 2 + (q ? 0 : s * (l / 2 + 0.03)),
      z = (z0 + z1) / 2 + (q ? s * (l / 2 + 0.03) : 0),
      ry = q ? 0 : PI / 2,
      rz = q ? an * sx : -an * sz;
    for (const [v, e] of [
      [-0.12, 0.24],
      [1.0, 0.06],
      [0.55, 0.04]
    ])
      deco('steel', x, (y0 + y1) / 2 + v, z, lg, e, 0.06, col, ry, 0, rz);
    for (let k = 0; k <= n; k += 3)
      deco(
        'steel',
        lerp(x0, x1, k / n) + (q ? 0 : s * (l / 2 + 0.03)),
        y0 + (k / n) * (y1 - y0) + 0.5,
        lerp(z0, z1, k / n) + (q ? s * (l / 2 + 0.03) : 0),
        0.05,
        1,
        0.05,
        col
      );
    // la rambarde, par morceaux
    for (let k = 0; k < 6; k++) {
      const t = (k + 0.5) / 6,
        y = lerp(y0, y1, t);
      box(
        'steel',
        lerp(x0, x1, t) + (q ? 0 : s * (l / 2 + 0.05)),
        y + 0.45,
        lerp(z0, z1, t) + (q ? s * (l / 2 + 0.05) : 0),
        q ? abs(x1 - x0) / 6 : 0.06,
        1.1,
        q ? 0.06 : abs(z1 - z0) / 6,
        '#000',
        {ghost: 1, hard: 1}
      );
    }
  }
}
// fermes de fer sous le toit d'un grand hall, d'un mur à l'autre, avec leurs lampes ; poteaux : combien par ferme
function fermes({deco}, x0, z0, x1, z1, y, n, col = '#4a5560', poteaux = 0) {
  const L = x1 - x0,
    x = (x0 + x1) / 2,
    m = Math.round(L / 2.4);
  for (let i = 0; i < n; i++) {
    const z = lerp(z0, z1, (i + 0.5) / n);
    for (const v of [0.12, 0.92]) deco('steel', x, y - v, z, L, 0.12, 0.14, col);
    for (let k = 0; k < m; k++)
      deco(
        'steel',
        lerp(x0, x1, (k + 0.5) / m),
        y - 0.52,
        z,
        hypot(L / m, 0.8),
        0.07,
        0.08,
        col,
        0,
        0,
        (k % 2 ? -1 : 1) * atan2(0.8, L / m)
      );
    for (let k = 1; k <= poteaux; k++) {
      const u = lerp(x0, x1, k / (poteaux + 1));
      box('steel', u, (y - 0.9) / 2, z, 0.26, y - 0.9, 0.26, col, {hard: 1});
      deco('stone', u, 0.2, z, 0.6, 0.4, 0.6, '#bfb096');
      deco('steel', u, y - 1.1, z, 0.6, 0.2, 0.4, col);
    }
    for (let k = 0, q = max(1, Math.round(L / 9)); k < q; k++) {
      const u = lerp(x0, x1, (k + 0.5) / q);
      deco('steel', u, y - 1.5, z, 0.04, 1.1, 0.04, '#2b3036');
      deco('steel', u, y - 2.1, z, 0.66, 0.16, 0.66, '#3d5f50');
      deco('steel', u, y - 2.22, z, 0.34, 0.12, 0.34, '#ffdc7a');
      MV.feux.push({x: u, y: y - 2.3, z, sorte: 'auvent', tous: 1});
    }
  }
}
// une maison où l'on entre, et ses étages fermés au-dessus
function maisonDeVille(V_, x, z, front, nom, o = {}) {
  const p = PLANS[nom],
    F = o.F || 1,
    q = front % 2,
    nx = q ? p.D : p.L,
    nz = q ? p.L : p.D,
    // aveugle : pas de fenêtre de ce côté là où l'on entre, mais les étages du dessus en ont
    b = V_.A.logis(x, z, front, nom, {
      ville: 1,
      solide: 1,
      m: 'enduit',
      sobre: 1,
      toit: o.plus ? 'aucun' : 'terrasse',
      ...o,
      mit: (o.mit || '') + (o.aveugle || ''),
      F
    });
  if (o.plus) {
    const reste = [...'seno'].filter(c => !(o.mit || '').includes(c)),
      rue = 'seno'[front];
    V_.immeuble(x - nx, z - nz, x + nx, z + nz, {
      y0: F * 3,
      n: o.plus,
      m: o.m || 'enduit',
      col: o.col,
      f: [rue, ...reste.filter(c => c !== rue && (o.vus || '').includes(c))].join(''),
      dos: reste.filter(c => c !== rue && !(o.vus || '').includes(c)).join(''),
      vol: o.volets,
      bal: o.bal
    });
  }
  return b;
}
