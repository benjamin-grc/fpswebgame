/* ---------- ce qui a de la valeur : niveaux, prix, médailles, missions ---------- */
// Tout se règle ici. L'expérience, les jetons, les médailles et les missions d'un joueur sont gardés avec sa réserve (serveur/index.js) ;
// l'écran est dans 797-carriere.js.
const NIVEAU_MAX = 30,
  // expérience à réunir en tout pour atteindre le niveau n : 150 pour le deuxième, puis 50 de plus à chaque marche
  xpPour = n => 150 * (n - 1) + 25 * (n - 1) * (n - 2),
  niveauDe = x => {
    let n = 1;
    while (n < NIVEAU_MAX && x >= xpPour(n + 1)) n++;
    return n;
  },
  GRADES = [
    'Égaré',
    'Glaneur',
    'Maraudeur',
    'Éclaireur',
    'Passeur',
    'Contrebandier',
    'Franc-tireur',
    'Vétéran',
    'Fantôme',
    'Légende du village'
  ],
  gradeDe = n => GRADES[min(GRADES.length - 1, floor((n - 1) / 3))],
  // jetons offerts en atteignant ce niveau
  primeDe = n => 40 + 10 * n;
// expérience gagnée
const XP = {sortie: 100, kill: 50, tombe: 10, medaille: 150, butin: 0.1, bot: 10, victoire: 150, podium: 50};
const REPRISE = 0.4, // part du prix que le marchand rend
  DOUBLE = 60; // une médaille qu'on a déjà
// par arme, dans l'ordre de W : prix, et niveau à partir duquel le marchand la vend
const PRIX = [320, 620, 90, 200, 220, 400, 700, 480, 380, 240, 140, 360, 160, 240, 950, 420, 260],
  NIVEAU = [4, 13, 1, 1, 2, 8, 16, 11, 6, 3, 1, 7, 1, 3, 20, 9, 5];
// accessoires et le reste : prix, niveau
const TARIF = {
  rouge: [60, 1],
  vert: [50, 1],
  courte: [50, 2],
  lrouge: [70, 2],
  incl: [80, 3],
  holo: [90, 3],
  x2: [140, 5],
  lvert: [130, 6],
  comp: [150, 7],
  grand: [170, 8],
  linfra: [180, 9],
  x3: [220, 10],
  bipied: [160, 11],
  sil: [320, 12],
  vari: [420, 15],
  x6: [400, 18],
  soin: [35, 1],
  gren: [45, 1],
  fumi: [25, 2],
  flash: [35, 3],
  p: [70, 2]
};
// une boîte de balles, comme le marchand les vend : deux chargeurs
const deuxCharg = i => max(10, W[i].mag * 2),
  prixBalles = (i, n) => (PRIX[i] / 14) * (n / deuxCharg(i));
function prix(it) {
  if (it.k === 'w')
    return PRIX[it.i] * [1, 1.35, 1.9][it.rar || 0] + Object.values(it.att || {}).reduce((s, id) => s + (TARIF[id] ? TARIF[id][0] : 60), 0);
  if (it.k === 'a') return prixBalles(it.i, balles(it));
  const t = TARIF[it.k === 'x' ? it.id : PARK[it.k] || it.k];
  return t ? t[0] : 0;
}
const prixAchat = it => max(1, Math.ceil(prix(it))),
  prixVente = it => max(1, floor(prix(it) * REPRISE)),
  niveauPour = it => (it.k === 'w' || it.k === 'a' ? NIVEAU[it.i] : (TARIF[it.k === 'x' ? it.id : PARK[it.k] || it.k] || [0, 1])[1]);
