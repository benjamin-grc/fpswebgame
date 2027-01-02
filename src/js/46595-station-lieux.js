/* ---------- la station : ses maisons, ses gares, sa place, ses pistes, son lac ---------- */
const BOIS_MS = ['#8b5d3b', '#7b5035', '#976943', '#6f4a34'],
  VOLETS_MS = ['#a83a30', '#3f6b4c', '#2f5f78', '#c98b2f'],
  ARDOISE_MS = '#5b6068';
/* ---- outils ---- */
// un chalet : rez-de-chaussée de pierre, étage et pignons de bois, toit débordant, menuiseries claires ou brunes
function chalet({A}, cle, front, plan, o = {}) {
  const [x, z, , , y] = SOLS_MS[cle],
    k = floor(hz(x, z, 5) * 4),
    b = A.logis(x, z, front, plan, {
      y,
      m: 'wood',
      col: BOIS_MS[k],
      bas: ['pierre', '#a99e8c'],
      trait: k % 2 ? '#eadfc6' : '#5a3d28',
      vol: VOLETS_MS[(k + front) % 4],
      sl: 0.7,
      comble: 1.35,
      deb: [0.95, 1],
      couv: 'ardoise',
      roof: ARDOISE_MS,
      ...o
    });
  if (b.F - (b.attic ? 1 : 0) > 1 && !o.sansBalcon) balcon(A, b, front, y + 3);
  return b;
}
// un balcon de bois le long de la façade, avec ses planches découpées
function balcon({deco}, b, front, y, prof = 1.1) {
  const q = front % 2,
    s = front < 2 ? 1 : -1,
    l = (q ? b.nz : b.nx) * 2 - 0.3,
    bord = q ? b.nx : b.nz,
    pt = (u, d) => (q ? [b.x + s * (bord + d), b.z + u] : [b.x + u, b.z + s * (bord + d)]),
    bo = (u, d, h, w, e, p, c) => {
      const [X, Z] = pt(u, d);
      deco('wood', X, h, Z, q ? p : w, e, q ? w : p, c);
    },
    [X, Z] = pt(0, prof / 2);
  bo(0, prof / 2, y + 0.02, l, 0.12, prof, '#6b4a31');
  bo(0, prof - 0.06, y + 0.98, l, 0.1, 0.12, '#5a3d28');
  const n = Math.round(l / 0.3);
  for (let i = 0; i < n; i++) bo((i - (n - 1) / 2) * (l / n), prof - 0.06, y + 0.5, 0.21, 0.86, 0.045, i % 2 ? '#7b5437' : '#87603f');
  for (const t of [-1, 1]) {
    bo(t * (l / 2 - 0.05), prof / 2, y + 0.98, 0.1, 0.1, prof, '#5a3d28');
    bo(t * (l / 2 - 0.05), prof / 2, y + 0.5, 0.045, 0.86, prof - 0.1, '#7b5437');
    bo(t * (l / 2 - 0.5), prof * 0.42, y - 0.24, 0.13, 0.42, prof * 0.7, '#5a3d28');
  }
  box('wood', X, y + 0.02, Z, q ? prof : l, 0.14, q ? l : prof, '#000', {ghost: 1, hard: 1});
  const [x1, z1] = pt(0, prof - 0.06);
  box('wood', x1, y + 0.5, z1, q ? 0.1 : l, 1, q ? l : 0.1, '#000', {ghost: 1, hard: 1});
}
// enseigne, sur le balcon quand il y en a un, sinon pendue sous l'avancée du toit, devant l'auvent de la porte
function enseigne({A}, b, front, texte, fond, l = 3.6) {
  const q = front % 2,
    s = front < 2 ? 1 : -1,
    haut = b.F - (b.attic ? 1 : 0) > 1,
    d = (q ? b.nx : b.nz) + (haut ? 1.14 : 0.86),
    y = (b.base || 0) + (haut ? 3.56 : 3.2),
    X = b.x + (q ? s * d : 0),
    Z = b.z + (q ? 0 : s * d);
  A.panneau(texte, fond, X + (q ? s * 0.06 : 0), y, Z + (q ? 0 : s * 0.06), l, [0, PI / 2, PI, -PI / 2][front]);
  A.deco('wood', X, y, Z, q ? 0.08 : l + 0.16, l / 6 + 0.16, q ? l + 0.16 : 0.08, '#5a3d28');
  if (!haut)
    for (const t of [-1, 1]) A.deco('steel', X + (q ? 0 : t * l * 0.4), y + 0.42, Z + (q ? t * l * 0.4 : 0), 0.07, 0.34, 0.07, '#2b3036');
}
// une terrasse de planches, un peu au-dessus de la neige
function plancher({A}, x0, z0, x1, z1, y, garde = '') {
  const n = Math.round((x1 - x0) / 0.5);
  box('wood', (x0 + x1) / 2, y - 0.16, (z0 + z1) / 2, x1 - x0, 0.32, z1 - z0, '#000', {ghost: 1, hard: 1});
  for (let i = 0; i < n; i++)
    A.deco(
      'wood',
      x0 + ((i + 0.5) / n) * (x1 - x0),
      y - 0.05,
      (z0 + z1) / 2,
      (x1 - x0) / n - 0.03,
      0.1,
      z1 - z0,
      i % 3 ? '#8e6b49' : '#7f5f41'
    );
  for (const z of [z0, z1]) A.deco('wood', (x0 + x1) / 2, y - 0.22, z, x1 - x0, 0.3, 0.1, '#5a3d28');
  for (const x of [x0, x1]) A.deco('wood', x, y - 0.22, (z0 + z1) / 2, 0.1, 0.3, z1 - z0, '#5a3d28');
  for (const c of garde) {
    const q = c === 'e' || c === 'o',
      X = c === 'e' ? x1 : c === 'o' ? x0 : (x0 + x1) / 2,
      Z = c === 's' ? z1 : c === 'n' ? z0 : (z0 + z1) / 2,
      l = q ? z1 - z0 : x1 - x0,
      m = Math.round(l / 1.4);
    for (const h of [0.5, 0.95]) A.deco('wood', X, y + h, Z, q ? 0.07 : l, 0.1, q ? l : 0.07, '#6b4a31');
    for (let i = 0; i <= m; i++) {
      const t = (i / m - 0.5) * l;
      A.deco('wood', X + (q ? 0 : t), y + 0.5, Z + (q ? t : 0), 0.1, 1, 0.1, '#5a3d28');
    }
    box('wood', X, y + 0.5, Z, q ? 0.1 : l, 1, q ? l : 0.1, '#000', {ghost: 1, hard: 1});
  }
  A.FP.push([x0, z0, x1, z1]);
}
function garer({A, cars}, x, z, yaw, c) {
  const y = H(x, z),
    s = sin(yaw),
    k = cos(yaw);
  cars.push([x, y, z, yaw, c]);
  box('steel', x, y + 0.52, z, 4.3, 0.86, 1.76, '#000', {yaw, ghost: 1});
  box('steel', x - k * 0.25, y + 1.2, z + s * 0.25, 2.1, 0.6, 1.5, '#000', {yaw, ghost: 1});
  A.FP.push([x - 1.9, z - 1.9, x + 1.9, z + 1.9]);
}
/* ---- les maisons ---- */
function lesMaisons(V_) {
  const {A} = V_;
  {
    const b = chalet(V_, 'hotel', 1, 'dispensaire', {
      F: 3,
      attic: false,
      faite: 'x',
      eye: 1,
      fume: 1,
      col: BOIS_MS[0],
      trait: '#eadfc6',
      vol: VOLETS_MS[0]
    });
    balcon(A, b, 1, 6);
    enseigne(V_, b, 1, 'HÔTEL DES CIMES', '#3a2a22', 4.6);
  }
  enseigne(V_, chalet(V_, 'ecole', 0, 'ecole', {vol: VOLETS_MS[2], trait: '#eadfc6'}), 0, 'ÉCOLE DE SKI', '#a83a30');
  enseigne(
    V_,
    chalet(V_, 'bar', 3, 'cafe', {fume: 1, F: 2, vol: VOLETS_MS[1], trait: '#5a3d28', col: BOIS_MS[1]}),
    3,
    'LE VIN CHAUD',
    '#3a2a22',
    3.6
  );
  enseigne(V_, chalet(V_, 'epicerie', 3, 'epicerie', {vol: VOLETS_MS[3]}), 3, 'ÉPICERIE', '#3f6b4c', 3.2);
  enseigne(V_, chalet(V_, 'boulangerie', 2, 'boulangerie', {fume: 1, vol: VOLETS_MS[3], trait: '#eadfc6'}), 2, 'BOULANGERIE', '#8a4a2c');
  enseigne(
    V_,
    chalet(V_, 'secours', 2, 'gendarmerie', {F: 2, vol: VOLETS_MS[2], m: 'enduit', col: '#e7dcc6', trait: '#5a3d28', sobre: 1}),
    2,
    'SECOURS EN MONTAGNE',
    '#a83a30',
    4.4
  );
  chalet(V_, 'sud1', 2, 'bourg', {F: 2});
  chalet(V_, 'sud2', 1, 'cottage', {fume: 1, bas: null});
  chalet(V_, 'sud3', 3, 'longue', {});
  chalet(V_, 'sud4', 1, 'bourg', {fume: 1, bas: null});
  chalet(V_, 'ouest1', 3, 'bourg', {fume: 1});
  chalet(V_, 'ouest2', 1, 'longue', {F: 2});
  chalet(V_, 'ouest3', 3, 'cottage', {bas: null});
  enseigne(V_, chalet(V_, 'pisteurs', 3, 'cottage', {fume: 1, bas: null, vol: VOLETS_MS[0]}), 3, 'PISTEURS', '#a83a30', 2.4);
  enseigne(
    V_,
    chalet(V_, 'refuge', 0, 'cafe', {fume: 1, vol: VOLETS_MS[0], trait: '#eadfc6', bas: ['pierre', '#8f8a83']}),
    0,
    'REFUGE',
    '#3a2a22',
    2.6
  );
  chalet(V_, 'lac', 2, 'cottage', {bas: null, vol: VOLETS_MS[2]});
  // le garage des dameuses : un hangar de bois, grandes portes au sud
  {
    const [x, z, nx, nz] = SOLS_MS.garage;
    A.maison(x, z, nx, nz, 1, {
      front: 0,
      m: 'wood',
      col: '#6f5a48',
      hall: 1,
      attic: false,
      nochim: 1,
      sl: 0.55,
      deb: [0.8, 0.7],
      couv: 'ardoise',
      roof: ARDOISE_MS,
      trait: '#5a3d28',
      tile: '#9a978f',
      sig: [['.GGGG.', 'f.f..', '.f..P.', '..f.f']],
      decor: [
        ['dameuse', 0.9, -0.6, 1],
        ['etabli', -4.9, -3.9, 0, 2],
        ['pneus', 5, -4.1, 0, 3],
        ['tonneau', 5.1, 0.4],
        ['tonneau', 5.1, 1.2],
        ['caisse', -5.1, 1.2, 1, 0.9],
        ['caisse', -5.1, 2.3, 1, 0.7, 1],
        ['motoneige', 3.9, 2.2, 1, '#d8a23c'],
        ['casiers', -5.5, -1.3, 1, 3]
      ]
    });
  }
  // la chapelle, d'un seul volume, et son clocheton
  {
    const [x, z, nx, nz, y] = SOLS_MS.chapelle;
    A.maison(x, z, nx, nz, 1, {
      y,
      front: 1,
      faite: 'x',
      m: 'enduit',
      col: '#efe7d6',
      nef: 1,
      hall: 1,
      attic: false,
      nochim: 1,
      eye: 1,
      sl: 1.05,
      deb: [0.6, 0.6],
      couv: 'ardoise',
      roof: ARDOISE_MS,
      tile: '#a39c90',
      vol: '#6b4a31',
      trait: '#6b4a31',
      sig: [['.P.', '.f.f.', '...', '.f.f.']],
      decor: [
        ...[2.6, 1.1, -0.4].flatMap(v => [
          ['bancEglise', -1.8, v, 2, 1.3],
          ['bancEglise', 1.8, v, 2, 1.3]
        ]),
        ['tapis', 0, 1.2, 1, 5, 0.9, '#8c3b2e', '#c9a86a'],
        ['autel', 0, -3.7],
        ['lampe', 0, 1, 0, '#b98a3a']
      ]
    });
    const f = y + 3 + 0.95 + nz * 1.05,
      X = x + nx - 1.2,
      k = new Mk();
    for (const s of [-1, 1]) for (const t of [-1, 1]) A.deco('wood', X + s * 0.55, f + 0.85, z + t * 0.55, 0.16, 2.1, 0.16, '#5a3d28');
    A.deco('wood', X, f - 0.1, z, 1.5, 0.7, 1.5, '#7b5035');
    A.deco('wood', X, f + 1.9, z, 1.5, 0.14, 1.5, '#5a3d28');
    k.add(new T.ConeGeometry(1.15, 2.6, 4).rotateY(PI / 4), 'x', X, f + 3.2, z, 0, 0, 0, C(ARDOISE_MS));
    k.add(new T.CylinderGeometry(0.12, 0.34, 0.42, 12), 'x', X, f + 1.35, z, 0, 0, 0, C('#b08a3c'));
    k.add(new T.CylinderGeometry(0.34, 0.37, 0.12, 12), 'x', X, f + 1.1, z, 0, 0, 0, C('#b08a3c'));
    k.add(new T.BoxGeometry(0.08, 1.1, 0.08), 'x', X, f + 4.9, z, 0, 0, 0, C('#2b3036'));
    k.add(new T.BoxGeometry(0.08, 0.08, 0.6), 'x', X, f + 5.05, z, 0, 0, 0, C('#2b3036'));
    const m = new T.Mesh(k.geo(k.m.get('x')), meubleM);
    m.castShadow = m.receiveShadow = true;
    A.G.add(m);
  }
}
/* ---- la télécabine : deux gares, deux pylônes, dix cabines qui tournent ---- */
function lesGares(V_) {
  const {A, pose} = V_,
    bois = {
      hall: 1,
      nef: 1,
      attic: false,
      nochim: 1,
      faite: 'z',
      m: 'wood',
      bas: ['enduit', '#b9b4a8'],
      sl: 0.5,
      deb: [0.9, 1.3],
      couv: 'ardoise',
      roof: ARDOISE_MS,
      trait: '#5a3d28',
      tile: '#a7a49b',
      vol: '#a83a30'
    };
  const [xb, zb, nb, mb] = SOLS_MS.gareBas,
    [xh, zh, nh, mh, yh] = SOLS_MS.gareHaut,
    y = 5.72,
    bas = A.maison(xb, zb, nb, mb, 2, {
      ...bois,
      front: 0,
      col: '#8b5d3b',
      sig: [
        ['f.GGG.f', '....f.', '.P...P.', '.f.f.f'],
        ['.f.f.f.', '.f.f.f', '..GGG..', 'f.f.f.']
      ],
      decor: [
        ['poulie', 0, -1.5, 0, y],
        ['machinerie', 0, -5, 0],
        ['tourniquet', 0, 2.6, 0, 3],
        ['cabine1', -5, -2.6, 0, '#2f5f78'],
        ['cabine1', 5.1, 1.1, 1],
        ['casiers', -6.45, 3, 1, 3],
        ['guichet', 5, 4.9, 2, 3],
        ['caisse', 5.6, -4.9, 0, 0.9],
        ['banc', -6.3, 4.4, 1, 1.5],
        ['skis', -4.2, 5.25, 2, 5]
      ]
    }),
    haut = A.maison(xh, zh, nh, mh, 2, {
      ...bois,
      y: yh,
      front: 0,
      col: '#7b5035',
      sig: [
        ['.P..P.', '.GG.f', 'f.ff.f', 'f.f.f'],
        ['.GGGG.', '.f.f.', '.f..f.', '.f.f.']
      ],
      decor: [
        ['poulie', 0, 0.3, 0, y],
        ['machinerie', -3.4, -3.9, 0],
        ['cabine1', -4.2, 0.6, 0],
        ['casiers', 2.4, -4.45, 0, 3],
        ['caisse', 4.9, -4, 3, 0.9],
        ['banc', -5.3, 3.4, 1, 1.5]
      ]
    });
  for (const [b, yy] of [
    [bas, 0],
    [haut, yh]
  ]) {
    // fermes sous le toit, et leurs lampes
    for (const v of [-0.62, 0, 0.62]) {
      const z = b.z + v * b.nz;
      A.deco('wood', b.x, yy + 6.1, z, b.nx * 2 - 0.6, 0.26, 0.22, '#5d3f24');
      A.deco('wood', b.x, yy + 6.1 + b.nx * 0.28, z, 0.2, b.nx * 0.55, 0.2, '#5d3f24');
      for (const s of [-1, 1]) {
        A.deco('steel', b.x + s * b.nx * 0.55, yy + 5.5, z, 0.05, 1, 0.05, '#2b3036');
        A.deco('steel', b.x + s * b.nx * 0.55, yy + 4.95, z, 0.6, 0.14, 0.6, '#3d5f50');
        MS.feux.push({x: b.x + s * b.nx * 0.55, y: yy + 2.9, z, sorte: 'auvent', tous: 1, b});
      }
    }
  }
  A.panneau('TÉLÉCABINE', '#a83a30', xb, 3.5, zb + mb + 0.16, 4.8, 0);
  A.panneau('SOMMET', '#a83a30', xh + nh + 0.16, yh + 3.5, zh + 0.4, 3.4, PI / 2);
  // le câble, d'une roue à l'autre
  const L = [
      [zb - 1.5, y],
      [zb - mb - 0.6, y],
      [-55, MS.hf(xb, -55) + 9.3],
      [-75, MS.hf(xb, -75) + 8.4],
      [zh + mh + 0.6, yh + y],
      [zh + 0.3, yh + y]
    ],
    R_ = 1.9;
  for (let i = 0; i + 1 < L.length; i++) {
    const [z0, y0] = L[i],
      [z1, y1] = L[i + 1],
      l = hypot(z1 - z0, y1 - y0);
    for (const s of [-1, 1])
      A.deco('steel', xb + s * R_, (y0 + y1) / 2, (z0 + z1) / 2, 0.07, 0.07, l + 0.05, '#23262a', 0, Math.atan2(y1 - y0, z0 - z1));
  }
  for (const i of [2, 3]) pose('pylone', xb, L[i][0], 0, L[i][1] - MS.hf(xb, L[i][0]));
  for (const z of [-55, -75]) A.FP.push([xb - 1, z - 1, xb + 1, z + 1]);
  // le parcours d'une cabine : monter, faire le tour de la roue, descendre
  const pas = [0];
  for (let i = 0; i + 1 < L.length; i++) pas.push(pas[i] + hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]));
  const long = pas[pas.length - 1],
    tour = PI * R_,
    total = 2 * (long + tour),
    le = s => {
      let i = 0;
      while (i < L.length - 2 && pas[i + 1] < s) i++;
      const t = clamp((s - pas[i]) / (pas[i + 1] - pas[i]), 0, 1);
      return [lerp(L[i][0], L[i + 1][0], t), lerp(L[i][1], L[i + 1][1], t)];
    },
    ou = s => {
      if (s < long) return [xb + R_, ...le(s), 0];
      s -= long;
      if (s < tour) return [xb + R_ * cos(s / R_), L[5][0] - R_ * sin(s / R_), L[5][1], s / R_];
      s -= tour;
      if (s < long) return [xb - R_, ...le(long - s), PI];
      s -= long;
      return [xb - R_ * cos(s / R_), L[0][0] + R_ * sin(s / R_), L[0][1], PI + s / R_];
    },
    I = new Interieur({x: 0, z: 0, L: 0, D: 0, all: []}),
    n = 10;
  dessinerCabine(I, '#a83a30', 1);
  const g = geom(I.P, I.N, I.K);
  g.setIndex(I.I);
  const im = new T.InstancedMesh(g, meubleM, n);
  im.castShadow = im.receiveShadow = true;
  im.frustumCulled = false;
  A.G.add(im);
  MS.cabines = im;
  MS.cable = () => {
    for (let i = 0; i < n; i++) {
      // dans les gares, elles ralentissent : on triche sur l'avance, pas sur la distance
      const [x, z, h, a] = ou((gU.value * 2.1 + (i * total) / n) % total);
      _o.position.set(x, h - BRAS, z);
      _o.rotation.set(0, a, 0);
      _o.scale.setScalar(1);
      _o.updateMatrix();
      im.setMatrixAt(i, _o.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  };
  MS.cable();
}
/* ---- la place, son marché d'hiver, son grand sapin ---- */
function laPlaceMS(V_) {
  const {A, pose} = V_,
    {FP} = A;
  pose('sapinNoel', -5, 1, 0);
  {
    const k = 1.55,
      m = new T.Mesh(sapin(9, 11, 1).scale(k, k, k), MATIERE_SAPIN());
    m.position.set(-5, 0.35, 1);
    m.castShadow = m.receiveShadow = true;
    A.G.add(m);
  }
  FP.push([-7, -1, -3, 3]);
  for (const [x, z, q, c] of [
    [-21, 11.5, 2, '#a83a30'],
    [-15.5, 11.5, 2, '#3f6b4c'],
    [-10, 11.5, 2, '#2f5f78'],
    [12, 11.5, 2, '#a83a30'],
    [17.5, 11.5, 2, '#c98b2f'],
    [-21.5, -9.5, 1, '#3f6b4c'],
    [16, -6, 3, '#2f5f78']
  ]) {
    pose('chaletMarche', x, z, q, c);
    FP.push([x - 1.6, z - 1.6, x + 1.6, z + 1.6]);
  }
  for (const [x, z] of [
    [-25, -16],
    [-8, -16.5],
    [8, -16.5],
    [25.5, -2.5],
    [-25.5, 7],
    [-2, 15],
    [8, 15],
    [25, 15]
  ])
    pose('candelabre', x, z, 0, 2);
  for (const [x, z] of [
    [-13, -4],
    [5, 6.5],
    [9, -11]
  ])
    pose('brasero', x, z);
  for (const [x, z, q] of [
    [-13, -6.4, 0],
    [-13, -1.6, 2],
    [5, 9, 2],
    [11.6, -11, 3],
    [0.4, -7.6, 0]
  ])
    pose('bancPublic', x, z, q, 1.9, '#7b5035');
  for (const [x, z, q] of [
    [-16, 3.5, 0],
    [14, 2, 1]
  ]) {
    pose('table', x, z, q, 1.7, 0.8, BOISC, 0);
    for (const s of [-1, 1]) pose('banc', x + (q ? s * 0.85 : 0), z + (q ? 0 : s * 0.85), q, 1.6);
  }
  for (const [x, z, h] of [
    [-16, 6.6, 0.95],
    [21.5, 2.5, 0.9],
    [-9, -12, 0.85]
  ])
    pose('congere', x, z, 0, 1.3, h);
  pose('planDesPistes', -12, -16.6, 0);
  pose('fleche', 6.6, -18.4, 0, '#2f6f86', '#a83a30', '#26292d');
  pose('tonneau', 20.6, -7.4);
  pose('tonneau', 21.3, -8);
  pose('cageots', -18.4, -13.6, 0, 5);
}
/* ---- devant les pistes : l'école, la terrasse du bar, le jardin des neiges ---- */
function leFrontDeNeige(V_) {
  const {A, pose} = V_;
  plancher(V_, 23.6, -17.4, 29.9, -4.6, 0.3, 'n');
  for (const [x, z] of [
    [25.6, -15],
    [25.4, -11.4],
    [25.8, -7.4]
  ]) {
    pose.a(0.3, 'table', x, z, 1, 1.3, 0.8, BOISC, 1);
    for (const s of [-1, 1]) pose.a(0.3, 'chaise', x + s * 0.85, z, s > 0 ? 3 : 1);
  }
  pose.a(0.3, 'parasol', 27.6, -13.2, 0, '#a83a30');
  pose.a(0.3, 'parasol', 27.5, -9, 0, '#2f5f78');
  for (const [x, z] of [
    [24.5, -19.6],
    [27, -19.8]
  ])
    pose('chaiseLongue', x, z, 2, '#a83a30');
  pose('brasero', 21.6, -13.5);
  for (const [x, z, q, n] of [
    [12.4, -20.4, 0, 8],
    [-13.2, -21.5, 1, 7],
    [27.4, -22.6, 3, 6],
    [-1, -19.3, 0, 7]
  ])
    pose('skis', x, z, q, n);
  // le jardin des neiges
  for (const [x, z, q, c] of [
    [-45, -27, 0, '#a83a30'],
    [-50.5, -21.5, 1, '#3f6b4c'],
    [-40.5, -17, 3, '#2f5f78']
  ])
    pose('bonhomme', x, z, q, c);
  pose('igloo', -43.5, -21.5, 0, 2.1);
  pose('igloo', -37, -27.5, 1, 1.9);
  A.FP.push([-46.5, -24.5, -40.5, -18], [-40, -30.5, -33.5, -24.5]);
  for (const [x, z, q] of [
    [-47.5, -18.5, 1],
    [-46.6, -18, 0],
    [-35.5, -21.5, 1]
  ])
    pose('luge', x, z, q, VOLETS_MS[q]);
  pose('filetNeige', -42, -14.2, 0, 8);
  pose('filetNeige', -38.5, -33.5, 0, 6);
  pose('talus', -32.5, -20.5, 1, 4.5, 0.9, 1);
  // entre les deux, de quoi traverser sans rester à découvert
  for (const [x, z, q, l, h] of [
    [-9.5, -29, 0, 4.5, 1],
    [4, -31.5, 0, 5.4, 1.05],
    [8.6, -23.6, 1, 3.6, 0.95],
    [-4.6, -24.4, 0, 3.6, 0.9],
    [28.4, -28.5, 1, 4.5, 1],
    [37, -26, 0, 5, 1]
  ])
    pose('talus', x, z, q, l, h, x);
  pose('bonhomme', 1.4, -26.6, 0, '#c98b2f');
  pose('motoneige', 10.6, -31.4, 1, '#a83a30');
  pose('canon', 24.4, -36.4, 3);
  pose('canon', -11.4, -41, 0, '#2f6f86');
  // la cour du garage
  pose('dameuse', 44.2, -10.4, 1, '#a83a30');
  A.FP.push([41, -15, 47.5, -6]);
  pose('conteneur', 66, -17, 1, 6, '#5f7a68');
  A.FP.push([64, -21, 68, -13]);
  pose('pneus', 47.4, -17.2, 0, 4);
  pose('tonneau', 62.6, -16);
  pose('tonneau', 63.4, -16.7);
  pose('grumes', 66.5, -3.5, 1);
  garer(V_, 64.5, 5.5, 1.9, '#557a99');
}
/* ---- la montagne ---- */
function lesPistes(V_) {
  const {pose, A} = V_;
  // jalons, tous les neuf mètres, des deux côtés
  for (const [k, [p, l]] of [
    [PISTES_MS[0].slice(0, -1), 11.5],
    [PISTES_MS[1].slice(0, -1), 5]
  ].entries())
    for (let i = 0; i + 1 < p.length; i++) {
      const [a, b] = [p[i], p[i + 1]],
        L = hypot(b[0] - a[0], b[1] - a[1]),
        n = floor(L / 9);
      for (let j = 0; j < n; j++)
        for (const s of [-1, 1]) {
          const t = (j + 0.5) / n,
            x = lerp(a[0], b[0], t) - ((b[1] - a[1]) / L) * s * (l + 0.5),
            z = lerp(a[1], b[1], t) + ((b[0] - a[0]) / L) * s * (l + 0.5);
          if (z > -40 || pisteMS(x, z) < 0.3) continue;
          pose('jalon', x, z, 0, k ? '#2f6f86' : '#a83a30');
        }
    }
  for (const [x, z, k] of [
    [5, -82, 0],
    [13, -76.5, 1],
    [7, -70, 0],
    [12.5, -60.5, 1],
    [2.5, -55.5, 0],
    [3, -45, 1]
  ])
    pose('porteSlalom', x, z, 0, k ? '#2f5f78' : '#a83a30');
  // de quoi s'abriter dans la pente : rochers, bourrelets de neige, dameuse arrêtée
  const roc = (x, z, r, h, q = 0) => {
    pose('rocher', x, z, q, r, h, floor(hz(x, z) * 9));
    A.FP.push([x - r, z - r, x + r, z + r]);
  };
  // la falaise, à l'est
  for (const [x, z, r, h] of [
    [31.5, -51, 2.2, 2.6],
    [32.4, -55.5, 2.6, 3.2],
    [31.2, -60.5, 2.2, 2.5],
    [30.6, -66.5, 2.7, 3.3],
    [31.6, -72, 2.3, 2.7],
    [36, -49.4, 2.3, 2.6],
    [41.5, -48.6, 2.5, 3],
    [47.5, -47.6, 2.2, 2.6]
  ])
    roc(x, z, r, h, floor(hz(x, z, 3) * 4));
  for (const [x, z, r, h] of [
    [18.5, -81, 1.6, 1.5],
    [-9.5, -84, 1.5, 1.3],
    [-3, -73, 1.7, 1.5],
    [22.5, -67, 1.6, 1.5],
    [-12, -62, 1.8, 1.7],
    [20.5, -52, 1.7, 1.6],
    [-13.5, -49.5, 1.5, 1.4],
    [-30, -66, 2, 2],
    [-36, -56, 2.1, 2.2],
    [-44.5, -66.5, 1.7, 1.6],
    [-65, -72, 2.2, 2.4],
    [-66, -52, 1.9, 2],
    [-41, -88, 1.8, 1.8],
    [-57, -84, 2.4, 2.8],
    [34, -92, 2, 2.1],
    [29, -80, 1.7, 1.7],
    [64, -78, 2.3, 2.6],
    [78, -48, 2.3, 2.5],
    [82, -24, 2, 2.1],
    [63, -42, 1.8, 1.7]
  ])
    roc(x, z, r, h, floor(hz(x, z, 3) * 4));
  for (const [x, z, q, l, h] of [
    [10, -72.5, 0, 4.5, 1],
    [1.5, -64.5, 0, 4.5, 1],
    [15.5, -56.5, 0, 4.5, 1],
    [6.6, -49.2, 0, 5, 1.05],
    [-7.8, -44, 0, 4.5, 1],
    [-52, -73, 1, 3.6, 0.95],
    [-55, -54.5, 0, 3.6, 0.95],
    [-45, -41.5, 0, 4, 0.95]
  ])
    pose('talus', x, z, q, l, h, x);
  pose('dameuse', 17.5, -63.6, 1, '#c98b2f');
  A.FP.push([14, -68, 21, -59]);
  pose('canon', 24.6, -74, 3);
  pose('canon', -8.6, -56.5, 1, '#2f6f86');
  pose('filetNeige', 27.6, -58, 1, 10);
  pose('filetNeige', -12.8, -76, 1, 8);
  // le sommet
  for (const [x, z, q] of [
    [5, -88.6, 0],
    [13.6, -88.4, 0]
  ]) {
    pose('table', x, z, q, 1.7, 0.8, BOISC, 1);
    for (const s of [-1, 1]) pose('banc', x, z + s * 0.85, q, 1.6);
  }
  pose('skis', 17.6, -90.4, 3, 6);
  pose('chaiseLongue', 9, -87.4, 0, '#2f5f78');
  pose('planDesPistes', -11, -89.5, 0);
  pose('calvaire', -40.5, -99, 0);
  pose('bancPublic', -35.5, -100, 0, 1.9, '#7b5035');
  pose('motoneige', 23, -92, 1, '#2f6f86');
  pose('fleche', -16, -86.6, 0, '#26292d', '#2f6f86');
  pose('candelabre', -13.6, -93, 0, 1);
  pose('candelabre', 18.6, -87, 0, 1);
  pose('bucher', 16.3, -98, 1, 2.4);
  pose('talus', -5, -95, 1, 4, 1, 2);
  // autour de la cabane des pisteurs
  pose('motoneige', 41.2, -56.4, 1, '#a83a30');
  pose('luge', 42.3, -63.6, 1, '#c98b2f');
  pose('bucher', 47, -54.6, 0, 2.6);
  pose('caisse', 41.6, -61.6, 0, 0.9);
  pose('talus', 36.6, -58, 1, 4.5, 1, 3);
  pose('talus', 37.4, -66, 1, 4, 1, 5);
  pose('candelabre', 42, -54.5, 0, 1);
}
/* ---- le lac gelé ---- */
function leLacGele(V_) {
  const {A, pose} = V_;
  for (const [x, z, q, c] of [
    [78, 34, 0, '#8a4a3a'],
    [90.5, 42, 3, '#4f6d7e'],
    [76, 47.5, 1, '#6f7a55']
  ]) {
    pose('cabanon', x, z, q, c, '#5b6068');
    A.FP.push([x - 1.8, z - 1.8, x + 1.8, z + 1.8]);
  }
  for (const [x, z, q] of [
    [82.5, 35, 1],
    [86, 46, 0],
    [73, 40, 2],
    [80, 51, 3]
  ])
    pose('trouGlace', x, z, q);
  for (const [x, z, r, h] of [
    [66, 28, 2, 1.9],
    [100, 30, 2.3, 2.3],
    [98, 54, 2, 2.1],
    [70, 53.5, 1.7, 1.5],
    [85, 60, 2.1, 2],
    [84, 20.5, 2, 1.9]
  ]) {
    pose('rocher', x, z, 1, r, h, floor(hz(x, z) * 9));
    A.FP.push([x - r, z - r, x + r, z + r]);
  }
  for (const [x, z, q, l] of [
    [84, 39.5, 0, 4],
    [71.5, 34.5, 1, 4],
    [92, 35, 1, 3.6]
  ])
    pose('talus', x, z, q, l, 0.95, x);
  // le ponton, pris dans la glace, et une barque retournée
  {
    const x0 = 62,
      y = -2.12;
    plancher(V_, x0, 50.6, x0 + 10, 53, y, '');
    for (let i = 0; i <= 4; i++) for (const z of [50.7, 52.9]) A.deco('wood', x0 + 0.3 + i * 2.35, y + 0.1, z, 0.2, 1.5, 0.2, '#5a3d28');
  }
  pose('tonneau', 66.4, 59.2);
  pose('bucher', 65, 69, 2, 2.2);
  pose('candelabre', 60, 54.6, 0, 1);
  pose('bancPublic', 64.5, 41, 1, 1.9, '#7b5035');
  pose('motoneige', 68.5, 62.5, 0, '#3f6b4c');
}
/* ---- l'ouest : la terrasse, la chapelle, la galerie contre les avalanches ---- */
function lOuest(V_) {
  const {A, pose} = V_,
    {deco} = A;
  for (const [x, z, q, l] of [
    [-57.6, -12.5, 0, 4],
    [-82.4, 3, 1, 4],
    [-71, -28.5, 0, 5],
    [-83, -18.6, 1, 4],
    [-71.5, 8.5, 0, 4]
  ])
    pose('talus', x, z, q, l, 0.95, x);
  pose('bucher', -84.8, 1.8, 0, 2.6);
  pose('bucher', -59.3, -23, 1, 2.6);
  pose('motoneige', -73, -11.5, 1, '#2f6f86');
  pose('luge', -68.6, -14.4, 1, '#a83a30');
  pose('bonhomme', -70, 7.2, 1, '#3f6b4c');
  pose('cabanon', -66, -32, 0, '#7b5035', '#5b6068');
  A.FP.push([-68, -34, -64, -30]);
  garer(V_, -83.5, -23.5, 1.3, '#a8503f');
  garer(V_, -74.5, -5.6, 1.65, '#8fa3ad');
  for (const [x, z] of [
    [-74.8, 4.4],
    [-75, -20],
    [-62, 21.6],
    [-44, 24.6],
    [-26, 18.4],
    [-50, 43]
  ])
    pose('candelabre', x, z, 0, 1);
  for (const [x, z, r, h] of [
    [-98, -14, 2.3, 2.5],
    [-94, -34, 2.2, 2.3],
    [-52, 4, 2, 1.9],
    [-50, -8, 1.9, 1.8],
    [-97, 12, 2.1, 2.2],
    [-76, 42, 1.9, 1.8],
    [-70, 56, 2.2, 2.3]
  ]) {
    pose('rocher', x, z, 0, r, h, floor(hz(x, z) * 9));
    A.FP.push([x - r, z - r, x + r, z + r]);
  }
  // autour de la chapelle
  pose('bancPublic', -47.6, 51.6, 1, 1.9, '#7b5035');
  pose('talus', -46, 44.5, 1, 3.6, 0.9, 4);
  pose('monument', -45, 53, 0);
  A.FP.push([-46.5, 51, -43.5, 55]);
  // la galerie : mur plein contre la pente, piliers sur la vallée, une dalle chargée de neige
  {
    const [x0, x1, z0, z1] = GALERIE,
      x = (x0 + x1) / 2,
      l = x1 - x0,
      y = 0.25;
    box('stone', x, y + 2.4, z0 + 0.3, l, 4.9, 0.6, '#a5a49d', {hard: 1});
    box('stone', x, y + 4.95, (z0 + z1) / 2 + 0.3, l + 0.6, 0.5, z1 - z0 + 1.4, '#9a9992', {hard: 1});
    for (let i = 0; i <= 5; i++) {
      const X = x0 + 0.5 + (i * (l - 1)) / 5;
      box('stone', X, y + 2.35, z1 - 0.1, 0.8, 4.8, 0.8, '#aeada6', {hard: 1});
      deco('stone', X, y + 4.5, (z0 + z1) / 2, 0.5, 0.5, z1 - z0, '#908f88');
    }
    for (const [u, c] of [
      [-7, 3],
      [1, 2],
      [8, 3]
    ]) {
      deco('steel', x + u, y + 4.16, (z0 + z1) / 2, 1.3, 0.12, 0.3, '#ffdc7a');
      MS.feux.push({x: x + u, y: y + 2.9, z: (z0 + z1) / 2, sorte: 'auvent', tous: 1, c});
    }
    for (const u of [-7.5, 0.5, 6]) pose('bande', x + u, z1 - 0.1, 0, 3);
    pose.a(y + 5.2, 'congere', x - 6, z0 + 1.6, 0, 3, 1.3);
    pose.a(y + 5.2, 'congere', x + 1, z0 + 2, 0, 3.4, 1.5);
    pose.a(y + 5.2, 'congere', x + 7, z0 + 1.4, 0, 2.8, 1.2);
    A.FP.push([x0 - 1, z0 - 1, x1 + 1, z1 + 1]);
    M_abri({x, z: (z0 + z1) / 2 + 0.3}, l / 2 + 0.3, (z1 - z0) / 2 + 0.7, () => y + 4.9);
  }
  garer(V_, -97, 31.4, 0.06, '#d3c7a9');
}
/* ---- le sud : la patinoire, le parking, la route ---- */
function leSudMS(V_) {
  const {A, pose} = V_;
  {
    const [a, b, c, d] = PATIN_MS,
      n = (c - a) / 4;
    for (let i = 0; i < n; i++)
      for (const z of [b, d]) {
        // deux entrées, en face l'une de l'autre
        if ((z === b && i === 1) || (z === d && i === n - 2)) continue;
        pose('bande', a + 2 + i * 4, z, z === b ? 0 : 2, 4);
      }
    for (const [x, q] of [
      [a, 1],
      [c, 3]
    ])
      for (let j = 0; j < 3; j++) {
        const l = (d - b) / 3;
        if (j === 1 && x === a) continue;
        pose('bande', x, b + l * (j + 0.5), q, l);
      }
    pose('cage', a + 2.4, (b + d) / 2, 1);
    pose('cage', c - 2.4, (b + d) / 2, 3);
    for (const x of [a - 0.9, c + 0.9]) for (const z of [b - 0.9, d + 0.9]) pose('candelabre', x, z, 0, 1, 5);
    for (const [x, z, q, l] of [
      [22.5, 33.6, 1, 3.4],
      [29.5, 38.6, 1, 3.4]
    ])
      pose('bande', x, z, q, l);
    A.FP.push([a - 1.5, b - 1.5, c + 1.5, d + 1.5]);
    pose('cabanon', 10.4, 39.8, 1, '#a83a30', '#5b6068');
    A.FP.push([8.6, 38, 12.2, 41.6]);
    pose('bancPublic', 11.6, 32, 3, 1.9, '#7b5035');
    pose('brasero', 9.6, 34.8);
  }
  pose('bus', 30, 85.4, 0, '#a83a30');
  A.FP.push([24.5, 83.4, 35.5, 87.4]);
  for (const [x, z, a, c] of [
    [21.6, 72.6, 1.5, '#a8503f'],
    [25, 72.4, 1.62, '#8fa3ad'],
    [31.6, 72.8, 1.56, '#d3c7a9'],
    [38, 72.5, 1.5, '#557a99'],
    [41.4, 82, 1.6, '#4a4038'],
    [21.5, 82.4, 1.55, '#7d8a5c'],
    [3.6, 97, 0.9, '#b8924c'],
    [-4.4, 27.4, 1.6, '#6d9088']
  ])
    garer(V_, x, z, a, c);
  for (const [x, z, q, l, h] of [
    [32, 68.4, 0, 6, 1.05],
    [41, 68.6, 0, 6, 1.05],
    [47.6, 76, 1, 6, 1.1],
    [30, 92, 0, 7, 1.1],
    [-4.6, 44, 1, 4, 0.9],
    [5, 48, 1, 4, 0.9],
    [-4.8, 82, 1, 5, 1],
    [8.4, 86, 1, 5, 1],
    [-20, 25.4, 0, 4, 0.85],
    [30, 25.5, 0, 4, 0.85],
    [50, 25.6, 0, 5, 0.9],
    [-24, 44.6, 1, 4, 0.95],
    [-34, 50, 0, 5, 1]
  ])
    pose('talus', x, z, q, l, h, x);
  // la route est coupée
  for (const [x, z, q] of [
    [0.6, 101, 0],
    [3, 101.4, 0],
    [5.4, 100.8, 0]
  ])
    pose('chevalet', x, z, q);
  pose('fourgon', -1.5, 90.5, 1, '#e6e2d6', '#a83a30');
  A.FP.push([-3.5, 87, 0.5, 94]);
  for (const [x, z] of [
    [-5, 26],
    [5.6, 52],
    [-5, 64],
    [6, 72],
    [14.5, 80.5],
    [46.6, 70],
    [44, 25.5],
    [60.5, 22],
    [62.4, -8]
  ])
    pose('candelabre', x, z, 0, 1);
  pose('bucher', 20, 54.8, 1, 2.6);
  pose('bucher', -19.5, 68, 1, 2.6);
  pose('bucher', 52.4, 34, 1, 2.6);
  pose('bonhomme', -18, 46.5, 1, '#2f5f78');
  pose('bonhomme', 39.4, 47.6, 0, '#a83a30');
  pose('luge', -6.6, 55.4, 0, '#3f6b4c');
  pose('cabanon', -24, 62, 1, '#6f4a34', '#5b6068');
  A.FP.push([-26, 60, -22, 64]);
  pose('abri', -7, 78.5, 1);
  A.FP.push([-9, 76, -5.4, 81]);
  for (const [x, z, r, h] of [
    [-30, 72, 2, 2],
    [-44, 66, 2.1, 2.1],
    [55, 80, 2.2, 2.3],
    [30, 99, 2, 2],
    [-20, 92, 2.1, 2.2],
    [72, 84, 2.3, 2.4],
    [-60, 84, 2.2, 2.3]
  ]) {
    pose('rocher', x, z, 0, r, h, floor(hz(x, z) * 9));
    A.FP.push([x - r, z - r, x + r, z + r]);
  }
}
/* ---- les sapins ---- */
function laForet({A, sapins}) {
  const {rr, dansFP} = A,
    libre = (x, z, m) => {
      if (rueMS(x, z) < 1.7 + m || pisteMS(x, z) < 1.6 + m || lacMS(x, z) < 1.12 || dansFP(x, z, 1.5 + m)) return false;
      if (auRect(PLACE_MS, x, z) < 1 || auRect([-15, -42, 12, -17], x, z) < 0.5 || auRect([17, 69, 47, 91], x, z) < 1) return false;
      // le couloir de la télécabine, et le plateau du sommet, dégagé
      return (
        !(abs(x + 22) < 4.6 && z < -36) &&
        !(z < -84 && z > -103 && abs(x + 4) < 32) &&
        !sapins.some(s => hypot(s[0] - x, s[2] - z) < 2.5 + m)
      );
    },
    planter_ = (x, z, s, m = 0) => {
      if (!libre(x, z, m)) return;
      const y = MS.hf(x, z);
      sapins.push([x, y - 0.1, z, s]);
      if (max(abs(x), abs(z)) < 107) box('wood', x, y + 1.9, z, 0.42 * s, 4, 0.42 * s, '#5a4636', {ghost: 1});
    },
    // où la forêt est épaisse : les pentes, les bords de la carte ; jamais au milieu du village
    bois = (x, z) => {
      const d = max(
        smooth(-38, -52, z) * smooth(30, 46, abs(x + 2)),
        smooth(84, 98, abs(x)) * smooth(0, 30, abs(z - 34)),
        smooth(74, 92, z) * smooth(8, 30, abs(x - 4)),
        smooth(-22, -44, x) * smooth(46, 66, z),
        smooth(48, 66, x) * smooth(66, 82, z),
        smooth(66, 84, x) * smooth(16, -6, z)
      );
      return d * smooth(0.28, 0.52, vn(x * 0.06 + 40, z * 0.06 + 11));
    };
  for (let i = 0; i < 5200; i++) {
    const x = rr(-110, 110),
      z = rr(-110, 110),
      q = R(),
      s = rr(0.8, 1.55);
    if (q < bois(x, z)) planter_(x, z, s);
  }
  // quelques-uns dans le village
  for (const [x, z, s] of [
    [-27.5, -20, 1.1],
    [-43.5, -8, 1.2],
    [-44, 8, 1],
    [-47, 16, 1.15],
    [29, 17.4, 1],
    [43, 3, 1.2],
    [44, -2, 0.9],
    [40, 42, 1.1],
    [49.5, 44.5, 1.25],
    [-25, 37, 1],
    [-44, 36, 1.3],
    [-20, 58, 1.1],
    [21, 48, 1],
    [6.4, 60, 1.05],
    [-58, 10, 1.2],
    [-54, -27, 1.3],
    [-57, -5, 1],
    [-94, -18, 1.3],
    [-93, 5, 1.2],
    [-61, 41, 1.2],
    [-62, 54, 1.1],
    [-47, 58, 1],
    [50, 52, 1.2],
    [56, 46, 1],
    [12, -35.5, 1.1],
    [30, -34, 1.25],
    [36.5, -33, 1.05],
    [25, -46, 1.2],
    [27.4, -51, 1],
    [-28.4, -44, 1.15],
    [-30.6, -49, 1.3],
    [-29, -78, 1.1]
  ])
    planter_(x, z, s, -0.8);
  for (let i = 0; i < 1500; i++) {
    const a = R() * 6.28,
      r = rr(112, 164),
      x = cos(a) * r,
      z = sin(a) * r,
      s = rr(0.9, 1.7);
    if (max(abs(x), abs(z)) > 111 && vn(x * 0.04, z * 0.04) > 0.36) planter_(x, z, s);
  }
}
/* ---- la fin du chantier ---- */
function finirStation(V_) {
  const {A, cars, pose, sapins} = V_,
    {G, FP, dehors} = A;
  {
    const b = {x: 0, z: 0, L: 0, D: 0, all: [], toujours: 1},
      I = new Interieur(b);
    for (const [x, z, q] of [
      [17.5, -14, 0],
      [-26, 13.5, 1],
      [-4, 36.5, 1],
      [55, 42, 3],
      [-71, -2.5, 3],
      [-5, -100, 0]
    ]) {
      const a = (q * PI) / 2,
        y = MS.hf(x, z),
        en = d => [x + d * sin(a), z + d * cos(a)],
        [vx, vz] = en(-0.35),
        [ax, az] = en(1.45);
      I.meubleA(y - 0.02, 'marchand', x, z, q);
      MS.etals.push({x, z, y, vx, vz, ax, az, yaw: a + PI});
      FP.push([x - 2.4, z - 2.4, x + 2.4, z + 2.4]);
    }
    I.fin(G);
    dehors.push(b);
  }
  pose.fin();
  A.poserToits();
  A.achever(cars);
  planterSapins(MS, sapins);
  MS.sapins = sapins;
  peindreRelief(MS);
  flocons(MS);
  traces(MS);
  guirlandes(MS, [
    [[-25, 4.3, -16], [-5, 5.6, 1], 1],
    [[-8, 4.3, -16.5], [-5, 5.6, 1], 0.8],
    [[8, 4.3, -16.5], [-5, 5.6, 1], 1],
    [[-25.5, 4.3, 7], [-5, 5.6, 1], 1],
    [[-2, 4.3, 15], [-5, 5.6, 1], 0.7],
    [[8, 4.3, 15], [-5, 5.6, 1], 0.9],
    [[25, 4.3, 15], [8, 4.3, 15], 0.9],
    [[25.5, 4.3, -2.5], [8, 4.3, -16.5], 1.1],
    [[13.1, 4.9, 28.1], [38.9, 4.9, 43.9], 1.1],
    [[13.1, 4.9, 43.9], [38.9, 4.9, 28.1], 1.1]
  ]);
  carteDeLaStation(cars);
  for (const b of blds) MS.poi.push({x: b.x, z: b.z});
  MS.poi.push(
    {x: -5, z: -8},
    {x: 14, z: 4},
    {x: 2, z: -28},
    {x: 8, z: -62},
    {x: 4, z: -86},
    {x: -42, z: -24},
    {x: 26, z: 36},
    {x: 32, z: 78},
    {x: 82, z: 40},
    {x: -94, z: 33},
    {x: 45, z: -12},
    {x: -56, z: -60},
    {x: 2, z: 92}
  );
}
// la petite carte, vue de dessus : la neige, les pentes ombrées, les rues, les toits
function carteDeLaStation(cars) {
  const cm = (MS.map = document.createElement('canvas'));
  cm.width = cm.height = 960;
  const g = cm.getContext('2d'),
    k = 4,
    u = v => (v + 120) * k,
    im = g.createImageData(480, 480),
    d = im.data,
    mel = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  for (let j = 0; j < 480; j++)
    for (let i = 0; i < 480; i++) {
      const x = i / 2 - 120 + 0.25,
        z = j / 2 - 120 + 0.25,
        h = MS.hf(x, z),
        // éclairée du nord-ouest, comme une carte de montagne
        om = clamp((MS.hf(x + 1.2, z + 1.2) - h) * 0.55, -0.5, 0.5),
        niv = abs((((h / 2) % 1) + 1) % 1);
      let c = [214, 224, 236];
      if (pisteMS(x, z) < 0) c = [232, 238, 246];
      if (min(rueMS(x, z), auRect([18, 70, 46, 90], x, z)) < 0) c = [176, 181, 189];
      if (auRect(PLACE_MS, x, z) < 0) c = [160, 154, 146];
      if (lacMS(x, z) < 1 || auRect(PATIN_MS, x, z) < 0) c = [134, 182, 206];
      else if (h > 0.6 && niv < 0.07) c = mel(c, [120, 138, 166], 0.5);
      c = om > 0 ? mel(c, [112, 130, 164], om * 1.3) : mel(c, [255, 255, 255], -om);
      d.set([...c, 255], (j * 480 + i) * 4);
    }
  const t = document.createElement('canvas');
  t.width = t.height = 480;
  t.getContext('2d').putImageData(im, 0, 0);
  g.drawImage(t, 0, 0, 960, 960);
  for (const [x, , z, s] of MS.sapins) {
    g.fillStyle = '#5d7a70';
    g.beginPath();
    g.arc(u(x), u(z), 4.6 * s, 0, 7);
    g.fill();
  }
  const rect = (a, b, c, e, f, s) => {
    g.fillStyle = f;
    g.fillRect(u(a), u(b), (c - a) * k, (e - b) * k);
    g.strokeStyle = s;
    g.lineWidth = 1.5;
    g.strokeRect(u(a), u(b), (c - a) * k, (e - b) * k);
  };
  rect(GALERIE[0], GALERIE[2], GALERIE[1], GALERIE[3], '#a5a49d', '#6d6c66');
  for (const b of MS.blds) rect(b.x - b.nx, b.z - b.nz, b.x + b.nx, b.z + b.nz, '#94604a', '#4f362c');
  g.strokeStyle = '#3a3f46';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(u(-22), u(-33));
  g.lineTo(u(-22), u(-95));
  g.stroke();
  for (const [x, , z] of cars) {
    g.fillStyle = '#6a6f78';
    g.fillRect(u(x) - 5, u(z) - 5, 10, 10);
  }
}
