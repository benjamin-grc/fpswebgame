/* ---- au sud du canal : la brasserie, deux ateliers, le square, la piscine, les garages ---- */
function leSud(V_) {
  const {A, immeuble, pose} = V_,
    {deco, panneau, maison, toit} = A,
    B = '#a8674e',
    // toits en dents de scie : une pente de zinc, une face de verre au nord
    dents = (x0, z0, x1, z1, y, pas, h) => {
      const k = new Mk(),
        v = new Mk(),
        n = Math.round((x1 - x0) / pas),
        l = (x1 - x0) / n,
        L = z1 - z0,
        a = Math.atan2(h, l);
      for (let i = 0; i < n; i++) {
        const x = x0 + i * l;
        k.add(new T.BoxGeometry(hypot(l, h), 0.14, L), 'x', x + l / 2, y + h / 2, (z0 + z1) / 2, 0, 0, a);
        v.add(new T.BoxGeometry(0.12, h, L), 'x', x + l - 0.06, y + h / 2, (z0 + z1) / 2);
        for (const s of [-1, 1]) {
          const f = new T.Shape();
          f.moveTo(0, 0);
          f.lineTo(l, 0);
          f.lineTo(l, h);
          k.add(new T.ExtrudeGeometry(f, {depth: 0.16, bevelEnabled: false}), 'x', x, y, (s < 0 ? z0 : z1) - 0.08);
        }
        for (let q = z0 + 1; q < z1; q += 2) deco('steel', x + l, y + h / 2, q, 0.1, h, 0.1, '#4a5560');
        if (hz(x, z0) < 0.7) MV.vitres.push([x + l + 0.012, y + h / 2, (z0 + z1) / 2, L - 0.4, h - 0.3, PI / 2, 1]);
        box('zinc', x + l / 2, y + h * 0.35, (z0 + z1) / 2, l, h * 0.7, L, '#000', {ghost: 1, hard: 1});
      }
      const b = {x: (x0 + x1) / 2, z: (z0 + z1) / 2, toits: []};
      toit('zinc', b, k, '#74828a');
      toit('verre', b, v, '#6d8490');
    };
  /* la brasserie */
  maison(-80, 86, 14, 10, 2, {
    front: 2,
    m: 'brique',
    col: B,
    nef: 1,
    hall: 1,
    ville: 1,
    solide: 1,
    brut: 1,
    toit: 'plat',
    parapet: 0.3,
    tile: '#9a9488',
    sig: [
      ['f.GG.f.f.f.GG.', 'f.f.P...f.', '.f.f.P.f.f.f.f', 'f.f.f...f.'],
      ['f.f.f.f.f.f.f.', 'f.f.f.f.f.', '.f.f.f.f.f.f.f', 'f.f.f.f.f.']
    ],
    decor: [
      ...[-11, -7, -3].flatMap(u => [
        ['cuve', u, -6.6, 0, 1.6, 3],
        ['cuve', u, -2.4, 0, 1.6, 3]
      ]),
      ['cuve', 6.6, -6.4, 0, 2, 3.4],
      ['cuve', 10.2, -6.8, 0, 1.4, 2.8],
      ['tonneau', 12.6, -8.6],
      ['tonneau', 13, -7.6],
      ['tonneau', 12.4, -6.8],
      ['tonneau', 13, -5.8],
      ['etagere', 13.55, -2.6, 3, 3, 'bouteilles'],
      ['caisse', 11.4, 3.4, 0, 0.9, 2],
      ['caisse', 10.4, 3.2, 0, 0.8, 2],
      ['caisse', 11, 4.6, 0, 0.8],
      ['cageots', 5, 0.6],
      ['cageots', 5.8, 0.4, 0, 4],
      ['sacs', 2.4, 0.4, 0, 6],
      ['sacs', 0.4, 0.6, 0, 5],
      ['etabli', -13.5, 4, 1, 2.6],
      ['bureau', -11.6, 9.4, 2, 1.4],
      ['table', 1, 5.4, 0, 2.2, 1, BOIS, 0]
    ]
  });
  fermes(A, -93.6, 76.6, -66.4, 95.4, 6, 4, '#4a5560', 2);
  dents(-93.6, 76.6, -66.4, 95.4, 6.2, 5.44, 2.4);
  panneau('BRASSERIE DU CANAL', '#7d2f2a', -80, 5.2, 75.78, 10, PI);
  // la cheminée et les silos
  {
    const k = new Mk();
    k.add(new T.CylinderGeometry(1.05, 1.7, 22, 14), 'x', -60, 11, 90);
    k.add(new T.CylinderGeometry(1.35, 1.35, 1, 14), 'x', -60, 21.6, 90);
    toit('brique', {x: -60, z: 90, toits: []}, k, '#a8674e');
    box('brique', -60, 6, 90, 2.6, 12, 2.6, '#000', {ghost: 1, hard: 1});
    deco('stone', -60, 0.4, 90, 4, 0.8, 4, '#bfb096');
    MV.smokes.push(V(-60, 23, 90));
    const c = new Mk();
    for (const z of [79.5, 84.4]) {
      c.add(new T.CylinderGeometry(1.8, 1.8, 6.4, 14), 'x', -60.4, 4, z);
      c.add(new T.ConeGeometry(1.95, 1.2, 14), 'x', -60.4, 7.8, z);
      for (const s of [-1, 1]) for (const t of [-1, 1]) deco('steel', -60.4 + s * 1.2, 0.5, z + t * 1.2, 0.2, 1, 0.2, '#4a5560');
      box('zinc', -60.4, 3.8, z, 3, 7.6, 3, '#000', {ghost: 1, hard: 1});
      deco('steel', -63.4, 6.4, z, 5.6, 0.36, 0.36, '#8b9298');
    }
    toit('zinc', {x: -60, z: 82, toits: []}, c, '#a3adb2');
  }
  for (const [n, x, z, q, ...o] of [
    ['fourgon', -86, 74.9 + 1.2, 0, '#e6decb', '#7d2f2a'],
    ['tonneau', -64.6, 76.4],
    ['tonneau', -63.8, 76],
    ['tonneau', -64.2, 77.2],
    ['cageots', -65, 94.4, 0, 5],
    ['caisse', -62, 95.6, 0, 0.9, 2],
    ['conteneur', -57.4, 95, 1, 4.6, '#7a4a3a']
  ])
    if (n !== 'fourgon') pose(n, x, z, q || 0, ...o);
  /* les ateliers : une menuiserie, un garage */
  maison(-37, 86, 9, 8, 1, {
    front: 2,
    m: 'brique',
    col: '#b08063',
    hall: 1,
    ville: 1,
    solide: 1,
    brut: 1,
    attic: false,
    nochim: 1,
    sl: 0.4,
    couv: 'zinc',
    roof: '#8795a0',
    tile: '#a39c8c',
    sig: [['f.GG.GG.f', 'f...P.f.', '...Pf....', 'f.f..f.f']],
    decor: [
      ['etabli', -6, -7.5, 0, 2.6],
      ['etabli', -2.6, -7.5, 0, 2.6],
      ['etabli', 8.5, 2.6, 3, 2.6],
      ['grumes', 4.6, -3.4, 0],
      ['bucher', 6.6, -7.45, 0, 2.6],
      ['parpaings', -7, 3.6, 1, 3],
      ['caisse', -7.6, -3, 0, 0.9, 2],
      ['chevalet', -2, -1.6, 0],
      ['chevalet', -2, -0.2, 0],
      ['table', 0.6, 1.4, 0, 2.2, 1, BOIS, 0],
      ['lampe', 0.6, 1.4, 0, EMAIL],
      ['lampe', -4, -5, 0, EMAIL],
      ['tonneau', 8.2, 6.6]
    ]
  });
  fermes(A, -45.6, 78.6, -28.4, 93.4, 4.4, 3);
  panneau('MENUISERIE', '#6b4a2c', -37, 2.86, 77.78, 4.4, PI);
  maison(-18, 86, 8, 8, 1, {
    front: 2,
    m: 'brique',
    col: '#9f7a62',
    hall: 1,
    ville: 1,
    solide: 1,
    brut: 1,
    attic: false,
    nochim: 1,
    sl: 0.4,
    couv: 'zinc',
    roof: '#7d8b96',
    tile: '#8d8f90',
    sig: [['f.GGGG.f', 'f.f.P.f.', '...P.f.f', 'f....f.f']],
    decor: [
      ['etabli', -4.8, -7.5, 0, 2.2],
      ['casiers', -1.2, -7.5, 0, 3],
      ['etabli', 5.6, -7.5, 0, 2.2],
      ['moteur', 3.4, -3.4, 1],
      ['pneus', -7, 3, 0, 5],
      ['pneus', -7, 4, 0, 3],
      ['pneus', 7, 5.4, 0, 4],
      ['tonneau', 7, 3.6],
      ['tonneau', 7.1, 2.8],
      ['affiches', -7.6, -2.4, 1, 1.2],
      ['lampe', 0, 1, 0, EMAIL],
      ['lampe', 0, -4, 0, EMAIL]
    ]
  });
  fermes(A, -25.6, 78.6, -10.4, 93.4, 4.4, 3);
  panneau('GARAGE DU CANAL', '#35506e', -18, 2.86, 77.78, 5, PI);
  voiture(V_, -20.6, 84.4, PI / 2, '#b8924c', 0.06);
  voiture(V_, -13.6, 95.6 + 0.2, 0.1, '#6d9088');
  for (const [n, x, z, q, ...o] of [
    ['grumes', -34, 96.2, 0],
    ['bucher', -44, 95.6, 0, 2.8],
    ['caisse', -28, 95.6, 0, 0.9, 2],
    ['pneus', -24, 95.6, 0, 4],
    ['tonneau', -23, 95.8],
    ['caisse', -47, 77.2, 0, 0.8, 1],
    ['velo', -27, 77.4, 1]
  ])
    pose(n, x, z, q || 0, ...o);
  /* le petit square, au bout de l'avenue */
  for (const [n, x, z, q, ...o] of [
    ['colonne', 0, 87.6],
    ['bancPublic', -5, 84, 1],
    ['bancPublic', 5, 84, 3],
    ['bancPublic', -5, 91, 1],
    ['bancPublic', 5, 91, 3],
    ['jardiniere', 0, 93.6, 0, 2.6],
    ['jardiniere', 0, 81.4, 0, 2.6],
    ['abri', 5, 77, 2, '#4a7060'],
    ['poubelle', -6, 79]
  ])
    pose(n, x, z, q || 0, ...o);
  /* la piscine, en travaux : le grand bassin est à sec */
  maison(28, 87, 18, 10, 2, {
    front: 2,
    m: 'enduit',
    col: '#e6e8e0',
    nef: 1,
    hall: 1,
    ville: 1,
    solide: 1,
    brut: 1,
    dirt: 1,
    toit: 'plat',
    parapet: 0.6,
    vol: '#4f8088',
    sig: [
      ['V.VV.VVV.GG.VV.VV.', '.V.V.P.V.V', '.VV.VV...VV.VV.VV.', '.V.V.V.V.V'],
      ['f.ff.fff.ff.ff.ff.', '.f.f.f.f.f', '.ff.ff.f.ff.ff.ff.', '.f.f.f.f.f']
    ],
    decor: [
      ['plongeoir', -14.4, 0, 1],
      ['guichet', 3.4, 7.2, 0, 3],
      ['cabine', 16.8, 7.4, 3],
      ['cabine', 16.8, 6.2, 3, '#c9a45a'],
      ['cabine', 16.8, 5, 3],
      ['cabine', 16.8, 3.8, 3, '#c9a45a'],
      ['casiers', 17.5, -4.6, 3, 4],
      ['chaiseLongue', -15.4, 6.4, 1],
      ['chaiseLongue', -15.4, 7.8, 1, '#c9a45a'],
      ['chaiseLongue', -15.4, -7, 1],
      ['chaiseLongue', 15, -7.2, 3, '#c9a45a'],
      ['plante', 17.2, -8.8],
      ['plante', -17.2, 9],
      ['conteneur', 6, -7.9, 0, 4, '#4f8088', 0],
      ['parpaings', -3, -8.4, 0, 4]
    ]
  });
  // le carrelage du bord, les lignes d'eau peintes au fond, les échelles
  {
    const [X0, Z0, X1, Z1] = [16, 82, 40, 92];
    for (const [x, z, w, l] of [
      [28, Z0 - 0.3, 25.2, 0.6],
      [28, Z1 + 0.3, 25.2, 0.6],
      [X0 - 0.3, 87, 0.6, 10],
      [X1 + 0.3, 87, 0.6, 10]
    ])
      deco('stone', x, 0.012, z, w, 0.05, l, '#4f8088');
    deco('stone', 28, 0.0, 78.4, 35, 0.06, 2.6, '#dfe5dc');
    marchesVille(A, 16, 82, 21, 92, 'x', 0, -1.4, ['#a5cbc6', '#98c0bb']);
    for (let i = 1; i < 5; i++) deco('stone', 30.6, -1.39, Z0 + i * 2, 18.6, 0.03, 0.16, '#3f6f78');
    for (const z of [83.2, 90.8]) for (const s of [-0.22, 0.22]) deco('steel', X1 - 0.1, 0, z + s, 0.05, 1.9, 0.05, '#c9ccc6');
    pose.a(-1.4, 'parpaings', 34, 85, 0, 4);
    pose.a(-1.4, 'sacs', 29.6, 90, 0, 5);
    pose.a(-1.4, 'caisse', 36.6, 89.4, 0, 0.9, 2);
    pose.a(-1.4, 'betonniere', 25.6, 84.4, 0.6);
    pose.a(-1.4, 'chevalet', 32, 84, 1);
    // des hublots au plafond
    for (let i = 0; i < 6; i++) for (const z of [83, 87, 91]) deco('steel', 14 + i * 5.6, 5.82, z, 2.2, 0.06, 1.6, '#dcebf0');
    // une échelle de chantier au grand bain, pour en sortir
    for (let i = 0; i < 5; i++)
      box('wood', X1 - 0.45 - i * 0.34, -1.4 + (0.28 * (5 - i)) / 2, 87, 0.36, 0.28 * (5 - i), 1.6, i % 2 ? '#a8804f' : '#96703f', {
        hard: 1
      });
  }
  fermes(A, 10.6, 77.6, 45.4, 96.4, 5.9, 4, '#e6e8e0');
  panneau('PISCINE MUNICIPALE', '#3f6f78', 28, 4.9, 76.78, 9, PI);
  for (let i = 0; i < 4; i++) {
    const x = 13.5 + i * 9.6;
    deco('metal', x, 6.7, 90, 2.6, 1, 1.6, '#c9ccc6');
  }
  /* les garages */
  immeuble(56, 80, 66, 92, {n: 2, f: 'n', dos: 'oe', toit: 'plat', rdc: 'boutique', bal: 0, m: 'enduit'});
  maison(76, 86, 8, 6, 1, {
    front: 2,
    m: 'enduit',
    col: '#dfe3da',
    hall: 1,
    ville: 1,
    solide: 1,
    brut: 1,
    toit: 'plat',
    parapet: 0.6,
    tile: '#8d8f90',
    vol: '#a8321f',
    sig: [['f.GGGG.f', '..P.f.', '...P.f..', '.f.f..']],
    decor: [
      ['etabli', -5, -5.5, 0, 2.4],
      ['casiers', -1.4, -5.5, 0, 3],
      ['etabli', 5.4, -5.5, 0, 2.2],
      ['moteur', 3, -2.4, 0],
      ['pneus', -7.2, 1.4, 0, 5],
      ['pneus', 7.2, 3.6, 0, 4],
      ['tonneau', 7.2, -3.4],
      ['caisse', -7, 4.4, 0, 0.9, 2],
      ['lampe', 0, 1, 0, EMAIL]
    ]
  });
  panneau('GARAGE DE L’EST', '#a8321f', 76, 3.2, 79.78, 5, PI);
  immeuble(86, 80, 95, 92, {n: 2, f: 'n', dos: 'oes', toit: 'plat', rdc: 'boutique', bal: 0, m: 'enduit'});
  voiture(V_, 74, 85, PI / 2, '#4a4038', 0.06);
  voiture(V_, 90, 95.6, 0.1, '#4f6d7e');
  voiture(V_, 60, 95.4, -0.1, '#a8503f');
  for (const [n, x, z, q, ...o] of [
    ['conteneur', 72, 95.6, 0, 6, '#5f7a68'],
    ['pneus', 78, 94.4, 0, 5],
    ['pneus', 79, 94.6, 0, 3],
    ['caisse', 82, 95.4, 0, 0.9, 2],
    ['tonneau', 83.4, 95.6],
    ['cageots', 67, 94, 0, 4],
    ['caisse', 57.6, 77, 0, 0.9, 1],
    ['poubelle', 85.4, 77]
  ])
    pose(n, x, z, q || 0, ...o);
  barrel(80.6, 94.2, 1);
  barrel(81.2, 93.8, 0);
  barrel(-46.6, 94.4, 1);
}
/* ---- sous la rue : le parking, ses piliers, ses voitures, ses couloirs ---- */
function leParking(V_) {
  const {A, pose} = V_,
    {panneau} = A,
    Y = PARKING,
    abriM = mat({vertexColors: true, abri: 1}, 'enduit');
  // piliers, avec leur bande de couleur
  const k = new Mk();
  for (const x of [-6, 6])
    for (let z = -26; z <= 8; z += 6.8) {
      box('stone', x, Y + 1.35, z, 0.6, 2.7, 0.6, '#000', {ghost: 1, hard: 1});
      k.add(new T.BoxGeometry(0.6, 2.7, 0.6), 'x', x, Y + 1.35, z, 0, 0, 0, C('#a9a498'));
      k.add(new T.BoxGeometry(0.63, 0.5, 0.63), 'x', x, Y + 1.2, z, 0, 0, 0, C('#c9973c'));
      k.add(new T.BoxGeometry(0.63, 0.24, 0.63), 'x', x, Y + 0.12, z, 0, 0, 0, C('#4a5056'));
    }
  // poutres, gaines, conduites
  for (let z = -26; z <= 8; z += 6.8) k.add(new T.BoxGeometry(24, 0.3, 0.5), 'x', 0, -0.62, z, 0, 0, 0, C('#a19c90'));
  for (const x of [-10.6, 10.6]) k.add(new T.CylinderGeometry(0.16, 0.16, 40, 8), 'x', x, -0.72, -10, PI / 2, 0, 0, C('#97402f'));
  k.add(new T.BoxGeometry(0.9, 0.36, 30), 'x', -2.6, -0.66, -8, 0, 0, 0, C('#8b9298'));
  // places peintes, flèches
  for (const s of [-1, 1])
    for (let i = 0; i < 12; i++) k.add(new T.BoxGeometry(4.6, 0.012, 0.1), 'x', s * 9.6, Y + 0.008, -29 + i * 3.4, 0, 0, 0, C('#ddd8ca'));
  for (const z of [-20, -6, 6]) {
    k.add(new T.BoxGeometry(0.2, 0.012, 1.8), 'x', 0, Y + 0.008, z, 0, 0, 0, C('#ddd8ca'));
    for (const s of [-1, 1]) k.add(new T.BoxGeometry(0.18, 0.012, 0.8), 'x', s * 0.26, Y + 0.008, z - 0.7, 0, s * 0.7, 0, C('#ddd8ca'));
  }
  const m = new T.Mesh(k.geo(k.m.get('x')), abriM);
  MV.g.add(m);
  const ampoule = new T.MeshBasicMaterial({color: C('#fff0cc'), toneMapped: false}),
    im = new T.InstancedMesh(new T.BoxGeometry(1.5, 0.07, 0.16), ampoule, NEONS.length);
  NEONS.forEach(([x, z], i) => {
    _o.position.set(x, -0.56, z);
    _o.rotation.set(0, i > 5 && i < 9 ? PI / 2 : 0, 0);
    _o.scale.setScalar(1);
    _o.updateMatrix();
    im.setMatrixAt(i, _o.matrix);
  });
  etendue(im);
  MV.g.add(im);
  // les voitures garées, contre les murs
  [
    [-9.6, -27.3, 0, '#557a99'],
    [-9.6, -20.5, PI, '#8f6b48'],
    [-9.6, -10.3, 0, '#d3c7a9'],
    [-9.6, -0.1, PI, '#6d9088'],
    [-9.6, 6.7, 0, '#4a4038'],
    [9.6, -20.5, PI, '#a8503f'],
    [9.6, -13.7, 0, '#8fa3ad'],
    [9.6, -6.9, PI, '#74835a'],
    [9.6, 3.3, 0, '#e6e2d4']
  ].forEach(([x, z, y, c]) => voiture(V_, x, z, y, c, Y));
  for (const [n, x, z, q, ...o] of [
    ['caisse', -11.2, -16.6, 0, 0.9, 2],
    ['caisse', -11.2, 3.2, 0, 0.8, 1],
    ['tonneau', 11.4, -29.2],
    ['tonneau', 10.6, -29.4],
    ['pneus', 11.3, 0.2, 0, 4],
    ['sacs', -11, -29.2, 0, 4],
    ['chariot', 4, 8.8, 0],
    ['conteneur', -2.4, 8, 0, 4, '#5f7a68', 0],
    ['caisse', 2.4, -40, 0, 0.8],
    ['caisse', -12, -61.4, 0, 0.7, 1],
    ['cageots', 11.4, 21, 0, 4],
    ['tonneau', 9.6, 29.6],
    ['barriere', 14.6, -26.4, 0],
    ['chevalet', -1, -28.6, 0]
  ])
    pose.a(Y, n, x, z, q || 0, ...o);
  panneau('GARE', '#24446e', 1.5, -0.86, -29.94, 1.5, 0);
  panneau('PLACE DES HALLES', '#24446e', 10.5, -0.86, 9.94, 2.4, PI);
  marchesVille(A, 18, -27, 28, -23, 'x', PARKING, 0, ['#8f8b82', '#8a867d']);
  parapet(A, 18, -27.18, 28, -27.18);
  parapet(A, 18, -22.82, 28, -22.82);
  parapet(A, 17.82, -27.36, 17.82, -22.64);
  panneauP(V_, 28.6, -22.4);
}
/* ---- les rues : rails, passages piétons, réverbères, arbres, voitures, tramways, abris ---- */
function lesRues(V_) {
  const {A, S, pose} = V_,
    {deco} = A,
    P = [],
    N = [],
    K = [],
    // un trait peint au sol
    trait = (x0, z0, x1, z1, c = '#e2dccb') => {
      const y = S.dessus((x0 + x1) / 2, (z0 + z1) / 2) + 0.012,
        k = C(c);
      for (const [x, z] of [
        [x0, z1],
        [x1, z1],
        [x1, z0],
        [x0, z1],
        [x1, z0],
        [x0, z0]
      ]) {
        P.push(x, y, z);
        N.push(0, 1, 0);
        K.push(k.r, k.g, k.b);
      }
    };
  // passages piétons aux carrefours : les bandes vont dans le sens des voitures
  const passage = (x, z, q, l = 6) => {
    for (let i = 0; i < Math.round(l / 0.95); i++) {
      const u = (i + 0.5) * 0.95 - l / 2;
      q ? trait(x - 1.3, z + u - 0.24, x + 1.3, z + u + 0.24) : trait(x + u - 0.24, z - 1.3, x + u + 0.24, z + 1.3);
    }
  };
  for (const z of [-52, -8, 40, 71]) for (const x of [-57.5, -46.5, -10, 10, 46.5, 57.5]) if (!(z === 40 && abs(x) < 47)) passage(x, z, 1);
  for (const x of [-52, 52]) for (const z of [-46.5, -13.5, -2.6, 34.6, 76.4]) passage(x, z, 0);
  for (const z of [-46.6, -13.4, 76.6]) passage(0, z, 0, 13);
  for (const x of [-34, 30]) passage(x, 40, 1);
  // axes des rues, en pointillés ; bandes de stationnement
  for (const z of [-52, -8, 40, 71])
    for (let x = -94; x < 95; x += 5) if (![-52, 0, 52].some(c => abs(x + 1 - c) < 9)) trait(x, z - 0.07, x + 2.2, z + 0.07);
  for (const x of [-52, 52]) for (let z = -44; z < 34; z += 5) if (abs(z + 9) > 7) trait(x - 0.07, z, x + 0.07, z + 2.2);
  {
    const m = new T.Mesh(
      geom(P, N, K),
      mat({vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}, 'gravier')
    );
    m.receiveShadow = true;
    MV.g.add(m);
  }
  // plaques d'égout
  for (const [x, z] of [
    [-30, -51],
    [22, -53],
    [-74, -9.4],
    [34, -6.6],
    [-52.6, 14],
    [51.4, -30],
    [3.6, -30],
    [-3.4, -44],
    [70, 41],
    [-24, 69.6],
    [40, 72],
    [-51, 80],
    [53, 84]
  ])
    deco('steel', x, -0.115, z, 0.8, 0.02, 0.8, '#4a4e50');
  // les rails du tramway, de la gare au square
  for (const x of [-1.9, 1.9])
    for (const d of [-0.7, 0.7])
      for (const [a, b] of [
        [-61.5, -56],
        [-56, -4],
        [-4, 36],
        [36, 43],
        [43, 68],
        [68, 78],
        [78, 80]
      ]) {
        const y = S.sorte(x, (a + b) / 2) === 'rue' ? -0.12 : 0.02;
        deco('steel', x + d, y + 0.012, (a + b) / 2, 0.08, 0.03, b - a, '#7d848a');
        deco('steel', x + d + 0.07, y + 0.004, (a + b) / 2, 0.05, 0.03, b - a, '#3f4347');
      }
  // la ligne aérienne
  for (let z = -56; z < 80; z += 17) {
    if (z > 43 && z < 68) continue;
    for (const s of [-1, 1]) {
      box('steel', s * 7.1, 3.2, z, 0.18, 6.4, 0.18, '#2f3a42', {hard: 1});
      deco('steel', s * 7.1, 0.3, z, 0.36, 0.6, 0.36, '#2f3a42');
      deco('steel', s * 7.1, 6.5, z, 0.12, 0.3, 0.12, '#c9a45a');
    }
    deco('steel', 0, 6.1, z, 14.2, 0.03, 0.03, '#20262e');
  }
  for (const x of [-1.9, 1.9]) deco('steel', x, 5.8, 10, 0.03, 0.03, 138, '#20262e');
  // les tramways : un devant la gare, deux sur l'avenue ; on monte dans tous
  pose.a(-0.12, 'tram', 1.9, -28, 0, '#97402f');
  pose.a(-0.12, 'tram', 1.9, -18.4, 0, '#97402f');
  pose.a(-0.12, 'tram', -1.9, -48.5, 0, '#4a7060');
  pose.a(-0.12, 'tram', -1.9, 73.2, 0, '#35506e');
  // les réverbères
  const L = [];
  for (const z of [-46, -36, -24, -14]) L.push([-7.5, z, 1], [7.5, z, 1]);
  for (const z of [2, 14, 26]) L.push([-8.6, z, 1, 2], [8.6, z, 1, 2]);
  for (const x of [-88, -70, -38, -22, 14, 30, 44, 66, 84]) L.push([x, -48.4, 0], [x + 6, -11.8, 0]);
  for (const x of [-90, -72, -38, -16, 14, 34, 62, 86]) L.push([x, 43.3, 0], [x + 5, 74.6, 0]);
  for (const z of [-40, -20, 8, 26]) L.push([-55.5, z, 1], [55.5, z, 1]);
  for (const x of [-28, -9.6, 9.6, 28]) L.push([x, -56.4, 0, 2]);
  for (const [x, z] of [
    [-31.6, 34.6],
    [31, 34],
    [33.4, -1],
    [-33, -2.6],
    [28.8, 16],
    [-75.5, 1],
    [-75.5, 31],
    [-88, 16],
    [-62, 11],
    [-5.6, 87.6],
    [5.6, 87.6],
    [70, 6.4],
    [80.6, 20.6],
    [68.6, 29.6],
    [-60, -57.4],
    [60, -57.4],
    [92, -57.4],
    [36, -31],
    [22, -22],
    [-36, -26],
    [86, -28],
    [60, -36]
  ])
    L.push([x, z, 0]);
  for (const [x, z, q, n = 1] of L) if (!A.dansFP(x, z, 0.2)) pose('candelabre', x, z, q, n);
  // les voitures garées le long des trottoirs
  const T_ = ['#97402f', '#4f6d7e', '#5f7a68', '#dccfb4', '#b98a3c', '#6a6f76', '#8fa3ad', '#74835a'];
  [
    [-54, -40, 1],
    [-50, -22, 1],
    [-54, 8, 1],
    [-50, 21.4, 1],
    [50, -32, 1],
    [54, -3, 1],
    [50, 20.6, 1],
    [54, 27, 1],
    [-30, -54, 0],
    [24, -50, 0],
    [76, -54, 0],
    [-70, -50, 0],
    [-68, -10, 0],
    [-38, -6, 0],
    [27, -10, 0],
    [72, -6, 0],
    [92, -10, 0],
    [-70, 42, 0],
    [-41, 38, 0],
    [37, 42, 0],
    [66, 38, 0],
    [92, 42, 0],
    [-72, 73, 0],
    [-34, 69, 0],
    [30, 73, 0],
    [64, 69, 0],
    [88, 73, 0],
    [-50, 86, 1],
    [54, 88, 1],
    [-88, -54, 0],
    [-90, 38, 0]
  ].forEach(([x, z, q], i) => {
    const u = hz(x, z, 1) - 0.5;
    voiture(
      V_,
      x + u * (q ? 0.2 : 1.4),
      z + u * (q ? 1.4 : 0.2),
      (q ? PI / 2 : 0) + (hz(x, z, 2) < 0.5 ? PI : 0) + u * 0.06,
      T_[(i * 3) % 8]
    );
  });
  pose('bus', 36, -53.4, 0, '#4a7060');
  pose('bus', -20, 41.6, 2, '#97402f');
  pose('fourgon', 21, 69.2, 0, '#e6decb', '#35506e');
  pose('fourgon', -84, -6.2, 2, '#d8c49c', '#97402f');
  // ce qu'on trouve sur les trottoirs
  for (const [n, x, z, q, ...o] of [
    ['abri', 9.4, -48.6 + 24, 1, '#97402f'],
    ['abri', -9.2, 28.6, 3, '#35506e'],
    ['abri', 34, -48.7, 0],
    ['abri', -24, 43.2, 2],
    ['incendie', -48.6, -10.6 - 1],
    ['incendie', 48.6, 37 - 0.6],
    ['incendie', -10, 43.4],
    ['incendie', 56.4, -56.4],
    ['boiteLettres', -56.4, -34, 1],
    ['boiteLettres', 10, 75, 0],
    ['colonne', -56.6, -13],
    ['colonne', 57, 43.4 - 7.2],
    ['colonne', 47.4, 75.4],
    ['kiosque', -45, 36.3 + 0.1, 2],
    ['bancPublic', -20, 75, 0],
    ['bancPublic', 40, 75.6, 0],
    ['bancPublic', -58, 75.4, 0],
    ['bancPublic', 62, -11.6, 0],
    ['bancPublic', -66, -11.6, 0],
    ['poubelle', -9, -44],
    ['poubelle', 9, -20.6],
    ['poubelle', 47, -11.6],
    ['poubelle', -47, 37 - 0.6],
    ['poubelle', -57, 43.4],
    ['poubelle', 57, 75],
    ['poubelle', -30, -48.6],
    ['velo', 46, -11.5, 0],
    ['velo', -34, -11.6, 0, '#4f7a5c'],
    ['velo', 58, 36.6, 0, '#c9973c'],
    ['caisse', 57, -55.8, 0, 0.8, 1],
    ['cageots', -10.6, -11.5, 0, 3],
    ['jardiniere', -23, -11.4, 0, 1.6],
    ['jardiniere', -17, -11.4, 0, 1.6],
    ['jardiniere', 40, 36.5, 0, 1.6]
  ])
    pose(n, x, z, q || 0, ...o);
  // bornes au bord de la place
  for (let x = -30; x <= 38; x += 4) if (abs(x) > 8 && abs(x + 40) > 3) pose('borne', x, -3.7);
  // les abris de fortune : sacs, bagnoles en travers
  for (const [x, z, y, n] of [
    [-24, -52, 0.1, 5],
    [30, -8, 1.6, 4],
    [-58, -7, 1.5, 4],
    [-3.6, -32, 0.2, 4],
    [52, 5, 0, 5],
    [-52, 20, 0.1, 5],
    [16, 40, 1.5, 4],
    [-14, 71, 1.6, 5],
    [70, 71, 1.5, 4],
    [4, 58, 0.1, 5],
    [-5, 49, 0.1, 4]
  ])
    bags(x, z, y, n);
  /* les arbres : platanes de l'avenue et de la place, tilleuls du jardin */
  const R_ = [],
    G = [];
  const arbre = (l, x, z, t) => {
    if (A.dansFP(x, z, 0.4)) return;
    l.push([x, z, t]);
    box('wood', x, surface(x, z) + 1.7, z, 0.4 * t, 3.6, 0.4 * t, '#6d5a44', {ghost: 1});
    if (S.sorte(x, z) !== 'gazon') {
      deco('steel', x, 0.015, z, 1.5, 0.03, 1.5, '#4a5056');
      deco('stone', x, 0.03, z, 0.9, 0.04, 0.9, '#6b5a44');
    }
  };
  for (const z of [-41, -30, -19]) for (const s of [-1, 1]) arbre(R_, s * 7.4, z, 0.8);
  for (const z of [-1.4, 7.8, 20, 32.4]) for (const s of [-1, 1]) arbre(R_, s * 9.2, z, 0.95);
  for (const [x, z, t] of [
    [30.6, 4.4, 0.9],
    [31, 20.4, 0.95],
    [27.6, 29.8, 0.85],
    [-33.6, 20.6, 0.85],
    [-33.4, -1.2, 0.8],
    // le jardin
    [-91.4, 1.6, 1.3],
    [-84.6, 7, 1.15],
    [-66, 2, 1.25],
    [-60, 7.4, 1.1],
    [-91, 27, 1.3],
    [-83.6, 25, 1.1],
    [-67, 28.6, 1.2],
    [-59.4, 31.4, 1.25],
    [-87.6, 11.6, 0.95],
    [-70.4, -1.6, 1],
    [-80.6, 32.6, 1.15],
    [-92.4, 20.6, 1],
    [-69.6, 33.4, 0.95],
    [-88, 33.8, 1.05],
    [-61.4, 24.4, 1],
    // cours, parvis, vieux quartier, sud
    [-37.4, -34.6, 0.85],
    [-20.6, -29.4, 0.9],
    [31, -26, 0.9],
    [22.6, -30, 0.8],
    [-10, -58.4, 0.9],
    [10, -58.4, 0.9],
    [-24, -57.4, 0.75],
    [69.6, 7, 0.75],
    [81, 26.6, 0.7],
    [70, 24.4, 0.75],
    [33.6, -76.2, 0.95],
    [46, -69.8, 0.85],
    [-5.4, 81.4, 0.85],
    [5.4, 81.4, 0.85],
    [-5.4, 94.6, 0.9],
    [5.4, 94.6, 0.9],
    [-52, 95, 0.8],
    [52, 95.4, 0.8],
    [-58, 80, 0.9],
    [68.6, 78, 0.8]
  ])
    arbre(R_, x, z, t);
  // des peupliers le long du quai sud, côté rue
  for (const x of [-92, -84, -46, -38, -14, 14, 44, 62, 70, 90]) arbre(G, x, 75.4, 0.75);
  MV.tr = [R_, G];
  /* le jardin : haies, kiosque, bancs, jeux */
  const haie = (x0, z0, x1, z1, h = 1.1) => {
    const n = Math.round(hypot(x1 - x0, z1 - z0) / 1.1);
    for (let i = 0; i <= n; i++) {
      const x = lerp(x0, x1, i / n),
        z = lerp(z0, z1, i / n);
      MV.haies.push([x, z, h]);
      box('bag', x, h * 0.42, z, 1.05, h * 0.84, 1.05, '#000', {ghost: 1});
    }
  };
  for (const [a, b, c, d] of [
    [-94.4, -3.4, -78.4, -3.4],
    [-72.6, -3.4, -56.6, -3.4],
    [-94.4, 35.4, -78.4, 35.4],
    [-72.6, 35.4, -56.6, 35.4],
    [-56.6, -3.4, -56.6, 13],
    [-56.6, 19, -56.6, 35.4],
    [-94.4, -3.4, -94.4, 13],
    [-94.4, 19, -94.4, 35.4],
    [-86, 20.6, -81.6, 20.6],
    [-69.6, 11.4, -69.6, 5.6],
    [-83, 5.4, -83, 11]
  ])
    haie(a, b, c, d);
  for (const [n, x, z, q, ...o] of [
    ['kiosqueMusique', -75.5, 16, 0],
    ['bancPublic', -84.4, 13.2, 0],
    ['bancPublic', -84.4, 18.8, 2],
    ['bancPublic', -66.8, 13, 0],
    ['bancPublic', -78.4, 26, 1],
    ['bancPublic', -72.6, 26, 3],
    ['bancPublic', -78.4, 5, 1],
    ['bancPublic', -72.6, 5, 3],
    ['balancoire', -64, 28, 0],
    ['balancoire', -88, 4, 1],
    ['jardiniere', -78.6, -2, 0],
    ['jardiniere', -72.4, -2, 0],
    ['jardiniere', -78.6, 34, 0],
    ['jardiniere', -72.4, 34, 0],
    ['colonne', -62.8, 16],
    ['poubelle', -79, 12.6],
    ['poubelle', -72, 19.6],
    ['tournesols', -88, 29, 0, 7],
    ['cabanon', -90.6, 32.6, 1],
    ['brouette', -87.8, 31.4, 0],
    ['potager', -84.6, 30.4, 0, 2, 3.6],
    ['fontaine', -63, 16]
  ])
    if (n !== 'colonne' || x < -80) pose(n, x, z, q || 0, ...o);
}
/* ---- les immeubles qui ferment la carte, et la ville au loin ---- */
function lAnneau(V_) {
  const {A, immeuble} = V_,
    {deco} = A,
    B = 97,
    E = 109,
    rang = (a, b, f, coupes) => {
      // des façades de dix à quinze mètres, jamais deux pareilles de suite
      const s = [a, ...coupes, b];
      for (let i = 0; i + 1 < s.length; i++) {
        const [p, q] = [s[i], s[i + 1]],
          n = 3 + floor(hz(p, f.charCodeAt(0), 1) * 3),
          o = {n, f, toit: hz(q, p, 2) < 0.86 ? 'mansart' : 'pente'};
        if (f === 'e') immeuble(-E, p, -B, q, o);
        else if (f === 'o') immeuble(B, p, E, q, o);
        else if (f === 's') immeuble(p, -E - 2, q, -99, o);
        else immeuble(p, 98, q, E + 1, o);
      }
    };
  rang(-79, 109, 'e', [-68, -56, -44, -33, -22, -11, -1, 11, 23, 34, 44, 67, 78, 90]);
  rang(-79, 109, 'o', [-66, -56, -45, -32, -20, -10, 2, 14, 26, 36, 44, 67, 79, 91]);
  rang(-97, 97, 's', [-84, -72, -59, -47, -34, -22, -10, 3, 15, 28, 40, 52, 65, 77, 88]);
  rang(-97, 97, 'n', [-85, -73, -62, -50, -38, -27, -15, -6, 8, 20, 32, 43, 55, 68, 80]);
  // le canal et les voies passent dessous, dans des tunnels fermés d'une grille
  for (const s of [-1, 1]) {
    const x = s * (B - 0.15);
    box('pierre', x + s * 0.4, -1.5, 55.5, 0.8, 3, 23, '#b8a988', {hard: 1});
    deco('steel', x - s * 0.06, -1.62, 56, 0.1, 2.3, 13, '#15191d');
    for (let z = 50; z <= 62; z += 0.8) deco('steel', x - s * 0.14, -1.6, z, 0.07, 2.3, 0.07, '#3a4248');
    deco('stone', x - s * 0.1, -0.36, 56, 0.4, 0.34, 14, '#cbbd9d');
    box('pierre', x + s * 0.6, 4, -88.5, 1.6, 8, 21, '#b8a988', {hard: 1});
    deco('stone', x - s * 0.1, 8.1, -88.5, 0.5, 0.4, 21.2, '#d9ccb0');
    for (const z of [-94, -86, -79.6]) {
      deco('steel', x - s * 0.24, 2.4, z, 0.1, 4.8, z < -90 ? 6 : 3.6, '#15191d');
      deco('stone', x - s * 0.3, 4.95, z, 0.3, 0.4, z < -90 ? 6.8 : 4.4, '#d9ccb0');
      for (const t of [-1, 1]) deco('stone', x - s * 0.3, 2.4, z + t * (z < -90 ? 3.2 : 2), 0.3, 4.8, 0.4, '#d9ccb0');
    }
  }
  // au bout de chaque rue, des plots et des barrières devant la façade
  for (const z of [-52, -8, 40, 71])
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) box('stone', s * 95.4, 0.3, z - 2.2 + i * 2.2, 0.6, 0.96, 1.7, i % 2 ? '#c9bfa8' : '#b9b09a', {hard: 1});
  for (const x of [-52, 0, 52])
    for (let i = 0; i < 3; i++) box('stone', x - 2.2 + i * 2.2, 0.3, 96.4, 1.7, 0.96, 0.6, i % 2 ? '#c9bfa8' : '#b9b09a', {hard: 1});
  // la ville continue au loin, sans détail : des volumes pâles dans la brume, une cathédrale, deux cheminées
  {
    const k = new Mk(),
      T1 = ['#c9bda2', '#bfb59e', '#d0c2a4', '#b7b2a2'],
      T2 = ['#8a94a0', '#7f8b98', '#a5705a'];
    for (let i = 0; i < 260; i++) {
      const a = hz(i, 1) * 6.283,
        r = 124 + hz(i, 2) ** 0.8 * 150,
        x = cos(a) * r,
        z = sin(a) * r;
      if (max(abs(x), abs(z)) < 119) continue;
      const w = 10 + hz(i, 3) * 12,
        l = 10 + hz(i, 4) * 12,
        h = 9 + hz(i, 5) * 11;
      k.add(new T.BoxGeometry(w, h, l), 'x', x, h / 2, z, 0, 0, 0, C(T1[i % 4]));
      const g = new T.CylinderGeometry(0.62, 0.99, 3.2, 4, 1).rotateY(PI / 4).scale(w * 0.72, 1, l * 0.72);
      k.add(g, 'x', x, h + 1.6, z, 0, 0, 0, C(T2[i % 7 === 3 ? 2 : i % 2]));
    }
    const c = C('#d3c7ac'),
      t = C('#7f8b98'),
      f = (w, h, l, x, y, z, q = c) => k.add(new T.BoxGeometry(w, h, l), 'x', x, y, z, 0, 0, 0, q);
    f(22, 24, 60, -150, 12, 128);
    for (const s of [-1, 1]) {
      f(10, 46, 10, -150 + s * 9, 23, 96);
      k.add(new T.ConeGeometry(7, 16, 4).rotateY(PI / 4), 'x', -150 + s * 9, 54, 96, 0, 0, 0, t);
    }
    k.add(new T.CylinderGeometry(0.2, 17, 11, 4).rotateY(PI / 4).scale(0.95, 1, 2.6), 'x', -150, 29, 128, 0, 0, 0, t);
    k.add(new T.ConeGeometry(3, 30, 8), 'x', -150, 48, 134, 0, 0, 0, t);
    for (const [x, z] of [
      [176, -96],
      [186, -84]
    ])
      k.add(new T.CylinderGeometry(2, 3.4, 52, 12), 'x', x, 26, z, 0, 0, 0, C('#b07a5c'));
    const m = new T.Mesh(k.geo(k.m.get('x')), mat({vertexColors: true}, 'uni'));
    m.matrixAutoUpdate = false;
    MV.g.add(m);
    const s = new T.Mesh(new T.RingGeometry(119, 420, 40, 1), mat({color: C('#b3aa94')}, 'uni'));
    s.rotation.x = -PI / 2;
    s.position.y = -0.3;
    MV.g.add(s);
  }
}
/* ---- la fin du chantier : étals, sol, toits, arbres, voitures, petite carte ---- */
function finirVille(V_) {
  const {A, S, cars, pose} = V_,
    {G, FP, dehors} = A;
  // les étals du marchand : l'avenue, les halles, le parvis, le jardin, le vieux quartier, le sud
  {
    const b = {x: 0, z: 0, L: 0, D: 0, all: [], toujours: 1},
      I = new Interieur(b);
    for (const [x, z, q] of [
      [-20, 15, 0],
      [16.4, -57, 2],
      [-69, 22.5, 3],
      [78.4, 20, 0],
      [6, 87.5, 3]
    ]) {
      const a = (q * PI) / 2,
        en = d => [x + d * sin(a), z + d * cos(a)],
        [vx, vz] = en(-0.35),
        [ax, az] = en(1.45);
      I.meubleA(-0.02, 'marchand', x, z, q);
      MV.etals.push({x, z, y: 0, vx, vz, ax, az, yaw: a + PI});
      FP.push([x - 2.4, z - 2.4, x + 2.4, z + 2.4]);
    }
    I.fin(G);
    dehors.push(b);
  }
  pose.fin();
  S.boites();
  S.dessiner(G, NEONS);
  A.troncs(MV.tr);
  A.poserToits();
  A.achever(cars);
  planter(MV);
  guirlandes(MV, [
    [[-9, 4.6, 2], [9, 4.6, 2], 0.8],
    [[-9, 4.6, 14], [9, 4.6, 14], 0.8],
    [[-9, 4.6, 26], [9, 4.6, 26], 0.8],
    [[9, 4.6, 2], [30, 4.4, 5], 1.1],
    [[9, 4.6, 26], [31, 4.4, 20], 1.1],
    [[65, 4.6, 12], [69, 4.4, 14], 0.4],
    [[78.6, 4.4, 14], [84, 4.4, 14], 0.5]
  ]);
  /* carte vue de dessus */
  {
    const cm = (MV.map = document.createElement('canvas'));
    cm.width = cm.height = 960;
    const g = cm.getContext('2d'),
      k = 4,
      u = v => (v + 120) * k,
      T_ = {
        trottoir: '#c9bfa6',
        rue: '#a09b91',
        place: '#d3c5a5',
        vieux: '#c4b391',
        quai: '#b5a888',
        lit: '#6fa3b3',
        gazon: '#8fa870',
        allee: '#d9c79c',
        terre: '#bda27b',
        ballast: '#a39a8a',
        beton: '#b7b2a6',
        bassin: '#a5cbc6'
      };
    for (let j = 0; j < 240; j++)
      for (let i = 0; i < 240; i++) {
        g.fillStyle = T_[S.sorte(i - 119.6, j - 119.6)];
        g.fillRect(i * k, j * k, k, k);
      }
    const rect = (a, b, c, d, f, s) => {
      g.fillStyle = f;
      g.fillRect(u(a), u(b), (c - a) * k, (d - b) * k);
      if (s) {
        g.strokeStyle = s;
        g.lineWidth = 1.5;
        g.strokeRect(u(a), u(b), (c - a) * k, (d - b) * k);
      }
    };
    for (const [a, b, c, d] of PONTS) rect(a, b, c, d, '#c9bb9a');
    rect(-30, -1, -10, 33, '#8f9ba3', '#5f6b70');
    rect(-32, -48, -26, -12, '#a9c0bc');
    for (const z of [-95.5, -92.6, -86, -79.6]) rect(-98, z - 0.8, 98, z + 0.8, '#8a8070');
    for (const [a, b] of [
      [-90.5, -87.5],
      [-84.5, -81]
    ])
      rect(-48, a, 48, b, '#c9bfa6');
    for (const [a, b, c, d] of MV.pleins) rect(a, b, c, d, '#8b8577', '#6d675c');
    rect(62, -42, 82, -22, '#c2bcae', '#8d8a84');
    for (const b of blds) rect(b.x - b.nx, b.z - b.nz, b.x + b.nx, b.z + b.nz, '#a65f4a', '#5f3a2e');
    for (const l of MV.tr)
      for (const [x, z, s] of l) {
        g.fillStyle = '#677f50';
        g.beginPath();
        g.arc(u(x), u(z), 6 * s, 0, 7);
        g.fill();
      }
    for (const [x, y, z] of cars)
      if (y > -1) {
        g.fillStyle = '#d8d2c4';
        g.fillRect(u(x) - 5, u(z) - 5, 10, 10);
      }
  }
  for (const b of blds) MV.poi.push({x: b.x, z: b.z});
  MV.poi.push(
    {x: 0, z: -52},
    {x: -29, z: -30},
    {x: 0, z: -8},
    {x: 20, z: 16},
    {x: -20, z: 16},
    {x: -75, z: 22},
    {x: 72, z: -30},
    {x: 0, z: 40},
    {x: 0, z: 71},
    {x: 52, z: 40},
    {x: -52, z: 71},
    {x: 30, z: -34},
    {x: 66, z: 19},
    {x: 0, z: -83}
  );
}
