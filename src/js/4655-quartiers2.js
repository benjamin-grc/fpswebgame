/* ---- la gare : le grand hall, la salle d'attente, le buffet, les quais, le dépôt, l'hôtel, l'école ---- */
function laGare(V_) {
  const {A, immeuble, pose} = V_,
    {deco, panneau, maison} = A,
    P = '#e2d5b6';
  // trois étages de haut, d'un seul volume ; portes devant et derrière
  maison(0, -70, 8, 7, 3, {
    front: 0,
    m: 'pierre',
    col: P,
    nef: 1,
    hall: 1,
    ville: 1,
    solide: 1,
    brut: 1,
    attic: false,
    nochim: 1,
    sl: 0.5,
    faite: 'z',
    couv: 'zinc',
    roof: '#7d8b96',
    tile: '#c9bb9b',
    sig: [
      ['.GG..GG.', '...G...', '.GG..GG.', '...G...'],
      ['........', '.......', '........', '.......'],
      ['f......f', '.f.f.f.', 'f......f', '.f.f.f.']
    ],
    decor: [
      ['guichet', -4.6, -4.4, 0, 4.4],
      ['horaires', 4.6, -6.5, 0, 3.6],
      ['bancPublic', -1.6, -1.2, 1, 2.2],
      ['bancPublic', 1.6, -1.2, 3, 2.2],
      ['bancPublic', -1.6, 2, 1, 2.2],
      ['bancPublic', 1.6, 2, 3, 2.2],
      ['jardiniere', 0, 0.4, 1, 2.4],
      ['chariot', 5.6, 2.6, 1],
      ['chariot', 6.2, -3.4, 0],
      ['colonne', 6.6, 5.2],
      ['kiosque', -6.2, 4.9, 1]
    ]
  });
  // la grande baie en arc au-dessus des portes, l'horloge, les pilastres
  for (const s of [1, -1]) {
    const z = -70 + s * 7;
    deco('verre', 0, 5.2, z + s * 0.06, 11.4, 2.9, 0.1, '#5c7484');
    MV.vitres.push([0, 5.2, z + s * 0.075, 11.3, 2.8, s > 0 ? 0 : PI, 1]);
    for (let x = -5; x <= 5; x += 1.25) deco('steel', x, 5.2, z + s * 0.14, 0.09, 2.9, 0.1, '#4f6d63');
    for (const y of [3.75, 5.2, 6.65]) deco('steel', 0, y, z + s * 0.15, 11.6, 0.1, 0.1, '#4f6d63');
    deco('stone', 0, 3.55, z + s * 0.12, 13, 0.3, 0.4, '#efe4c8');
    deco('stone', 0, 6.95, z + s * 0.12, 13, 0.34, 0.4, '#efe4c8');
    for (const x of [-7.4, -6.2, 6.2, 7.4]) {
      deco('stone', x, 4.4, z + s * 0.1, 0.7, 8.8, 0.36, '#ece0c2');
      deco('stone', x, 0.4, z + s * 0.14, 0.9, 0.8, 0.46, '#cbbd9d');
      deco('stone', x, 8.7, z + s * 0.14, 0.9, 0.4, 0.46, '#efe4c8');
    }
    deco('stone', 0, 9.05, z + s * 0.16, 16.6, 0.36, 0.7, '#efe4c8');
  }
  for (const s of [1, -1]) {
    const z = -70 + s * 6.55;
    deco('verre', 0, 5.2, z, 11.4, 2.9, 0.06, '#c9dcdc');
    for (let x = -5; x <= 5; x += 1.25) deco('steel', x, 5.2, z - s * 0.06, 0.09, 2.9, 0.08, '#4f6d63');
    for (const y of [3.75, 5.2, 6.65]) deco('steel', 0, y, z - s * 0.06, 11.6, 0.1, 0.1, '#4f6d63');
  }
  for (const z of [-75, -71.7, -68.3, -65]) {
    deco('steel', 0, 9.2, z, 15.6, 0.16, 0.14, '#4f6d63');
    deco('steel', 0, 11, z, 0.12, 3.6, 0.12, '#4f6d63');
    for (const s of [-1, 1]) {
      deco('steel', s * 3.9, 11.6, z, 8.9, 0.16, 0.14, '#4f6d63', 0, 0, -s * 0.464);
      deco('steel', s * 3.9, 10.2, z, 0.1, 2.1, 0.1, '#4f6d63');
      deco('steel', s * 1.95, 10.2, z, 4.3, 0.08, 0.08, '#4f6d63', 0, 0, s * 0.48);
    }
  }
  for (const [x, z] of [
    [-4, -70],
    [4, -70]
  ]) {
    deco('steel', x, 7.6, z, 0.05, 3.2, 0.05, '#3a4248');
    deco('steel', x, 5.9, z, 0.9, 0.14, 0.9, '#3d5f50');
    deco('steel', x, 5.76, z, 0.5, 0.2, 0.5, '#ffdc7a');
    MV.feux.push({x, y: 5.6, z, sorte: 'auvent', tous: 1});
  }
  panneau('GARE CENTRALE', '#1e2636', 0, 7.9, -62.7, 9, 0);
  pose.a(10.4, 'horlogeGrande', 0, -62.95, 0, 1.05);
  pose.a(8.4, 'horlogeGrande', 0, -77.05, 2, 0.8);
  // les ailes, plus basses
  const aile = (x, decor) =>
    maison(x, -70, 9, 7, 2, {
      front: 0,
      m: 'pierre',
      col: '#dccba8',
      nef: 1,
      hall: 1,
      ville: 1,
      solide: 1,
      brut: 1,
      toit: 'plat',
      tile: '#b8a98c',
      sig: [
        ['f.f.fPPf.', x < 0 ? '...G...' : 'f.f.f.f', x < 0 ? '...fPf...' : '....Pf.f.', x < 0 ? 'f.f.f.f' : '...G...'],
        ['f.f.f.f.f', '.......', 'f.f.f.f.f', '.......']
      ],
      decor
    });
  aile(-17, [
    ['bancPublic', -5, 0, 0, 2.4, '#8a5c3a'],
    ['bancPublic', -5, -0.9, 2, 2.4, '#8a5c3a'],
    ['bancPublic', -5, 3, 0, 2.4, '#8a5c3a'],
    ['bancPublic', -5, 2.1, 2, 2.4, '#8a5c3a'],
    ['bancPublic', 3.4, 0, 0, 2.4, '#8a5c3a'],
    ['bancPublic', 3.4, -0.9, 2, 2.4, '#8a5c3a'],
    ['casiers', -6.6, -6.5, 0, 4],
    ['casiers', 6.6, -6.5, 0, 4],
    ['poele', -1, 0.6],
    ['chariot', 6.8, 3.6, 1],
    ['chariot', 5.4, 4.6, 0],
    ['jardiniere', 7.9, -3.6, 1, 1.6]
  ]);
  aile(17, [
    ['comptoir', 4.4, -3.4, 0, 5, '#6f3d2a'],
    ['tabouret', 3, -2.3],
    ['tabouret', 4.2, -2.3],
    ['tabouret', 5.4, -2.3],
    ['etagere', 3.4, -6.5, 0, 2.4, 'bouteilles'],
    ['etagere', 6, -6.5, 0, 2, 'bocaux'],
    ['gueridon', -5.4, 1],
    ['chaise', -6.3, 1, 1],
    ['chaise', -4.5, 1, 3],
    ['gueridon', -5.4, 4.4],
    ['chaise', -6.3, 4.4, 1],
    ['chaise', -4.5, 4.4, 3],
    ['gueridon', 3, 2],
    ['chaise', 2.1, 2, 1],
    ['chaise', 3.9, 2, 3],
    ['gueridon', 6.6, 3.6],
    ['chaise', 6.6, 4.5, 2],
    ['chaise', 6.6, 2.7, 0],
    ['jukebox', -7.9, -5.4, 1],
    ['plante', 8, 5.8]
  ]);
  panneau('SALLE D’ATTENTE', '#35506e', -17, 5.1, -62.82, 5, 0);
  panneau('BUFFET', '#97402f', 17, 5.1, -62.82, 4, 0);
  // les voies : ballast, traverses, rails
  for (const z of [-95.5, -92.6, -86, -79.6]) {
    for (const d of [-0.72, 0.72]) deco('steel', 0, 0.06, z + d, 200, 0.14, 0.08, '#8b9298');
    for (let x = -98; x < 99; x += 1.25) deco('wood', x, -0.06, z, 0.3, 0.14, 2.5, hz(x, z) < 0.5 ? '#6b5442' : '#5f4a3a');
  }
  // les quais, leurs marquises, leurs bancs
  for (const [z, l] of [
    [-89, 3],
    [-82.75, 3.5]
  ]) {
    for (let x = -40; x <= 40; x += 8) {
      box('steel', x, 2.75, z, 0.2, 3.7, 0.2, '#4f6d63', {hard: 1});
      deco('steel', x, 1.1, z, 0.4, 0.5, 0.4, '#4f6d63');
      for (const s of [-1, 1]) deco('steel', x, 4.2, z + s * 0.7, 0.08, 0.08, 1.6, '#4f6d63', 0, -s * 0.5);
    }
    for (const s of [-1, 1]) {
      box('zinc', 0, 4.78, z + (s * l) / 3.4, 86, 0.1, l / 1.7 + 0.3, '#7d8b96', {hard: 1});
      const n = 172;
      for (let i = 0; i < n; i += 2) deco('steel', (i / n - 0.5) * 86 + 0.25, 4.5, z + s * (l / 1.7 + 0.12), 0.3, 0.42, 0.05, '#4f6d63');
      deco('stone', 0, 0.92, z + s * (l / 2 - 0.24), 96, 0.05, 0.3, '#e6dabd');
    }
    for (let x = -36; x <= 36; x += 16) {
      pose.a(0.9, 'bancPublic', x, z, 0, 2.2);
      deco('steel', x + 8, 4.4, z, 0.5, 0.14, 0.5, '#ffdc7a');
      MV.feux.push({x: x + 8, y: 4.3, z, sorte: 'auvent'});
    }
    for (const [n, x, q, ...o] of [
      ['chariot', -20, 0],
      ['caisse', 13, 0, 0.8, 2],
      ['caisse', 14.2, 0, 0.7],
      ['sacs', -31, 0, 4],
      ['poubelle', 3, 0],
      ['colonne', 30.5, 0],
      ['chariot', 26, 1],
      ['jardiniere', -9, 0]
    ])
      pose.a(0.9, n, x, z + (hz(x, z) - 0.5) * 0.6, q, ...o);
  }
  // les trains
  pose.a(0, 'loco', -21, -86, 2);
  pose.a(0, 'wagon', -7, -86, 0, '#4f6d7e', 17, 1);
  pose.a(0, 'wagon', 10.6, -86, 0, '#4f6d7e', 17);
  pose.a(0, 'wagon', 28.2, -86, 0, '#4f6d7e', 17, 1);
  for (const [x, c] of [
    [-52, '#8b4c3a'],
    [-40.6, '#7a6a52'],
    [-29.2, '#5f7a68'],
    [44, '#7a6a52']
  ])
    pose.a(0, 'wagon', x, -93.2, 0, c, 11);
  pose.a(0, 'butoir', 52, -79.6, 2);
  // passage à niveau en planches, pour changer de quai
  for (const x of [-56.6, 56.6]) {
    for (const z of [-92.6, -86, -79.6]) deco('wood', x, 0.03, z, 3.4, 0.16, 2.6, '#8a6a48');
    pose('barriere', x, -77.4, 0, 2.2);
  }
  // le parvis : descente du parking, taxis, arbres, statue
  marchesVille(A, -27, -62, -19, -59, 'x', 0, PARKING, ['#a9a498', '#9d988c']);
  parapet(A, -27, -62.18, -19, -62.18);
  parapet(A, -27, -58.82, -19, -58.82);
  parapet(A, -18.82, -62.36, -18.82, -58.64);
  panneauP(V_, -27.6, -58.4);
  for (const [n, x, z, q, ...o] of [
    ['monument', 0, -59.4],
    ['bancPublic', -9, -61.6, 0],
    ['bancPublic', 9, -61.6, 0],
    ['jardiniere', -13.6, -58, 0],
    ['jardiniere', 13.6, -58, 0],
    ['abri', 22.6, -57.4, 2, '#97402f'],
    ['colonne', 28, -61],
    ['poubelle', 12, -61.4],
    ['velo', -11.6, -61.8, 1],
    ['velo', -12.4, -61.8, 1, '#c9973c'],
    ['chariot', 6.6, -61.8, 0]
  ])
    pose(n, x, z, q || 0, ...o);
  /* l'hôtel de la gare, et la rue derrière */
  maisonDeVille(V_, -40, -64, 0, 'cafe', {
    F: 3,
    plus: 3,
    m: 'pierre',
    col: '#dfc7b4',
    vol: '#35506e',
    store: '#35506e',
    mit: 'o',
    vus: 'e'
  });
  panneau('HÔTEL DE LA GARE', '#24446e', -42, 2.76, -59.78, 6, 0);
  immeuble(-54, -68, -46, -60, {n: 5, f: 'so', dos: 'n'});
  immeuble(-54, -78, -44, -72, {n: 2, f: 'n', dos: 'seo', rdc: 'mur', toit: 'plat'});
  for (const [n, x, z, q, ...o] of [
    ['caisse', -33.4, -69.4, 0, 0.9, 2],
    ['tonneau', -32.4, -69.6],
    ['tonneau', -31.6, -69.4],
    ['fourgon', -36, -73.6, 0, '#d8c49c', '#4f6d7e'],
    ['cageots', -41, -69.4, 0, 4],
    ['bucher', -44.6, -69, 2, 2.4]
  ])
    pose(n, x, z, q || 0, ...o);
  parapet(A, -32, -77.6, -27, -77.6, 0, 1.6);
  /* l'école, à l'est */
  maisonDeVille(V_, 40, -64, 0, 'ecole', {F: 2, plus: 1, col: '#e2c9a2', vol: '#8a6a34', mit: 'o', vus: 'e'});
  panneau('ÉCOLE', '#8a6a34', 39, 2.8, -59.78, 3.2, 0);
  immeuble(30, -68, 34, -60, {n: 3, f: 's', dos: 'no', rdc: 'porte'});
  for (const [n, x, z, q, ...o] of [
    ['preau', 38, -74.6, 0, 5.6],
    ['balancoire', 45.4, -73.4, 1],
    ['marelle', 33, -71.4, 1],
    ['bancPublic', 30.4, -73, 1],
    ['bancPublic', 41.6, -69, 0]
  ])
    pose(n, x, z, q || 0, ...o);
  for (const [a, b, c, d] of [
    [27.2, -77.4, 48, -77.4],
    [48, -77.4, 48, -60.4]
  ])
    grilleFer(A, a, b, c, d, 0, 1.7, '#4f6d63');
  /* le dépôt des tramways */
  maison(76, -67, 17, 8, 2, {
    front: 0,
    m: 'brique',
    col: '#b9775c',
    nef: 1,
    hall: 1,
    ville: 1,
    solide: 1,
    brut: 1,
    attic: false,
    nochim: 1,
    sl: 0.36,
    couv: 'zinc',
    roof: '#74828a',
    tile: '#a39c8c',
    sig: [
      ['.GG..GG..GG..f.f.', 'f.f.P.f.', '.f...P.f.f.P.f.f.', 'f.P.f.f.'],
      ['f.f.f.f.f.f.f.f.f', '.f.f.f.f', 'f.f.f.f.f.f.f.f.f', '.f.f.f.f']
    ],
    decor: [
      ['tram', -13, 0.4, 0, '#4a7060'],
      ['tram', -5, 1, 0, '#97402f'],
      ['etabli', 9.4, -7.5, 0, 2.4],
      ['casiers', 12.6, -7.5, 0, 4],
      ['moteur', 10, -3, 1],
      ['moteur', 7, 1.6, 0],
      ['pneus', 16, -4, 0, 4],
      ['tonneau', 15.8, -6.6],
      ['tonneau', 15, -7],
      ['caisse', 1.6, -7, 0, 0.9, 2],
      ['caisse', 0.5, -6.9, 0, 0.8],
      ['bureau', 16.5, 3.6, 3, 1.3],
      ['chaise', 15.6, 3.6, 1],
      ['chevalet', 3, 5.4, 0],
      ['conteneur', 3.4, -4.2, 1, 4.6, '#7a6a52']
    ]
  });
  fermes(A, 59.6, -74.6, 92.4, -59.4, 6.3, 4);
  for (const x of [63, 71, 79]) for (const d of [-0.7, 0.7]) deco('steel', x + d, 0.09, -67, 0.08, 0.05, 15, '#6a7076');
  panneau('DÉPÔT DES TRAMWAYS', '#4a7060', 78, 5.2, -58.82, 9, 0);
  for (const x of [63, 71, 79]) for (const d of [-0.7, 0.7]) deco('steel', x + d, 0.02, -65, 0.07, 0.05, 18, '#6a7076');
  for (const [n, x, z, q, ...o] of [
    ['poubelle', 90, -57.6],
    ['caisse', 87, -57.4, 0, 0.9, 2],
    ['tonneau', 88.4, -57.2],
    ['bucher', 57.6, -63.6, 1, 2.6],
    ['fourgon', 86, -56.8, 0, '#c9973c', '#4a5560']
  ])
    if (n !== 'fourgon') pose(n, x, z, q || 0, ...o);
  /* la station-service */
  box('stone', -79, 4.2, -65, 20, 0.36, 10, '#e2dcc8', {hard: 1});
  deco('steel', -79, 4.2, -65, 20.2, 0.2, 10.2, '#a8321f');
  for (const x of [-87, -71]) for (const z of [-68.4, -61.6]) box('steel', x, 2.05, z, 0.3, 4.1, 0.3, '#d8d6cf', {hard: 1});
  for (const x of [-83, -75]) {
    box('stone', x, 0.09, -65, 1.4, 0.18, 5, '#a5a196', {hard: 1});
    for (const z of [-66.4, -63.6]) pose.a(0.18, 'pompe', x, z, 1);
    deco('steel', x, 3.98, -65, 1.6, 0.06, 0.4, '#ffdc7a');
    MV.feux.push({x, y: 3.9, z: -65, sorte: 'auvent'});
  }
  immeuble(-91, -78, -71, -72, {n: 1, f: 'seo', toit: 'plat', rdc: 'boutique', sto: '#97402f', m: 'enduit', col: '#e6decb'});
  panneau('ESSENCE', '#a8321f', -79, 4.25, -59.86, 5, 0);
  voiture(V_, -79, -65.6, PI / 2, '#8fa3ad');
  voiture(V_, -66, -70, 0.4, '#a8503f');
  barrel(-69.4, -73, 1);
  barrel(-68.6, -73.4, 0);
  barrel(-92.4, -70, 1);
  for (const [n, x, z, q, ...o] of [
    ['pneus', -70, -76.6, 0, 5],
    ['pneus', -69, -76.4, 0, 3],
    ['conteneur', -62, -75.6, 0, 6, '#7a4a3a'],
    ['caisse', -66.6, -75, 0, 0.9, 1],
    ['poubelle', -92.6, -62]
  ])
    pose(n, x, z, q || 0, ...o);
}
/* ---- le cinéma ---- */
function leCinema(V_) {
  const {A, immeuble, pose} = V_,
    {deco, panneau, maison} = A,
    B = '#a8674e';
  // la salle, sans fenêtre, haute de neuf mètres
  maison(-72, -30, 10, 12, 3, {
    front: 1,
    m: 'brique',
    col: B,
    nef: 1,
    hall: 1,
    ville: 1,
    solide: 1,
    brut: 1,
    toit: 'plat',
    parapet: 0.7,
    tile: '#6f3a30',
    sig: [
      ['....G..G....', '..........', '............', '..P.......'],
      ['............', '..........', '............', '..........'],
      ['............', '..........', '............', '..........']
    ],
    decor: [
      ['ecran', 0, -9.5, 0, 13, 5.6],
      ...[-4.6, -3.1, -1.6, -0.1, 1.4, 2.9, 4.4].flatMap(v => [
        ['fauteuils', -5.4, v, 2, 11],
        ['fauteuils', 5.4, v, 2, 11]
      ]),
      ['caisse', -10.6, 8.6, 0, 0.8, 1],
      ['plante', 10.9, 8.8]
    ]
  });
  for (const u of [-40, -36, -24, -20]) MV.feux.push({x: -72, y: 2.4, z: u, sorte: 'chevet'});
  // le hall d'entrée, sur la rue ; son toit est relié aux autres
  maison(-59, -30, 3, 8, 2, {
    front: 1,
    m: 'enduit',
    col: '#e2cfae',
    nef: 1,
    hall: 1,
    ville: 1,
    solide: 1,
    brut: 1,
    toit: 'plat',
    parapet: 0.95,
    trous: [
      [-57, -31.2, -55, -28.8],
      [-60.4, -39, -57.6, -37]
    ],
    tile: '#b58a5c',
    sig: [
      ['.V.GG.V.', '...', '..G..G..', '...'],
      ['f.f..f.f', '...', '........', '...']
    ],
    decor: [
      ['guichet', 0, -2.6, 0, 3],
      ['affiches', -7.55, 0, 1, 2],
      ['affiches', 7.55, 0, 3, 2],
      ['banquette', -5.9, -2.5, 0, 1.8],
      ['banquette', 5.9, -2.5, 0, 1.8],
      ['plante', -7.2, 2.2],
      ['plante', 7.2, 2.2]
    ]
  });
  // la façade : marquise à ampoules, colonne lumineuse, affiches
  box('steel', -54.9, 3.35, -30, 2.4, 0.5, 13, '#1e2636', {hard: 1});
  deco('steel', -53.66, 3.35, -30, 0.06, 0.34, 12.6, '#ffdf9e');
  for (let i = 0; i < 26; i++) {
    const z = -36.25 + i * 0.5;
    MV.ampoules.push([-53.6, 3.66, z]);
    if (i % 5 === 2) MV.feux.push({x: -54.4, y: 3, z, sorte: 'auvent'});
  }
  panneau('CE SOIR : LE GRAND SAUT', '#7d2f2a', -53.6, 3.35, -30, 6, PI / 2);
  for (const z of [-37, -23]) {
    deco('stone', -55.8, 5.6, z, 0.7, 11.2, 1.2, '#d8c49c');
    for (let i = 0; i < 7; i++) deco('steel', -55.4, 1.6 + i * 1.5, z, 0.1, 0.9, 0.8, '#ffdf9e');
  }
  // l'enseigne, assez haute pour qu'on passe dessous depuis la planche
  box('stone', -55.86, 9.9, -30, 0.4, 2.6, 12.8, '#1e2636', {hard: 1});
  for (const y of [8.7, 11.1]) deco('steel', -55.6, y, -30, 0.1, 0.12, 12.8, '#ffdf9e');
  panneau('CINÉMA', '#1e2636', -55.62, 9.9, -30, 11, PI / 2);
  for (let i = 0; i < 26; i++) MV.ampoules.push([-55.55, 8.62, -36.1 + i * 0.488], [-55.55, 11.2, -36.1 + i * 0.488]);
  // l'escalier de secours, qui mène au toit du hall
  escalierFer(A, -59, -47.4, -59, -38.2, 0, 6.14, 1.5);
  for (const z of [-44.4, -41.4]) deco('steel', -59, 0.9 + (z + 47.4) * 0.33, z, 0.1, 1.8 + (z + 47.4) * 0.66, 0.1, '#5f6b70');
  planche(A, -55.7, -30, -47.6, -30, 6.2, 1.5);
  box('steel', -55.9, 6.0, -30, 1, 0.3, 2.4, '#5f6b70', {hard: 1});
  /* les immeubles d'à côté */
  immeuble(-95, -48, -85, -36, {n: 4, f: 'ns', dos: 'e'});
  immeuble(-95, -30, -85, -20, {n: 3, f: 'e', dos: 'ns', toit: 'pente'});
  immeuble(-95, -20, -85, -12, {n: 4, f: 'se', dos: 'n'});
  immeuble(-72, -17, -62, -12, {n: 2, f: 's', dos: 'eo', toit: 'pente', rdc: 'boutique'});
  for (const [n, x, z, q, ...o] of [
    ['caisse', -83.6, -41, 0, 0.9, 2],
    ['caisse', -83.8, -39.8, 0, 0.7],
    ['tonneau', -83.4, -32],
    ['conteneur', -80, -45.4, 0, 6, '#4f6d7e'],
    ['poubelle', -83.4, -24],
    ['velo', -74, -14.4, 1],
    ['bancPublic', -80, -13, 0],
    ['cageots', -61, -44],
    ['caisse', -64, -45.6, 0, 1, 1],
    ['jardiniere', -59, -14.6, 0],
    ['tonneau', -76.6, -44],
    ['sacs', -72, -44.6, 0, 5],
    ['bucher', -84.4, -28, 1, 2.6]
  ])
    pose(n, x, z, q || 0, ...o);
  voiture(V_, -82, -15.2, 0, '#6d9088');
}
/* ---- le chantier : quatre dalles à ciel ouvert, un escalier, un échafaudage, une grue ---- */
function leChantier(V_) {
  const {A, pose} = V_,
    {deco, panneau} = A,
    BET = '#bcb6a8',
    N = [3.1, 6.2, 9.3, 12.4];
  // dalles, percées là où l'escalier arrive : tantôt à gauche, tantôt à droite
  N.forEach((y, k) => {
    const x1 = k < 3 ? 82 : 74,
      [a, b] = k % 2 ? [72, 74] : [70, 72],
      z0 = -33.2,
      z1 = -28.6;
    for (const [p, q, r, s] of [
      [62, -42, x1, z0],
      [62, z1, x1, -22],
      [62, z0, a, z1],
      [b, z0, x1, z1]
    ])
      if (r - p > 0.1) box('stone', (p + r) / 2, y - 0.15, (q + s) / 2, r - p, 0.3, s - q, BET, {hard: 1});
    for (const [x, z, w, l] of [
      [(62 + x1) / 2, -42.05, x1 - 62, 0.12],
      [(62 + x1) / 2, -21.95, x1 - 62, 0.12],
      [61.95, -32, 0.12, 20],
      [x1 + 0.05, -32, 0.12, 20]
    ])
      deco('stone', x, y - 0.15, z, w, 0.36, l, '#a8a294');
  });
  // poteaux ; ceux du dernier étage laissent voir leurs fers
  for (let k = 0; k < 5; k++) {
    const y0 = k ? N[k - 1] : 0,
      y1 = k < 4 ? N[k] - 0.3 : N[3] + 1;
    for (const x of [62.6, 68, 76, 81.4])
      for (const z of [-41.4, -35.4, -26.4, -22.6]) {
        if (k >= 3 && x > 74) continue;
        if (k < 4) box('stone', x, (y0 + y1) / 2, z, 0.44, y1 - y0, 0.44, '#aaa496', {hard: 1});
        else
          for (const s of [-0.13, 0.13]) for (const t of [-0.13, 0.13]) deco('steel', x + s, y1 - 0.4, z + t, 0.04, 1.3, 0.04, '#8a5a3c');
      }
  }
  for (const x of [76, 81.4])
    for (const z of [-41.4, -35.4, -26.4, -22.6])
      for (const s of [-0.13, 0.13]) for (const t of [-0.13, 0.13]) deco('steel', x + s, N[2] + 0.6, z + t, 0.04, 1.2, 0.04, '#8a5a3c');
  // volées de béton, l'une au-dessus de l'autre une fois sur deux
  for (let k = 0; k < 4; k++) {
    const y0 = k ? N[k - 1] : 0,
      h = N[k] - y0,
      n = 15,
      x = k % 2 ? 73 : 71,
      [a, b] = k % 2 ? [-33.2, -28.6] : [-28.6, -33.2];
    for (let i = 0; i < n; i++) {
      const y = y0 + ((i + 1) * h) / n;
      box('stone', x, y - 0.16, lerp(a, b, (i + 0.5) / n), 1.9, 0.32, 4.6 / n + 0.03, i % 2 ? '#b0aa9c' : '#a6a092', {hard: 1});
    }
    for (const s of k % 2 ? [1] : [-1]) {
      const X = x + s * 0.98;
      deco('steel', X, y0 + h / 2 + 1, -30.9, 0.05, 0.05, hypot(4.6, h), '#c9973c', 0, (k % 2 ? -1 : 1) * Math.atan2(h, 4.6));
      for (let i = 0; i <= 4; i++) deco('steel', X, lerp(y0, N[k], i / 4) + 0.5, lerp(a, b, i / 4), 0.05, 1, 0.05, '#c9973c');
    }
  }
  // murs de briques commencés, avec leurs fenêtres vides ; un trou vers la planche et un autre vers l'échafaudage
  const mur = (x0, z0, x1, z1, y, haut, trous = []) => {
    const q = x1 - x0 > z1 - z0,
      L = q ? x1 - x0 : z1 - z0,
      n = Math.round(L / 1);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        x = lerp(x0, x1, q ? u : 0.5),
        z = lerp(z0, z1, q ? 0.5 : u),
        t = trous.includes(i),
        H = max(0.5, haut + (hz(x, z, y) - 0.5) * 0.9);
      if (t) {
        box('brique', x, y + 0.45, z, q ? L / n : 0.26, 0.9, q ? 0.26 : L / n, '#b5674c', {br: 1});
        if (H > 2.5) box('brique', x, y + (2.2 + H) / 2, z, q ? L / n : 0.26, H - 2.2, q ? 0.26 : L / n, '#b5674c', {br: 1});
      } else
        for (let k = 0; k < H; k += 1.1) {
          const h = min(1.1, H - k);
          if (h > 0.2) box('brique', x, y + k + h / 2, z, q ? L / n : 0.26, h, q ? 0.26 : L / n, '#b5674c', {br: 1});
        }
    }
  };
  mur(62.9, -41.9, 81, -41.6, 0, 2.7, [2, 3, 7, 8, 13, 14]);
  mur(62.2, -41, 62.5, -30, 0, 2.7, [2, 3, 7, 8]);
  mur(69, -22.4, 81, -22.1, 0, 2.6, [2, 3, 8, 9]);
  mur(62.2, -41, 62.5, -30, 3.1, 2.5, [3, 4, 8]);
  mur(62.9, -41.9, 76, -41.6, 3.1, 2.4, [2, 3, 8, 9]);
  mur(70, -22.4, 81, -22.1, 3.1, 1.7, [4, 5]);
  mur(62.9, -41.9, 72, -41.6, 6.2, 1.6, [3, 4]);
  mur(62.2, -40, 62.5, -33, 6.2, 1.3);
  mur(62.9, -22.4, 72, -22.1, 6.2, 1.1);
  mur(76, -35, 76.3, -27, 0, 2.7, [3, 4]);
  mur(62.9, -35.5, 68, -35.2, 3.1, 2.6, [2]);
  mur(63, -41.9, 70, -41.6, 9.3, 1);
  // garde-corps provisoires, cordes orange
  for (const [y, x0, z0, x1, z1] of [
    [3.1, 82, -42, 82, -36],
    [6.2, 82, -42, 82, -36],
    [6.2, 73, -22, 82, -22],
    [9.3, 74, -42, 82, -42],
    [9.3, 62, -22, 74, -22],
    [9.3, 62, -42, 62, -30],
    [12.4, 62, -42, 74, -42],
    [12.4, 62, -22, 74, -22],
    [12.4, 62, -42, 62, -22],
    [12.4, 74, -42, 74, -22]
  ]) {
    const q = x1 - x0 > z1 - z0,
      L = q ? x1 - x0 : z1 - z0;
    for (const v of [0.5, 1]) deco('wood', (x0 + x1) / 2, y + v, (z0 + z1) / 2, q ? L : 0.05, 0.11, q ? 0.05 : L, '#c9803a');
    for (let i = 0, n = Math.round(L / 2); i <= n; i++)
      deco('wood', lerp(x0, x1, i / n), y + 0.55, lerp(z0, z1, i / n), 0.09, 1.1, 0.09, '#a5835c');
    box('wood', (x0 + x1) / 2, y + 0.8, (z0 + z1) / 2, q ? L : 0.1, 0.6, q ? 0.1 : L, '#000', {ghost: 1, br: 1});
  }
  // l'échafaudage, le long du mur de l'est ; on y passe depuis les dalles
  for (let k = 0; k < 3; k++) {
    const y = N[k];
    for (let i = 0; i < 8; i++)
      for (const t of [0, 1]) deco('wood', 82.9 + t * 0.8, y - 0.05, -41 + i * 2.55, 0.74, 0.08, 2.5, (i + t) % 2 ? '#a8804f' : '#96703f');
    box('wood', 83.2, y - 0.08, -32, 2.3, 0.12, 20.6, '#000', {ghost: 1, hard: 1});
    for (const v of [0.5, 1]) deco('steel', 84.2, y + v, -32, 0.05, 0.05, 20.6, '#c9973c');
    box('steel', 84.25, y + 0.75, -32, 0.08, 0.5, 20.6, '#000', {ghost: 1, hard: 1});
  }
  for (let i = 0; i <= 8; i++)
    for (const x of [82.3, 84.2]) {
      const z = -42.3 + i * 2.57;
      deco('steel', x, 5.3, z, 0.07, 10.6, 0.07, '#8b9298');
      if (x > 84) box('steel', x, 1.2, z, 0.1, 2.4, 0.1, '#000', {ghost: 1, hard: 1});
      if (i < 8 && x > 84)
        for (let k = 0; k < 3; k++) deco('steel', x + 0.05, k * 3.1 + 1.55, z + 1.28, 0.04, 0.04, 4, '#8b9298', 0, k % 2 ? 0.88 : -0.88);
    }
  // la planche qui vient du toit du commissariat
  planche(A, 47.6, -24, 62.2, -24, 6.22, 1.5);
  /* la grue */
  {
    const x = 89.5,
      z = -18,
      H = 33,
      J = '#d8a23c';
    box('stone', x, 0.4, z, 4, 0.8, 4, '#a8a294', {hard: 1});
    box('steel', x, 6, z, 1.7, 12, 1.7, '#000', {ghost: 1, hard: 1});
    for (const i of [-0.8, 0.8]) for (const j of [-0.8, 0.8]) deco('steel', x + i, H / 2, z + j, 0.16, H, 0.16, J);
    for (let y = 1; y < H; y += 1.6)
      for (const [a, b, r] of [
        [0, -0.8, 0],
        [0, 0.8, 0],
        [-0.8, 0, 1],
        [0.8, 0, 1]
      ]) {
        deco('steel', x + a, y, z + b, r ? 0.07 : 1.6, 0.07, r ? 1.6 : 0.07, J);
        deco('steel', x + a, y + 0.8, z + b, r ? 0.06 : 2.26, 0.06, r ? 2.26 : 0.06, J, 0, r ? 0.785 : 0, r ? 0 : 0.785);
      }
    deco('steel', x, H + 0.4, z, 2.4, 0.5, 2.4, '#8d8a84');
    deco('metal', x + 0.2, H + 1.7, z + 1.4, 1.5, 2, 1.4, '#e6decb');
    deco('verre', x - 0.3, H + 1.8, z + 1.4, 0.6, 1.3, 1.45, '#46566a');
    // la flèche tourne le dos au soleil : elle passe au-dessus des dalles
    const an = 2.78,
      fx = t => x + cos(an) * t,
      fz = t => z - sin(an) * t;
    for (const e of [-0.5, 0.5]) deco('steel', fx(17) + sin(an) * e, H + 1, fz(17) + cos(an) * e, 44, 0.14, 0.14, J, an);
    deco('steel', fx(17), H + 2.3, fz(17), 44, 0.12, 0.12, J, an);
    for (let t = -4; t < 38; t += 1.5) {
      deco('steel', fx(t), H + 1, fz(t), 0.07, 0.07, 1, J, an);
      for (const s of [-1, 1])
        deco(
          'steel',
          fx(t + 0.4) + sin(an) * 0.25 * s,
          H + 1.65,
          fz(t + 0.4) + cos(an) * 0.25 * s,
          1.6,
          0.06,
          0.06,
          J,
          an,
          0,
          t % 3 ? 0.95 : -0.95
        );
    }
    deco('stone', fx(-4.6), H + 0.6, fz(-4.6), 2.6, 1.8, 1.6, '#a8a294', an);
    deco('steel', x, H + 4.4, z, 0.3, 5.2, 0.3, J);
    for (const [t, l] of [
      [15, 30.6],
      [-2.6, 6.4]
    ])
      deco('steel', fx(t), H + 4.5, fz(t), l, 0.05, 0.05, '#3a4248', an, 0, t > 0 ? -0.17 : 0.85);
    deco('steel', fx(22), H - 5, fz(22), 0.05, 12, 0.05, '#3a4248');
    deco('steel', fx(22), H - 11.2, fz(22), 0.5, 0.6, 0.5, '#97402f');
    deco('wood', fx(22), H - 12.6, fz(22), 3.4, 0.7, 1.1, '#a8804f', 0.5);
    for (const s of [-1, 1]) deco('steel', fx(22) + s * 0.7, H - 11.9, fz(22) + s * 0.38 * -1, 0.04, 1.9, 0.04, '#3a4248', 0.5, 0, s * 0.8);
  }
  // la palissade et ses deux entrées
  const pal = (x0, z0, x1, z1) => {
    const q = x1 - x0 > z1 - z0,
      L = q ? x1 - x0 : z1 - z0,
      n = Math.round(L / 2);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        x = lerp(x0, x1, u),
        z = lerp(z0, z1, u);
      box(
        'metal',
        x,
        1.1,
        z,
        q ? L / n - 0.04 : 0.08,
        2.1,
        q ? 0.08 : L / n - 0.04,
        i % 5 === 2 ? '#c9973c' : hz(x, z) < 0.5 ? '#8f9a94' : '#99a39c',
        {hard: 1}
      );
      deco('steel', x - (q ? L / n / 2 : 0), 1.15, z - (q ? 0 : L / n / 2), 0.1, 2.3, 0.1, '#5a6166');
    }
  };
  pal(56.4, -47.6, 95.6, -47.6);
  pal(56.4, -47.4, 56.4, -35);
  pal(56.4, -29, 56.4, -12.4);
  pal(56.6, -12.4, 84, -12.4);
  pal(89, -12.4, 95.6, -12.4);
  panneau('CHANTIER INTERDIT AU PUBLIC', '#97402f', 56.3, 1.5, -26, 5, -PI / 2);
  panneau('ICI, BIENTÔT 40 LOGEMENTS', '#24446e', 70, 1.5, -12.28, 6, 0);
  for (const [n, x, z, q, ...o] of [
    ['conteneur', 88.6, -44.4, 0, 6, '#5f7a68'],
    ['conteneur', 88.6, -41.4, 0, 6, '#4f6d7e'],
    ['conteneur', 91.8, -31, 1, 6, '#c9973c'],
    ['toilettes', 94, -26, 3],
    ['toilettes', 94, -24.6, 3],
    ['tas', 60, -17.4, 0, 2.4],
    ['tas', 86.6, -36.6, 0, 1.9, '#a8a294'],
    ['tas', 59.6, -44, 0, 2, '#a5835c'],
    ['betonniere', 64.6, -17.6, 0.6],
    ['parpaings', 68, -17.4, 0, 4],
    ['parpaings', 71.6, -18.6, 0, 3],
    ['parpaings', 78, -16.6, 1, 4],
    ['sacs', 66, -14.8, 0, 6],
    ['sacs', 58.6, -31.4, 1, 4],
    ['grumes', 80, -18.6, 0],
    ['bucher', 75, -14, 0, 2.6],
    ['fourgon', 77.6, -45, 0, '#c9973c', '#4a5560'],
    ['barriere', 58.4, -34.6, 0],
    ['chevalet', 57.6, -29.6, 1],
    ['chevalet', 85, -13.4, 0],
    ['tonneau', 83.6, -46],
    ['tonneau', 84.4, -46.2]
  ])
    pose(n, x, z, q || 0, ...o);
  for (const [k, n, x, z, q, ...o] of [
    [0, 'parpaings', 65.6, -37.6, 1, 4],
    [0, 'sacs', 79, -39.6, 0, 5],
    [0, 'parpaings', 79.4, -30, 0, 3],
    [0, 'betonniere', 66, -25, 1],
    [0, 'chevalet', 78, -24.6, 0],
    [0, 'caisse', 66.4, -31, 0, 1, 2],
    [0, 'etabli', 64, -24, 0, 2],
    [1, 'parpaings', 66, -39.4, 0, 4],
    [1, 'caisse', 79.6, -38, 0, 0.9, 2],
    [1, 'sacs', 78.4, -25.4, 1, 5],
    [1, 'parpaings', 65.6, -25.4, 1, 4],
    [1, 'tonneau', 80.6, -30],
    [1, 'chevalet', 77, -31, 1],
    [2, 'parpaings', 79, -39.6, 1, 4],
    [2, 'caisse', 65, -37.6, 0, 1, 1],
    [2, 'sacs', 79.6, -26.4, 0, 6],
    [2, 'parpaings', 67, -31.6, 1, 3],
    [2, 'betonniere', 78, -31.6, 0.4],
    [3, 'parpaings', 65.4, -39, 0, 4],
    [3, 'sacs', 71.6, -25.6, 0, 5],
    [3, 'caisse', 64.6, -25, 0, 1, 2],
    [4, 'parpaings', 66, -37.6, 1, 4],
    [4, 'sacs', 66.6, -25.4, 0, 5],
    [4, 'tonneau', 71.6, -39.4]
  ])
    pose.a(k ? N[k - 1] : 0, n, x, z, q, ...o);
}
/* ---- le vieux quartier : petites maisons, ruelles pavées ---- */
function leVieuxQuartier(V_) {
  const {A, immeuble, pose} = V_,
    {deco} = A,
    vieille = (x, z, front, nom, o) => A.logis(x, z, front, nom, {ville: 1, ...o});
  vieille(61, 0, 2, 'cottage', {F: 1, m: 'mur', col: '#e2c9a2', vol: '#7f9a94', fume: 1});
  vieille(74, 0, 2, 'bourg', {F: 2, mir: -1, col: '#e0cfae', vol: '#8a9cab'});
  immeuble(83, -4, 94, 4, {n: 3, f: 'nso', toit: 'pente', rdc: 'boutique', bal: 0});
  immeuble(57, 9, 65, 17, {n: 3, f: 'soe', dos: 'n', toit: 'pente', bal: 0, rdc: 'porte'});
  vieille(74, 13, 0, 'bourg', {F: 1, m: 'mur', col: '#d8b592', vol: '#3f5f45'});
  vieille(87, 14, 3, 'cottage', {F: 1, col: '#dccba8', vol: '#7d2f2a', m: 'mur'});
  immeuble(57, 21, 67, 28, {n: 2, f: 'one', dos: 's', toit: 'pente', bal: 0});
  vieille(75, 27, 2, 'cottage', {F: 1, mir: -1, col: '#e9dfc8', vol: '#8a6a34', fume: 1});
  immeuble(84, 21, 94, 26, {n: 3, f: 'no', dos: 'se', toit: 'pente', bal: 0, rdc: 'porte'});
  immeuble(57, 31, 66, 36, {n: 3, f: 'so', dos: 'ne', toit: 'pente', bal: 0});
  vieille(88, 32, 0, 'bourg', {F: 1, mir: -1, m: 'mur', col: '#c9d0c4', vol: '#35506e'});
  immeuble(93, 6, 96, 18, {n: 2, f: 'o', toit: 'pente', bal: 0, rdc: 'porte'});
  // des fils à linge et des lanternes d'une façade à l'autre
  for (const [x0, z0, x1, z1, y] of [
    [65, 12, 69, 12, 4.4],
    [79, 12.6, 83, 12.6, 4],
    [62, 17, 62, 21, 4.6],
    [89, 26, 89, 28, 4.2]
  ]) {
    const q = x1 > x0,
      L = q ? x1 - x0 : z1 - z0,
      n = Math.round(L / 0.8);
    deco('steel', (x0 + x1) / 2, y, (z0 + z1) / 2, q ? L : 0.02, 0.02, q ? 0.02 : L, '#d8d2c0');
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      deco(
        'wood',
        lerp(x0, x1, t),
        y - 0.36,
        lerp(z0, z1, t),
        q ? 0.6 : 0.03,
        0.7,
        q ? 0.03 : 0.6,
        ['#e8e2d2', '#8fa5b0', '#c98a7a', '#d8c49c'][(i + Math.round(x0)) % 4]
      );
    }
  }
  // une arche entre deux maisons
  for (const [x, z] of [
    [67, 1],
    [80.8, 14]
  ]) {
    for (const s of [-1, 1]) box('pierre', x + s * 1.6, 1.4, z, 0.5, 2.8, 0.7, '#cbbd9d', {hard: 1});
    box('pierre', x, 3.1, z, 3.8, 0.7, 0.7, '#cbbd9d', {hard: 1});
    deco('stone', x, 3.5, z, 4, 0.12, 0.9, '#ddd0b2');
    deco('steel', x, 2.5, z, 0.2, 0.3, 0.2, '#ffdc7a');
    MV.feux.push({x, y: 2.5, z, sorte: 'mur'});
  }
  for (const [n, x, z, q, ...o] of [
    ['lavoir', 80, 24.6, 1],
    ['bancPublic', 69, 20.4, 1],
    ['tonneau', 68.4, 5.2],
    ['tonneau', 69.2, 5],
    ['jardiniere', 63.4, 5.4, 0, 1.6],
    ['jardiniere', 72, 19.2, 0],
    ['charrette', 80.6, 8, 0.3],
    ['potager', 70.6, 33.6, 0, 2, 3.4],
    ['cloture', 68.6, 33.6, 1, 4],
    ['cloture', 72.6, 33.6, 1, 4],
    ['caisse', 82, 19.4, 0, 0.8, 1],
    ['cageots', 65.8, 24.6, 1, 3],
    ['bucher', 71.44, 31.5, 2, 2.2],
    ['poulailler', 78.6, 33.4],
    ['cabanon', 81.6, 34, 1],
    ['jardiniere', 81.4, 5.2, 0, 1.6],
    ['velo', 65.6, 14.6, 1],
    ['bancPublic', 62, 30.2, 2],
    ['tonneau', 83, 28.6],
    ['caisse', 94.6, 20, 0, 0.8, 2]
  ])
    pose(n, x, z, q || 0, ...o);
}
