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
    d: '<path d="M4.5 17.5C3 16 4 13.5 6 11.5l6-6c2-2 5-3 6.5-1.5s.5 4.5-1.5 6.5l-6 6c-2 2-5 2.5-6.5 1zM9 9.5l2.5 1M12 6.5l2.5 1M6.5 12.5 9 13.5"/>'
  },
  {
    cle: 'epiciere',
    n: 'l’Épicière',
    o: 'à l’épicerie',
    b: 'epicerie',
    c: '#8aac62',
    d: '<path d="M12 8c-2-2-7-1.5-7 4 0 4 3 8 5 8 1 0 1.3-.5 2-.5s1 .5 2 .5c2 0 5-4 5-8 0-5.5-5-6-7-4zM12 8c0-2.5 1-4 3-4.5"/>'
  },
  {
    cle: 'cafetier',
    n: 'le Cafetier',
    o: 'au café',
    b: 'cafe',
    c: '#a34a38',
    d: '<path d="M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10.5h1.5a2.3 2.3 0 0 1 0 4.6H16M8.5 5.5v-2M12.5 5.5v-2"/>'
  },
  {
    cle: 'instit',
    n: 'l’Instituteur',
    o: 'à l’école',
    b: 'ecole',
    c: '#5b7fa6',
    d: '<path d="M12 7c-2-1.5-5-2-8-1.5V17c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5.5C17 5 14 5.5 12 7zM12 7v11.5"/>'
  },
  {
    cle: 'gendarme',
    n: 'le Gendarme',
    o: 'à la gendarmerie',
    b: 'gendarmerie',
    c: '#3f5f8f',
    d: '<path d="M12 3.5 19 6v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6zM9 11.5l2.2 2.2L15.5 9.5"/>'
  },
  {
    cle: 'medecin',
    n: 'le Médecin',
    o: 'au dispensaire',
    b: 'dispensaire',
    c: '#e9ece6',
    d: '<path d="M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5z"/>'
  },
  {
    cle: 'sonneur',
    n: 'le Sonneur',
    o: 'tout en haut du clocher',
    s: [
      [-11.4, 14.42, -30.2],
      [-8.7, 14.42, -30.6]
    ],
    c: '#c9a05a',
    d: '<path d="M6 17c1.5-2 1.5-4 1.5-7a4.5 4.5 0 0 1 9 0c0 3 0 5 1.5 7zM10.5 20h3M12 5.5v-2"/>'
  },
  {
    cle: 'meunier',
    n: 'le Meunier',
    o: 'tout en haut du moulin',
    s: [
      [-71.2, 13.32, -64.2],
      [-68.9, 13.32, -65.1]
    ],
    c: '#cbbb9c',
    d: '<path d="M12 12 5 5M12 12l7-7M12 12l7 7M12 12l-7 7M8.5 8.5 11 6M15.5 8.5 18 11M15.5 15.5 13 18M8.5 15.5 6 13"/>'
  },
  {
    cle: 'pecheur',
    n: 'le Pêcheur',
    o: 'à la cabane du lac',
    b: [-37.5, 58.6],
    c: '#6fa8b8',
    d: '<path d="M4 12c3-4.5 8-5.5 12-2l4-3v10l-4-3c-4 3.5-9 2.5-12-2zM8.5 11h.1"/>'
  },
  {
    cle: 'fermier',
    n: 'le Fermier',
    o: 'dans la grange',
    b: [51, -75],
    c: '#94835d',
    d: '<path d="M12 21V10M6.5 4v4a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2V4M12 10V4"/>'
  },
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
    d: '<path d="M6.5 11h11v9h-11zM9 11V8a3 3 0 0 1 6 0v3M12 14.5v2"/>'
  },
  {
    cle: 'forgeron',
    n: 'le Forgeron',
    o: 'à la forge',
    b: [38, 26],
    c: '#6a7078',
    d: '<path d="M4 8h16c0 3-2.5 4-5.5 4.5V15l2.5 4H8l2.5-4v-2.5C7 12 5 11 4 8z"/>'
  }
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
/* jetons et médailles : de petits dessins au trait, nets à toutes les tailles */
const dessins = {};
const dessin_ = (cle, l, h, d) =>
  (dessins[cle] ||=
    'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${l} ${h}">${d}</svg>`));
// une étoile à cinq branches, de rayon r
const etoile = (x, y, r) =>
  `M${Array.from({length: 10}, (_, k) => {
    const q = k % 2 ? r * 0.42 : r,
      a = (k * PI) / 5 - PI / 2;
    return `${(x + q * cos(a)).toFixed(1)} ${(y + q * sin(a)).toFixed(1)}`;
  }).join('L')}z`;
const imgJeton = () =>
  dessin_(
    'jeton',
    24,
    24,
    `<circle cx="12" cy="12" r="11" fill="#e2b04f"/><circle cx="12" cy="12" r="8.6" fill="none" stroke="#b27f2b" stroke-width="1.3"/><path d="${etoile(12, 12.3, 5.4)}" fill="#8f601c"/>`
  );
// ruban à la couleur du métier, disque d'or et motif ; pas encore trouvée : une ombre
const imgMedaille = (i, eue) => {
  const m = MEDAILLES[i],
    [ru, li, bord, or, enc] = eue
      ? [m.c, '#f4ead2', '#a87527', '#e2b04f', '#6b4413']
      : ['#3b424c', '#464e59', '#2a3038', '#3b424c', '#262b32'];
  return dessin_(
    `m${i}${+!!eue}`,
    64,
    76,
    `<path d="M18 0h28v22L32 32 18 22z" fill="${ru}"/><path d="M29 0h6v30l-3 2-3-2z" fill="${li}"/><circle cx="32" cy="49" r="26" fill="${bord}"/><circle cx="32" cy="49" r="22.5" fill="${or}"/><g fill="none" stroke="${enc}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" transform="translate(16 33) scale(1.334)">${m.d}</g>`
  );
};
