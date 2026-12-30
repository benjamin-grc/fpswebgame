/* ---------- les quartiers de la ville ---------- */
function voiture(V_, x, z, yaw, c, y = surface(x, z)) {
  V_.cars.push([x, y, z, yaw, c]);
  const s = sin(yaw),
    k = cos(yaw);
  box('steel', x, y + 0.52, z, 4.3, 0.86, 1.76, '#000', {yaw, ghost: 1});
  box('steel', x - k * 0.25, y + 1.2, z + s * 0.25, 2.1, 0.6, 1.5, '#000', {yaw, ghost: 1});
  if (y > -1) V_.A.FP.push([x - 1.8, z - 1.8, x + 1.8, z + 1.8]);
}
/* ---- le canal : parapets, escaliers, pont de pierre, passerelle, écluse, péniches ---- */
function leCanal(V_) {
  const {A, pose} = V_,
    {deco} = A;
  // parapets, interrompus aux escaliers, au pont, à la passerelle et à l'écluse
  for (const [z, trous] of [
    [
      43.8,
      [
        [-80.2, -77.8],
        [-53.7, -50.3],
        [-32.2, -29.8],
        [-8.7, 8.7],
        [23.8, 26.2],
        [48.7, 55.3],
        [71.8, 74.2]
      ]
    ],
    [
      67.2,
      [
        [-70.2, -67.8],
        [-53.7, -50.3],
        [-22.2, -19.8],
        [-8.7, 8.7],
        [33.8, 36.2],
        [48.7, 55.3],
        [81.8, 84.2]
      ]
    ]
  ]) {
    let d = -98;
    for (const [a, b] of [...trous, [98, 98]]) {
      parapet(A, d, z, a, z);
      d = b;
    }
  }
  // chaque escalier longe le mur du quai
  for (const x of [-78, -30, 26, 74]) {
    marchesVille(A, x, 44, x + 8, 46, 'x', 0, QUAI);
    marchesVille(A, x, 65, x + 8, 67, 'x', QUAI, 0);
    for (let k = 0; k < 4; k++) {
      const h = (t, i) => lerp(0, QUAI, t ? 1 - (i + 0.5) / 4 : (i + 0.5) / 4);
      parapet(A, x + k * 2, 46.18, x + k * 2 + 2, 46.18, h(0, k), 0.85, '#c3b594', QUAI);
      parapet(A, x + k * 2, 64.82, x + k * 2 + 2, 64.82, h(1, k), 0.85, '#c3b594', QUAI);
    }
    parapet(A, x - 2.18, 44, x - 2.18, 46.3, 0, 0.95, '#c3b594', QUAI);
    parapet(A, x - 2, 46.18, x, 46.18, 0, 0.95, '#c3b594', QUAI);
    parapet(A, x + 10.18, 64.7, x + 10.18, 67, 0, 0.95, '#c3b594', QUAI);
    parapet(A, x + 8, 64.82, x + 10, 64.82, 0, 0.95, '#c3b594', QUAI);
  }
  // margelle des quais, anneaux, échelles
  for (const z of [48.85, 63.15]) {
    for (let x = -96; x < 98; x += 6)
      if (abs(x + 3) > 11.7 && abs(x + 3 - 52) > 6.4) deco('stone', x + 3, QUAI + 0.02, z, 5.94, 0.14, 0.42, '#d3c6a6');
    for (const x of [-88, -62, -40, -16, 16, 38, 64, 88]) {
      deco('steel', x, QUAI + 0.2, z, 0.36, 0.3, 0.36, '#3a4248');
      deco('steel', x, QUAI + 0.38, z, 0.62, 0.1, 0.24, '#3a4248');
    }
  }
  /* le pont : un tablier plat, trois arches ; on passe dessous par les quais */
  box('pierre', 0, -0.26, 55.5, 17.2, 0.52, 25, '#c9bb9a', {hard: 1});
  for (const s of [-1, 1]) {
    parapet(A, s * 8.4, 43, s * 8.4, 68, 0, 0.95);
    const f = new T.Shape();
    f.moveTo(-12.5, -3.2);
    f.lineTo(12.5, -3.2);
    f.lineTo(12.5, 0);
    f.lineTo(-12.5, 0);
    const arche = (c, l, h, b) => {
      const t = new T.Path();
      t.moveTo(c - l / 2, b);
      t.lineTo(c - l / 2, h - l * 0.14);
      t.quadraticCurveTo(c - l / 2, h, c, h);
      t.quadraticCurveTo(c + l / 2, h, c + l / 2, h - l * 0.14);
      t.lineTo(c + l / 2, b);
      return t;
    };
    f.holes.push(arche(-8.9, 3.9, -0.32, -2.5), arche(0.5, 12.6, -0.45, -3.1), arche(9.6, 3.1, -0.32, -2.5));
    const g = new Mk().add(new T.ExtrudeGeometry(f, {depth: 0.5, bevelEnabled: false}), 'x', s * 8.36 - 0.25, 0, 55.5, 0, -PI / 2, 0);
    A.toit('pierre', {x: 0, z: 55, toits: []}, g, '#c3b494');
  }
  for (const z of [49.05, 62.95]) box('pierre', 0, -1.75, z, 16.8, 2.7, 0.7, '#b8a988', {hard: 1});
  for (const z of [46.2, 65]) deco('stone', 0, -0.54, z, 16.6, 0.06, 3.6, '#8f8468');
  deco('stone', 0, -0.56, 56, 16.6, 0.06, 12.6, '#8f8468');
  for (const z of [44.5, 55.5, 66.5]) for (const x of [-7.6, 7.6]) pose.a(0, 'candelabre', x, z, 0, 2);
  // chaussée du pont, trottoirs
  deco('steel', 0, 0.012, 55.5, 13, 0.02, 25, '#77736c');
  /* la passerelle de fer */
  box('wood', -52, -0.08, 55.5, 3, 0.16, 25, '#8a6a48', {hard: 1});
  for (let k = 0; k < 40; k++) deco('wood', -52, 0.015, 43.3 + k * 0.626, 2.9, 0.04, 0.56, k % 3 ? '#9c7a52' : '#8a6a48');
  for (const s of [-1, 1]) {
    const x = -52 + s * 1.5;
    grilleFer(A, x, 43, x, 68, 0, 1.1, '#4f6d63', 0.6);
    for (const y of [-0.5, 1.1, 2.6]) deco('steel', x, y, 55.5, 0.16, 0.18, 25, '#4f6d63');
    for (let k = 0; k <= 8; k++) deco('steel', x, 1.05, 43.2 + k * 3.075, 0.14, 3.1, 0.14, '#4f6d63');
    for (let k = 0; k < 8; k++) for (const e of [-1, 1]) deco('steel', x, 1.05, 44.74 + k * 3.075, 0.07, 4.3, 0.07, '#456055', 0, e * 0.78);
  }
  for (let k = 0; k <= 4; k++) deco('steel', -52, 2.6, 43.2 + k * 6.15, 3.1, 0.14, 0.14, '#4f6d63');
  for (const z of [49.2, 62.8]) box('pierre', -52, -1.8, z, 2.6, 3, 1.1, '#b8a988', {hard: 1});
  /* l'écluse : deux portes de bois, dont on traverse le haut ; le sas entre les deux */
  for (const x of [50, 54]) {
    box('wood', x, -1.6, 56, 0.6, 3, 14, '#6b5036', {hard: 1});
    for (let k = 0; k < 9; k++) deco('wood', x, -1.4, 49.7 + k * 1.58, 0.72, 2.6, 0.16, '#5a4029');
    box('wood', x, -0.1, 56, 2.1, 0.2, 14.4, '#8a6a48', {hard: 1});
    for (let k = 0; k < 24; k++) deco('wood', x, 0.012, 49.1 + k * 0.6, 2.06, 0.04, 0.54, k % 3 ? '#9c7a52' : '#8a6a48');
    grilleFer(A, x + (x < 52 ? 1 : -1), 49, x + (x < 52 ? 1 : -1), 63, 0, 1, '#4f6d63', 0.7);
    for (const z of [47, 65]) {
      deco('steel', x, 0.55, z, 0.24, 1.1, 0.24, '#3a4248');
      deco('steel', x, 1.05, z, 1.1, 0.07, 0.07, '#97402f');
      deco('steel', x, 1.05, z, 0.07, 0.07, 1.1, '#97402f');
    }
  }
  for (const x of [48.5, 55.5]) {
    parapet(A, x, 44, x, 48.8);
    parapet(A, x, 63.2, x, 67);
  }
  // les péniches
  pose.a(-2.5, 'peniche', 24, 59.6, 0);
  pose.a(-2.5, 'peniche', -76, 52.6, 0, '#5a3b34');
  pose.a(-2.5, 'peniche', -30, 59.8, 2, '#4a5a48');
  // sur les quais bas : bancs, caisses, filets, barques à l'envers
  for (const [n, x, z, q, ...o] of [
    ['bancPublic', -60, 44.5, 0],
    ['bancPublic', -14, 44.5, 0],
    ['bancPublic', 14, 44.5, 0],
    ['bancPublic', 62, 44.5, 0],
    ['bancPublic', -44, 66.5, 2],
    ['bancPublic', 60, 66.5, 2],
    ['caisse', -66, 47.4, 0, 0.8, 2],
    ['caisse', -65, 47.6, 0, 0.6],
    ['caisse', -38, 47.6, 0, 0.9, 1],
    ['cageots', -37, 47.4],
    ['tonneau', 18, 47.8],
    ['tonneau', 18.8, 47.5],
    ['sacs', 20, 47.6, 0, 4],
    ['caisse', 40, 64.2, 0, 0.9, 2],
    ['cageots', 41.2, 64.1],
    ['tonneau', 66, 47.8],
    ['caisse', 84, 47.6, 0, 0.8, 1],
    ['caisse', -88, 64.2, 0, 0.8, 2],
    ['tonneau', -12, 64.2],
    ['caisse', -14, 64.3, 0, 0.7, 1],
    ['filet', 12, 44.3, 0, 1.6, 1.1, 0.8],
    ['chaise', 10.4, 46.8, 2],
    ['table', 14.6, 64.4, 0, 1.2, 0.7, BOIS, 0]
  ])
    pose(n, x, z, q || 0, ...o);
  for (const x of [-90, -66, -40, -16, 16, 40, 64, 88])
    for (const z of [44.25, 66.75])
      if (abs(x - (z < 50 ? -26 : -26)) > 3) {
        deco('steel', x, -0.7, z, 0.18, 0.28, 0.18, '#ffdc7a');
        MV.feux.push({x, y: -0.7, z: z + (z < 50 ? 0.3 : -0.3), sorte: 'mur'});
      }
  for (const x of [-4, 4]) for (const z of [46.4, 65]) MV.feux.push({x, y: -0.8, z, sorte: 'mur'});
  // l'eau
  {
    const m = eauDe(MV, '#2f7f86', 0.88, 'max(.6,1.-(7.05-abs(wP.z-56.))*.11)');
    const w = new T.Mesh(new T.PlaneGeometry(240, 14.2, 1, 1), m);
    w.rotation.x = -PI / 2;
    w.position.set(0, MV.eau, 56);
    w.receiveShadow = true;
    MV.g.add(w);
  }
}
/* ---- deux îlots : le passage couvert, le commissariat ---- */
function lesIlots(V_) {
  const {A, immeuble, pose} = V_,
    {deco, panneau} = A;
  /* à l'ouest : le passage */
  maisonDeVille(V_, -43, -16, 0, 'bourg', {
    F: 2,
    col: '#e2c9a2',
    vol: '#7f9a94',
    mit: 'en',
    trous: [
      [-46, -21.5, -43, -18.5],
      [-43.2, -13, -40.8, -11]
    ],
    dessus: [
      ['caisse', -2.4, 1.4, 0, 0.8, 1],
      ['plante', -4, 3]
    ]
  });
  immeuble(-38, -20, -32, -12, {n: 4, f: 's', dos: 'ne', nu: 'e', sto: '#3f5f45'});
  maisonDeVille(V_, -20, -16, 0, 'cafe', {F: 2, plus: 2, col: '#d79f7c', vol: '#7d2f2a', store: '#97402f', mit: 'e', aveugle: 'o'});
  immeuble(-14, -20, -8, -12, {n: 5, f: 'se', dos: 'n', sto: '#2f5560'});
  immeuble(-16, -26, -8, -20, {n: 4, f: 'e', dos: 'o'});
  maisonDeVille(V_, -12, -31, 1, 'epicerie', {F: 2, plus: 2, m: 'pierre', col: '#e6d8ba', vol: '#2f5560', store: '#35506e', mit: 'ns'});
  immeuble(-16, -48, -8, -36, {n: 5, f: 'ne', dos: 'os', sto: '#7d2f2a'});
  immeuble(-48, -48, -42, -40, {n: 4, f: 'no', dos: 's'});
  maisonDeVille(V_, -37, -44, 2, 'bourg', {F: 2, plus: 2, col: '#c9d0c4', vol: '#8a9cab', mit: 'o', aveugle: 'e'});
  maisonDeVille(V_, -21, -44, 2, 'epicerie', {F: 1, plus: 3, col: '#dfc7b4', vol: '#8a6a34', store: '#c9973c', mit: 'e', aveugle: 'o'});
  maisonDeVille(V_, -44, -34, 3, 'longue', {
    F: 2,
    mir: -1,
    m: 'pierre',
    col: '#dccba8',
    vol: '#6f7f6a',
    mit: 'ns',
    trous: [
      [-49, -31.2, -47, -28.8],
      [-46, -29.5, -43, -26.5]
    ],
    dessus: [
      ['caisse', -2, -3.2, 0, 0.9, 1],
      ['tonneau', -2.9, -3.3]
    ]
  });
  immeuble(-48, -28, -40, -20, {
    n: 2,
    f: 'o',
    dos: 'e',
    toit: 'plat',
    acces: 1,
    gaines: 0,
    trous: [
      [-46, -29.5, -43, -26.5],
      [-46, -21.5, -43, -18.5]
    ],
    rdc: 'boutique',
    bal: 0
  });
  // murs de fond entre le passage et les cours, percés de deux porches de chaque côté
  for (const x of [-32, -26]) {
    const s = x < -30 ? 1 : -1;
    for (const [a, b] of [
      [-40, -36.6],
      [-34.4, -26.6],
      [-24.4, -20]
    ]) {
      box('enduit', x - s * 0.2, 2.1, (a + b) / 2, 0.4, 4.2, b - a, '#d8c29a', {hard: 1});
      deco('stone', x - s * 0.2, 4.25, (a + b) / 2, 0.56, 0.14, b - a, '#e6dabd');
    }
    for (const z of [-35.5, -25.5]) {
      box('enduit', x - s * 0.2, 3.4, z, 0.4, 1.6, 2.2, '#d8c29a', {hard: 1});
      for (const t of [-1, 1]) deco('stone', x - s * 0.2, 1.3, z + t * 1.04, 0.52, 2.6, 0.2, '#e6dabd');
      deco('stone', x - s * 0.2, 2.62, z, 0.52, 0.2, 2.3, '#e6dabd');
    }
    // les vitrines du passage, entre des pilastres de bois
    for (let i = 0; i < 9; i++) {
      const z = -46 + i * 4;
      if (i === 2 || i === 3 || i === 5) if (abs(z + 35.5) < 2.4 || abs(z + 25.5) < 2.4) continue;
      const c = DEVANTURES[(i * 3 + (s > 0 ? 0 : 4)) % 8];
      deco('wood', x + s * 0.08, 1.5, z, 0.16, 3, 3.1, c);
      deco('verre', x + s * 0.14, 1.62, z, 0.08, 1.9, 2.5, '#46566a');
      MV.vitres.push([x + s * 0.152, 1.62, z, 2.48, 1.88, PI / 2, 1]);
      deco('wood', x + s * 0.2, 1.62, z, 0.06, 1.9, 0.07, c);
      deco('wood', x + s * 0.18, 2.86, z, 0.22, 0.42, 3.1, clair(c, 0.82));
      deco('stone', x + s * 0.16, 0.24, z, 0.16, 0.48, 3.12, '#cbbd9d');
      deco('stone', x + s * 0.12, 2.2, z + 2, 0.24, 4.4, 0.34, '#e6dabd');
    }
  }
  // la verrière : fermes de fer, verre, lanternes
  for (let i = 0; i <= 12; i++) {
    const z = -47.8 + i * 2.95;
    for (const s of [-1, 1]) deco('steel', -29 + s * 1.5, 5.36, z, 3.5, 0.12, 0.1, '#4f6d63', 0, 0, -s * 0.54);
    deco('steel', -29, 4.5, z, 5.9, 0.07, 0.07, '#4f6d63');
    deco('steel', -29, 5.3, z, 0.07, 1.6, 0.07, '#4f6d63');
    if (i % 3 === 1) {
      deco('steel', -29, 4.1, z, 0.06, 0.8, 0.06, '#3a4248');
      deco('steel', -29, 3.6, z, 0.34, 0.44, 0.34, '#ffdc7a');
      MV.feux.push({x: -29, y: 3.6, z, sorte: 'lanterne'});
    }
  }
  verriere(V_, [
    [-32, 4.5, -48, -29, 6.3, -12],
    [-26, 4.5, -48, -29, 6.3, -12]
  ]);
  for (const [z, s] of [
    [-11.7, 0],
    [-48.3, PI]
  ])
    panneau('PASSAGE DES HALLES', '#4f6d63', -29, 3.95, z, 5.6, s);
  for (const z of [-12.2, -47.8]) deco('wood', -29, 3.95, z, 5.9, 1.1, 0.24, '#3d5f50');
  for (const [n, x, z, q, ...o] of [
    ['bancPublic', -29, -39, 1],
    ['jardiniere', -29, -31, 1],
    ['bancPublic', -29, -23, 1],
    ['jardiniere', -29, -17.4, 1, 1.4],
    // la cour de l'ouest : poubelles, vélos, linge
    ['caisse', -35.4, -39.1, 0, 0.9, 2],
    ['tonneau', -37.4, -39.2],
    ['cageots', -33.4, -39.3],
    ['velo', -33, -30, 1],
    ['velo', -33, -31, 1, '#35506e'],
    ['bucher', -39.6, -24, 1, 2.2],
    ['banc', -36, -21, 2, 1.6],
    ['table', -36.4, -30.6, 0, 1.6, 0.8, BOIS, 0],
    ['caisse', -39.2, -28.6, 0, 0.8],
    // celle de l'est : un café derrière le café
    ['parasol', -21, -25.4, 0],
    ['gueridon', -21, -25.4],
    ['chaise', -21, -24.5, 2],
    ['chaise', -21, -26.3],
    ['parasol', -21, -33, 0, '#4f7a5c'],
    ['gueridon', -21, -33],
    ['chaise', -20.1, -33, 3],
    ['chaise', -21.9, -33, 1],
    ['jardiniere', -17, -29, 1],
    ['tonneau', -25.2, -21],
    ['tonneau', -24.4, -20.8],
    ['caisse', -25, -36.4, 0, 0.8, 1],
    ['cageots', -17, -39.3],
    ['cageots', -17.8, -39.2, 0, 3]
  ])
    pose(n, x, z, q || 0, ...o);
  /* à l'est : le commissariat, sa cour, la rampe du parking */
  maisonDeVille(V_, 42, -39, 1, 'gendarmerie', {
    F: 2,
    m: 'pierre',
    col: '#dfe0d6',
    vol: '#35506e',
    mit: 'n',
    sobre: 1,
    trous: [[43, -35.2, 46, -32.8]],
    dessus: [['caisse', 1, 2, 0, 0.8, 1]]
  });
  // sur les toits fermés où l'on passe : de quoi s'abriter
  for (const [x, z] of [
    [41.6, -30],
    [-41.6, -23]
  ]) {
    box('metal', x, 6.6, z, 1.6, 1.1, 1.8, '#a9b2b3', {hard: 1});
    deco('steel', x, 7.18, z, 1.2, 0.08, 1.4, '#5a6166');
  }
  panneau('COMMISSARIAT', '#24446e', 48.2, 3.2, -39, 5, PI / 2);
  for (const t of [-1.6, 1.6]) deco('steel', 48.4, 2.6, -39 + t, 0.3, 0.4, 0.3, '#5f9ad0');
  immeuble(36, -48, 48, -44, {n: 3, f: 'ne', dos: 'o', rdc: 'porte'});
  immeuble(40, -34, 48, -28, {
    n: 2,
    f: 'e',
    dos: 'o',
    toit: 'plat',
    acces: 1,
    gaines: 0,
    trous: [
      [43, -35.2, 46, -32.8],
      [43, -29.2, 46, -26.8]
    ],
    bal: 0
  });
  maisonDeVille(V_, 44, -23, 1, 'bourg', {
    F: 2,
    mir: -1,
    col: '#cfc3a6',
    vol: '#9db0a2',
    mit: 'ns',
    trous: [
      [43, -29.2, 46, -26.8],
      [47, -25.2, 49, -22.8]
    ],
    dessus: [
      ['tonneau', 3.8, 3],
      ['plante', -2.4, 3.2]
    ]
  });
  immeuble(40, -18, 48, -12, {n: 4, f: 'se', dos: 'o', sto: '#8a6a34'});
  immeuble(8, -20, 14, -12, {n: 5, f: 'so', dos: 'n', sto: '#9a4a30'});
  maisonDeVille(V_, 20, -16, 0, 'boulangerie', {F: 1, plus: 3, m: 'pierre', col: '#e9dfc8', vol: '#8a4a34', store: '#c9803a', mit: 'eo'});
  panneau('BOULANGERIE', '#7a4428', 18, 2.76, -11.78, 4.4, 0);
  immeuble(26, -20, 32, -12, {n: 4, f: 's', dos: 'n'});
  // le porche : on passe sous les étages
  immeuble(32, -20, 36, -12, {y0: 3, n: 3, f: 's', dos: 'n', bal: 0});
  immeuble(36, -20, 40, -12, {n: 4, f: 's', dos: 'no', rdc: 'porte'});
  for (const x of [32.15, 35.85]) deco('pierre', x, 1.5, -16, 0.2, 3, 8, '#cbbd9d');
  for (const z of [-12.1, -19.9]) deco('stone', 34, 2.86, z, 4, 0.34, 0.3, '#e6dabd');
  immeuble(8, -26, 16, -20, {n: 4, f: 'o', dos: 'e'});
  maisonDeVille(V_, 12, -32, 3, 'dispensaire', {F: 1, plus: 3, col: '#dfe8dc', vol: '#3f7a58', mit: 'ns'});
  panneau('PHARMACIE', '#2c7a55', 7.78, 2.84, -30, 4, -PI / 2, 1);
  immeuble(8, -48, 16, -38, {n: 5, f: 'no', dos: 'es', sto: '#4a4058'});
  maisonDeVille(V_, 21, -44, 2, 'bourg', {F: 2, plus: 2, m: 'pierre', col: '#dccba8', vol: '#7f9a94', mit: 'o', aveugle: 'e'});
  immeuble(26, -48, 30, -40, {y0: 3, n: 3, f: 'n', dos: 's', bal: 0});
  for (const x of [26.15, 29.85]) deco('pierre', x, 1.5, -44, 0.2, 3, 8, '#cbbd9d');
  for (const z of [-47.9, -40.1]) deco('stone', 28, 2.86, z, 4, 0.34, 0.3, '#e6dabd');
  immeuble(30, -48, 36, -43, {n: 3, f: 'n', dos: 'os'});
  // la cour : garages, fourgon, bacs, un arbre
  for (const [n, x, z, q, ...o] of [
    ['fourgon', 33, -37.4, 0, '#35506e', '#e6decb'],
    ['jardiniere', 24, -38, 0],
    ['bancPublic', 21, -36.8, 0],
    ['poubelle', 18.6, -36.6],
    ['caisse', 36.2, -21.2, 0, 0.9, 2],
    ['caisse', 37.4, -21, 0, 0.7],
    ['tonneau', 31, -21],
    ['velo', 17, -34, 1],
    ['velo', 17, -33, 1, '#4f7a5c'],
    ['cageots', 25, -21.2],
    ['cageots', 24, -21, 0, 3],
    ['barriere', 30.6, -30.2, 0],
    ['barriere', 36.6, -30.2, 0],
    ['chevalet', 29.2, -27.7, 1],
    ['conteneur', 36.6, -26, 1, 4.4, '#7a6a52']
  ])
    pose(n, x, z, q || 0, ...o);
  voiture(V_, 33.5, -33.2, 0.05, '#e6e2d4');
  voiture(V_, 25, -31.4, 0, '#557a99');
}
// des pans de verre posés sur leurs fermes : [x0, y0, z0, x1, y1, z1], du chéneau au faîte
function verriere(V_, pans, col = '#cfe0dc') {
  const P = [],
    N = [];
  for (const [x0, y0, z0, x1, y1, z1] of pans) {
    const s = Math.sign(x1 - x0) || 1,
      n = [-(y1 - y0) * s, abs(x1 - x0), 0],
      l = hypot(...n),
      q = [
        [x0, y0, z0],
        [x0, y0, z1],
        [x1, y1, z1],
        [x1, y1, z0]
      ];
    for (const i of s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
      P.push(...q[i]);
      N.push(n[0] / l, n[1] / l, 0);
    }
  }
  const m = new T.Mesh(
    geom(P, N),
    (V_.verre ||= new T.MeshStandardMaterial({
      color: C(col),
      transparent: true,
      opacity: 0.3,
      roughness: 0.15,
      side: T.DoubleSide,
      depthWrite: false,
      envMapIntensity: 1.4
    }))
  );
  m.renderOrder = 3;
  MV.g.add(m);
}
/* ---- la place : maisons, halles, fontaine, manège, terrasses ---- */
function laPlace(V_) {
  const {A, immeuble, pose} = V_,
    {deco, panneau, toit} = A;
  maisonDeVille(V_, -44, 1, 1, 'bourg', {
    F: 2,
    mir: -1,
    col: '#e2cfae',
    vol: '#8a9cab',
    mit: 's',
    trous: [
      [-43.2, -5, -40.8, -3],
      [-41, -0.2, -39, 2.2]
    ],
    dessus: [['caisse', -3.6, 2.6, 0, 0.8, 1]]
  });
  maisonDeVille(V_, -44, 12, 1, 'cafe', {
    F: 2,
    plus: 2,
    m: 'pierre',
    col: '#e6d8ba',
    vol: '#3f5f45',
    store: '#3f5f45',
    mit: 'ns',
    vus: 'o'
  });
  panneau('CAFÉ DU MARCHÉ', '#2f4a3e', -39.78, 2.76, 11, 4.6, PI / 2);
  immeuble(-48, 18, -40, 24, {n: 4, f: 'eo'});
  maisonDeVille(V_, -44, 30, 1, 'longue', {F: 1, plus: 3, col: '#d9cdb6', vol: '#6f7f6a', mit: 'n', vus: 'so'});
  maisonDeVille(V_, 44, 2, 3, 'boulangerie', {F: 1, plus: 3, col: '#e2c9a2', vol: '#2f5560', store: '#35506e', mit: 's', vus: 'ne'});
  panneau('LIBRAIRIE', '#35506e', 39.78, 2.76, 0, 4, -PI / 2);
  maisonDeVille(V_, 44, 13, 3, 'epicerie', {
    F: 1,
    plus: 3,
    m: 'pierre',
    col: '#dccba8',
    vol: '#7d2f2a',
    store: '#97402f',
    mit: 'ns',
    vus: 'e'
  });
  immeuble(40, 18, 48, 26, {n: 5, f: 'eo'});
  maisonDeVille(V_, 44, 31, 3, 'bourg', {
    F: 2,
    mir: -1,
    col: '#c7cdd2',
    vol: '#9db0a2',
    mit: 'n',
    dessus: [
      ['parasol', -2, 0.8, 0, '#c9803a'],
      ['chaiseLongue', -0.6, 1.6, 0],
      ['plante', -4, -3]
    ]
  });
  /* les halles : colonnes de fonte, un toit bas tout autour où l'on marche, une nef de verre au milieu */
  {
    const X0 = -29,
      X1 = -11,
      Z0 = 0,
      Z1 = 32,
      Y = 5.05,
      F = '#4f6d63';
    for (const [a, b, c, d] of [
      [X0 - 1, Z0 - 1, -25, Z1 + 1],
      [-15, Z0 - 1, X1 + 1, Z1 + 1],
      [-25, Z0 - 1, -15, 3],
      [-25, 29, -15, Z1 + 1]
    ]) {
      box('zinc', (a + c) / 2, Y - 0.06, (b + d) / 2, c - a, 0.24, d - b, '#8795a0', {hard: 1});
      deco('wood', (a + c) / 2, Y - 0.22, (b + d) / 2, c - a - 0.3, 0.08, d - b - 0.3, '#a5835c');
    }
    // chéneau et lambrequin
    for (const [x, z, a, b] of [
      [-20, Z0 - 1, 20, 0.16],
      [-20, Z1 + 1, 20, 0.16],
      [X0 - 1, 16, 0.16, 34],
      [X1 + 1, 16, 0.16, 34]
    ]) {
      deco('steel', x, Y + 0.05, z, a + 0.1, 0.3, b + 0.1, F);
      const n = Math.round(max(a, b) / 0.5);
      for (let i = 0; i < n; i++) {
        const t = ((i + 0.5) / n - 0.5) * max(a, b);
        deco('steel', x + (a > b ? t : 0), Y - 0.32, z + (a > b ? 0 : t), a > b ? 0.36 : 0.05, i % 2 ? 0.42 : 0.3, a > b ? 0.05 : 0.36, F);
      }
    }
    // colonnes et aisseliers
    for (const x of [X0 + 0.3, -25, -15, X1 - 0.3])
      for (let z = Z0 + 0.4; z <= Z1; z += 5.2) {
        box('steel', x, 2.45, z, 0.24, 4.9, 0.24, F, {hard: 1});
        deco('stone', x, 0.25, z, 0.56, 0.5, 0.56, '#cbbd9d');
        deco('steel', x, 4.7, z, 0.5, 0.2, 0.5, F);
        for (const [a, b] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ])
          deco('steel', x + a * 0.42, 4.34, z + b * 0.42, a ? 1.1 : 0.07, 0.07, a ? 0.07 : 1.1, F, 0, b * 0.8, -a * -0.8);
      }
    // la nef : poteaux, bandeau de verre, toit de zinc à deux pentes, faîtage
    for (const x of [-25, -15]) {
      for (let z = 3; z <= 29.1; z += 2.6) deco('steel', x, 6.1, z, 0.12, 2.1, 0.12, F);
      deco('steel', x, 7.15, 16, 0.2, 0.2, 26.4, F);
      deco('steel', x, 5.25, 16, 0.2, 0.3, 26.4, F);
      box('steel', x, 6.2, 16, 0.12, 2.1, 26, '#000', {ghost: 1, hard: 1});
    }
    for (const z of [3, 29]) {
      box('steel', -20, 6.4, z, 10, 2.5, 0.12, '#000', {ghost: 1, hard: 1});
      deco('steel', -20, 7.15, z, 10.2, 0.2, 0.2, F);
      deco('steel', -20, 5.25, z, 10.2, 0.3, 0.2, F);
      for (let x = -25; x <= -15; x += 2) deco('steel', x, 6.2, z, 0.1, 2, 0.1, F);
      for (let i = -2; i <= 2; i++) deco('steel', -20 + i * 1.6, 7.9 - abs(i) * 0.3, z, 0.08, 1.7 - abs(i) * 0.6, 0.08, F);
    }
    verriere(V_, [
      [-25.02, 5.3, 3, -24.98, 7.1, 29],
      [-14.98, 5.3, 3, -15.02, 7.1, 29]
    ]);
    {
      const k = new Mk(),
        an = Math.atan2(1.9, 5.6);
      for (const s of [-1, 1]) k.add(new T.BoxGeometry(5.95, 0.12, 27.6), 'x', -20 + s * 2.8, 8.15, 16, 0, 0, -s * an);
      k.add(new T.BoxGeometry(0.5, 0.2, 27.6), 'x', -20, 9.12, 16);
      toit('zinc', {x: -20, z: 16, toits: []}, k, '#7d8b96');
      for (const s of [-1, 1]) box('zinc', -20 + s * 2.8, 8.1, 16, 5.6, 0.5, 27.6, '#000', {ghost: 1, hard: 1});
      for (let z = 4.3; z < 29; z += 5.2) {
        for (const s of [-1, 1]) deco('steel', -20 + s * 2.6, 7.95, z, 5.7, 0.14, 0.12, F, 0, 0, -s * an);
        deco('steel', -20, 7.1, z, 10, 0.1, 0.1, F);
        deco('steel', -20, 8, z, 0.1, 1.8, 0.1, F);
        deco('steel', -20, 6.3, z, 0.05, 1.7, 0.05, '#3a4248');
        deco('steel', -20, 5.35, z, 0.7, 0.24, 0.7, '#3d5f50');
        deco('steel', -20, 5.2, z, 0.36, 0.16, 0.36, '#ffdc7a');
        MV.feux.push({x: -20, y: 5.1, z, sorte: 'auvent'});
      }
    }
    for (const x of [-27, -13])
      for (let z = 5; z < 30; z += 7.4) {
        deco('steel', x, 4.35, z, 0.05, 0.8, 0.05, '#3a4248');
        deco('steel', x, 3.9, z, 0.3, 0.36, 0.3, '#ffdc7a');
        MV.feux.push({x, y: 3.9, z, sorte: 'lanterne'});
      }
    for (const [z, s] of [
      [Z0 - 1.1, PI],
      [Z1 + 1.1, 0]
    ])
      panneau('LES HALLES', '#3d5f50', -20, 5.7, z, 7.2, s);
    // trois caisses pour remonter vers la planche
    crates(-30.2, 5.12, 3.4);
    planche(A, -40.2, 1, -29.4, 1, 6.2, 1.5);
    box('wood', -29.2, 5.4, 1.1, 1, 0.55, 1.4, '#a8804f', {hard: 1});
    // les étals, en quatre rangées
    let i = 0;
    for (const x of [-26.9, -21.7, -18.3, -13.1])
      for (let z = 4.2; z < 30; z += 5.2) {
        i++;
        if ((x === -21.7 || x === -18.3) && abs(z - 14.6) < 3) continue;
        if (hz(x, z, 2) < 0.14) {
          pose('cageots', x, z, 0, 5);
          pose('cageots', x + 0.8, z + 0.3, 0, 3);
          continue;
        }
        pose('marche', x, z, x < -22 ? 1 : x < -19 ? 3 : x < -15 ? 1 : 3, ['#a4412f', '#4f7a5c', '#35506e', '#c9803a'][i % 4], i % 5);
        if (hz(x, z, 5) < 0.5) pose('cageots', x + (x < -20 ? 1 : -1) * (x < -22 || x > -15 ? -1.2 : 1.2), z + 1.9, 0, 2 + (i % 3));
      }
    A.FP.push([X0 - 1, Z0 - 1, X1 + 1, Z1 + 1]);
  }
  function crates(x, y, z) {
    box('wood', x + 1.4, y + 0.24, z - 0.6, 0.9, 0.5, 0.9, '#a98a5c', {hard: 1});
  }
  planche(A, -42, -12.2, -42, -3.8, 6.2, 1.5);
  // la place : fontaine, manège, colonnes, kiosque, terrasses
  for (const [n, x, z, q, ...o] of [
    ['fontaine', 20, 8],
    ['manege', 20, 24.5],
    ['colonne', 9.4, 1.6],
    ['colonne', -9.2, 35],
    ['kiosque', 11.4, 34.6, 2],
    ['boiteLettres', 38.9, 18.6, 3],
    ['bancPublic', 14.6, 8, 1],
    ['bancPublic', 25.4, 8, 3],
    ['bancPublic', 20, 2.6, 0],
    ['bancPublic', 20, 13.4, 2],
    ['bancPublic', 28.6, 24.6, 3],
    ['jardiniere', 12.6, 14.6, 0],
    ['jardiniere', 27.4, 14.6, 0],
    ['poubelle', 25.8, 5.4],
    ['poubelle', -8.9, 21],
    ['poubelle', 34.6, 30.4],
    // terrasse du café du marché
    ['parasol', -37.4, 7.4, 0, '#3f5f45'],
    ['gueridon', -37.4, 7.4],
    ['chaise', -37.4, 6.5],
    ['chaise', -37.4, 8.3, 2],
    ['parasol', -35.6, 10.6, 0, '#c9803a'],
    ['gueridon', -35.6, 10.6],
    ['chaise', -36.5, 10.6, 1],
    ['chaise', -34.7, 10.6, 3],
    ['gueridon', -37.6, 16],
    ['chaise', -37.6, 15.1],
    ['chaise', -36.7, 16, 3],
    ['parasol', -35.4, 15.4, 0, '#3f5f45'],
    ['gueridon', -35.4, 15.4],
    ['chaise', -35.4, 16.3, 2],
    ['jardiniere', -33.6, 13, 1],
    ['jardiniere', -33.6, 6.6, 1],
    // terrasse d'en face
    ['parasol', 37, 9.4, 0, '#97402f'],
    ['gueridon', 37, 9.4],
    ['chaise', 37, 8.5],
    ['chaise', 37, 10.3, 2],
    ['parasol', 35, 12.4, 0, '#d8c49c'],
    ['gueridon', 35, 12.4],
    ['chaise', 34.1, 12.4, 1],
    ['chaise', 35.9, 12.4, 3],
    ['gueridon', 37.2, 15.4],
    ['chaise', 37.2, 14.5],
    ['chaise', 36.3, 15.4, 1],
    ['jardiniere', 33, 15.6, 1],
    ['jardiniere', 33, 8.8, 1],
    ['jardiniere', 33.4, -3, 0],
    ['jardiniere', 24, -3, 0],
    ['bancPublic', 28.7, -2.8, 0],
    ['velo', 38.8, -2.4, 1],
    ['velo', 38.8, -1.4, 1, '#4f7a5c'],
    ['velo', -38.6, 21, 1, '#35506e'],
    ['cageots', -31.4, 28],
    ['caisse', -31.6, 25, 0, 0.9, 2],
    ['fourgon', -34.6, 31, 1, '#e6decb', '#4f7a5c'],
    ['charrette', 29.6, 32.2, 1.3, 0]
  ])
    pose(n, x, z, q || 0, ...o);
  // la descente du parking
  marchesVille(A, 12, 31, 20, 34, 'x', PARKING, 0, ['#a9a498', '#9d988c']);
  parapet(A, 12, 30.82, 20, 30.82);
  parapet(A, 12, 34.18, 20, 34.18);
  parapet(A, 11.82, 30.64, 11.82, 34.36);
  panneauP(V_, 20.6, 30.4);
}
function panneauP(V_, x, z) {
  V_.A.deco('steel', x, 1.5, z, 0.09, 3, 0.09, '#3a4248');
  for (const s of [0, PI]) V_.A.panneau('PARKING', '#24446e', x, 3.1, z + (s ? -0.06 : 0.06), 1.9, s);
  V_.A.deco('steel', x, 3.1, z, 2, 0.42, 0.08, '#24446e');
  MV.feux.push({x, y: 2.7, z, sorte: 'mur'});
}