/* les médailles : chacune ne se trouve qu'en un lieu du village, et pas à chaque fois */
// cle : son nom dans la réserve, qui ne doit plus changer ; b : maison où elle est cachée, par son nom ou son centre ; ou une liste de cachettes [x, y, z]
// c : couleur du ruban ; d : dessin de neuf points sur neuf, une ligne par nombre
const MEDAILLES = [
  {
    cle: 'boulanger',
    n: 'le Boulanger',
    o: 'à la boulangerie',
    b: 'boulangerie',
    c: '#d9a94f',
    d: [0, 124, 254, 341, 511, 511, 254, 124, 0]
  },
  {cle: 'epiciere', n: 'l’Épicière', o: 'à l’épicerie', b: 'epicerie', c: '#8aac62', d: [16, 40, 108, 254, 511, 511, 254, 254, 108]},
  {cle: 'cafetier', n: 'le Cafetier', o: 'au café', b: 'cafe', c: '#a34a38', d: [84, 42, 84, 0, 508, 506, 508, 504, 240]},
  {cle: 'instit', n: 'l’Instituteur', o: 'à l’école', b: 'ecole', c: '#5b7fa6', d: [0, 238, 341, 341, 341, 341, 341, 511, 16]},
  {
    cle: 'gendarme',
    n: 'le Gendarme',
    o: 'à la gendarmerie',
    b: 'gendarmerie',
    c: '#3f5f8f',
    d: [16, 56, 511, 254, 124, 254, 238, 198, 130]
  },
  {cle: 'medecin', n: 'le Médecin', o: 'au dispensaire', b: 'dispensaire', c: '#e9ece6', d: [56, 56, 56, 511, 511, 511, 56, 56, 56]},
  {
    cle: 'sonneur',
    n: 'le Sonneur',
    o: 'tout en haut du clocher',
    s: [
      [-10.5, 14.42, -31.4],
      [-9.4, 14.42, -32.6]
    ],
    c: '#c9a05a',
    d: [16, 56, 124, 124, 124, 254, 254, 511, 16]
  },
  {
    cle: 'meunier',
    n: 'le Meunier',
    o: 'tout en haut du moulin',
    s: [
      [-70.5, 12.57, -64.4],
      [-69.4, 12.57, -65.6]
    ],
    c: '#cbbb9c',
    d: [257, 130, 68, 40, 16, 40, 68, 130, 257]
  },
  {cle: 'pecheur', n: 'le Pêcheur', o: 'à la cabane du lac', b: [-37.5, 58.6], c: '#6fa8b8', d: [0, 57, 125, 255, 511, 255, 125, 57, 0]},
  {cle: 'fermier', n: 'le Fermier', o: 'dans la grange', b: [51, -75], c: '#94835d', d: [84, 84, 214, 214, 124, 56, 16, 16, 16]},
  {
    cle: 'passeur',
    n: 'le Passeur',
    o: 'dans le souterrain',
    s: [
      [-22.6, -2.98, 9.4],
      [-29.4, -2.98, 29.2],
      [-23.4, -2.98, 11.6]
    ],
    c: '#7a6a8a',
    d: [56, 68, 68, 254, 254, 238, 238, 254, 254]
  },
  {cle: 'forgeron', n: 'le Forgeron', o: 'à la forge', b: [38, 26], c: '#6a7078', d: [254, 511, 510, 254, 56, 56, 56, 56, 56]}
];
/* les missions : trois à la fois, une par filière ; la suivante arrive quand on a touché la récompense */
// b : but à atteindre ; j, x : jetons et expérience ; f(e) : ce que l'expédition qui vient de finir rapporte
// e : {vivant, kills, tetes, pist, jetons, medailles, valeur, armes, acc, plaques, rares, sortie, lieux}
const MISSIONS = [
  [
    'Fouille',
    {id: 'f1', n: 'Ressortir vivant du village', b: 1, j: 60, x: 60, f: e => e.vivant},
    {id: 'f2', n: 'Rapporter 3 accessoires en une fois', b: 1, j: 90, x: 80, f: e => e.vivant && e.acc >= 3},
    {id: 'f3', n: 'Rapporter 200 jetons trouvés au village', b: 200, j: 120, x: 120, f: e => e.vivant && e.jetons},
    {id: 'f4', n: 'Rapporter une arme rare ou épique', b: 1, j: 150, x: 120, f: e => e.vivant && e.rares > 0},
    {id: 'f5', n: 'Rapporter 5 plaques de blindage', b: 5, j: 180, x: 150, f: e => e.vivant && e.plaques},
    {id: 'f6', n: 'Rapporter pour 600 jetons de butin en une fois', b: 1, j: 250, x: 200, f: e => e.vivant && e.valeur >= 600},
    {id: 'f7', n: 'Ressortir vivant 5 fois de suite', b: 5, j: 400, x: 300, suite: 1, f: e => e.vivant},
    {id: 'f8', n: 'Rapporter 2000 jetons trouvés au village', b: 2000, j: 800, x: 500, f: e => e.vivant && e.jetons}
  ],
  [
    'Combat',
    {id: 'c1', n: 'Abattre un autre joueur', b: 1, j: 80, x: 60, f: e => e.kills},
    {id: 'c2', n: 'Abattre quelqu’un puis ressortir vivant', b: 1, j: 120, x: 100, f: e => e.vivant && e.kills > 0},
    {id: 'c3', n: 'Abattre 3 joueurs d’une balle dans la tête', b: 3, j: 160, x: 140, f: e => e.tetes},
    {id: 'c4', n: 'Abattre quelqu’un au pistolet', b: 1, j: 180, x: 150, f: e => e.pist},
    {id: 'c5', n: 'Abattre 3 joueurs en une seule expédition', b: 1, j: 260, x: 200, f: e => e.kills >= 3},
    {id: 'c6', n: 'Abattre 20 joueurs', b: 20, j: 500, x: 350, f: e => e.kills},
    {id: 'c7', n: 'Abattre 60 joueurs', b: 60, j: 1200, x: 700, f: e => e.kills}
  ],
  [
    'Exploration',
    {id: 'e1', n: 'Rapporter une médaille', b: 1, j: 80, x: 60, f: e => e.vivant && e.medailles},
    {id: 'e2', n: 'Passer par le souterrain, puis ressortir vivant', b: 1, j: 100, x: 80, f: e => e.vivant && e.lieux.has('souterrain')},
    {id: 'e3', n: 'Monter au clocher, puis ressortir vivant', b: 1, j: 120, x: 100, f: e => e.vivant && e.lieux.has('clocher')},
    {id: 'e4', n: 'S’en aller par le ponton du lac', b: 1, j: 140, x: 120, f: e => e.vivant && e.sortie === 4},
    {
      id: 'e5',
      n: 'Clocher et moulin en une seule expédition',
      b: 1,
      j: 200,
      x: 160,
      f: e => e.vivant && e.lieux.has('clocher') && e.lieux.has('moulin')
    },
    {id: 'e6', n: 'Réunir 6 médailles différentes', b: 6, j: 400, x: 300, total: 1, f: () => coffre.md.length},
    {id: 'e7', n: 'Réunir les 12 médailles', b: 12, j: 2000, x: 1000, total: 1, f: () => coffre.md.length}
  ]
];
/* petits dessins au point, comme la police : une ligne par nombre, un bit par point */
const dessins = {};
function dessinPoints(cle, n, fn) {
  if (dessins[cle]) return dessins[cle];
  const c = document.createElement('canvas');
  c.width = c.height = n;
  fn(c.getContext('2d'));
  return (dessins[cle] = c.toDataURL());
}
const pose_ = (g, l, n, x, y, c) => {
  g.fillStyle = c;
  l.forEach((v, j) => {
    for (let i = 0; i < n; i++) if ((v >> (n - 1 - i)) & 1) g.fillRect(x + i, y + j, 1, 1);
  });
};
// pièce frappée d'une étoile
const imgJeton = () =>
  dessinPoints('jeton', 12, g => {
    pose_(g, [504, 1020, 2046, 4095, 4095, 4095, 4095, 4095, 4095, 2046, 1020, 504], 12, 0, 0, '#6e4a1c');
    pose_(g, [504, 1020, 1020, 1020, 1020, 1020, 1020, 504], 12, 0, 2, '#e8b44e');
    pose_(g, [504, 768, 512, 512], 12, 0, 1, '#ffe19a');
    pose_(g, [32, 112, 248, 112, 80], 9, 2, 3, '#8a5c22');
  });
// ruban, disque d'or et motif ; pas encore trouvée : une ombre
const imgMedaille = (i, eue) =>
  dessinPoints(`m${i}${+!!eue}`, 21, g => {
    const m = MEDAILLES[i],
      ru = [7681, 3970, 1988, 1008, 496],
      ro = [496, 1016, 2044, 4094, 8191, 8191, 8191, 8191, 8191, 4094, 2044, 1016, 496];
    pose_(
      g,
      ru.map(() => 4094 & 0x7fc),
      13,
      4,
      0,
      eue ? m.c : '#3a414d'
    );
    pose_(g, [64, 64, 64, 64, 64], 13, 4, 0, eue ? '#f4ead2' : '#454d5a');
    pose_(g, ro, 13, 4, 6, eue ? '#6e4a1c' : '#23272f');
    pose_(g, ro.slice(0, -2), 13, 4, 7, eue ? '#d9a13f' : '#3a414d');
    pose_(g, [248, 512, 1024, 1024, 0], 13, 4, 7, eue ? '#ffe19a' : '#454d5a');
    pose_(g, m.d, 9, 6, 8, eue ? '#5a3a14' : '#262b34');
  });
