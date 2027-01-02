/* ---------- cartes ---------- */
// une carte = son décor, ses collisions, ses bâtiments, son sol ; useMap change toutes les références d'un coup.
// MA : le stand de tir ; MC : le village (465-village.js) ; MV : la ville (4653-ville.js) ; MS : la station de ski (4659-station.js)
const nouvelleCarte = o => ({
  g: new T.Group(),
  bx: [],
  cells: Array.from({length: CN * CN}, () => []),
  blds: [],
  barrels: [],
  smokes: [],
  hf: null,
  map: null,
  fond: '#3d463a', // couleur de la petite carte hors de l'image
  poi: [],
  tours: [],
  portes: [],
  feux: [], // les lampes, allumées la nuit
  ampoules: [], // celles des guirlandes
  etals: [],
  vendeurs: [],
  dehors: [],
  tr: [[], []], // arbres ronds, peupliers
  haies: [],
  caches: [], // du bon butin sous terre : [x, y, z]
  // ce qu'on trouve en (x, z) ; sans rien dire : ni eau, ni blé, ni souterrain
  eau: -99, // hauteur de l'eau
  lac: () => 9, // moins de 1 dans l'eau, puis de plus en plus grand en s'éloignant de la rive
  dep: () => 0, // profondeur du souterrain
  ble: () => 0, // 1 dans le blé
  pas: () => 'herbe', // ce qu'on entend sous les pieds
  brume: '#d8cfbe',
  ...o
});
const MA = nouvelleCarte({
  g: WG,
  bx,
  cells,
  blds,
  barrels,
  smokes,
  hf: null,
  map: null,
  poi: [...SITES, ...FARMS],
  pas: (x, z) => (roadD(x, z) < 3 ? 'terre' : 'herbe'),
  sun: [-0.7, 0.38, -0.55],
  fog: [76.5, 594]
});
// habitee : une carte où l'on joue vraiment, avec ses portes, ses marchands, sa nuit
const MC = nouvelleCarte({habitee: 1, nom: 'village', fond: '#8fa870', sun: [-0.8, 0.4, -0.45], fog: [136, 612]});
const MV = nouvelleCarte({habitee: 1, nom: 'ville', fond: '#a9a294', sun: [-0.72, 0.46, 0.5], fog: [110, 560], brume: '#dcd0bd'});
const MS = nouvelleCarte({
  habitee: 1,
  nom: 'station',
  fond: '#dfe6ee',
  sun: [-0.66, 0.36, 0.52],
  fog: [95, 640],
  brume: '#d3dbe6',
  // tout ce qui regarde le ciel est blanc, et la neige renvoie la lumière d'en bas
  neige: 1,
  zenith: [0.17, 0.36, 0.63],
  ciel: ['#b9cdf0', '#a9b9d6', 0.92],
  soleil: ['#ffe2bd', 2.15]
});
scene.add(MC.g, MV.g, MS.g);
let cur = MA,
  mapS = null,
  portes = MA.portes,
  FEUX = MA.feux;
// là où l'on pose les gens et les objets : la rue, même au-dessus d'un sous-sol ; le tablier d'un pont
const surface = (x, z) => (cur.marche ? cur.marche(x, z) : H(x, z));
function useMap(m) {
  cur = m;
  for (const c of [MA, MC, MV, MS]) c.g.visible = c === m;
  gNuit.ng.value = m.neige || 0;
  gNuit.rl.value = m.relief || null;
  portes = m.portes;
  FEUX = m.feux;
  bx = m.bx;
  cells = m.cells;
  blds = m.blds;
  barrels = m.barrels;
  smokes = m.smokes;
  HF = m.hf;
  if (m.map) mapS = m.map;
  // fin d'après-midi partout, sauf si l'on a choisi la nuit (467-nuit.js) ; le stand reste en plein jour
  if (nuit_.ici) eclairer(m, !!m.habitee && nuit_.on);
}
// voiture garée, d'un seul maillage ; la carrosserie prend la couleur de chaque exemplaire.
// loin : la même, en blocs carrés et roues à huit pans, à plus de trente mètres
const carGeo = loin => {
  const bloc_ = (w, h, d, r) => (loin ? new T.BoxGeometry(w, h, d) : rb(w, h, d, r)),
    roue = (r, l) => (loin ? new T.CylinderGeometry(r, r, l, 7).rotateX(PI / 2) : cy(r, l)),
    k = new Mk(),
    W1 = C('#ffffff'),
    g = C('#10161b'),
    t = C('#0c0d0e'),
    c = C('#8f9698'),
    l = C('#fff3cf'),
    r = C('#7d120c');
  k.add(bloc_(4.3, 0.52, 1.78, 0.14), 'c', 0, 0.56, 0, 0, 0, 0, W1).add(bloc_(4.1, 0.2, 1.66, 0.08), 'c', 0, 0.84, 0, 0, 0, 0, W1);
  const s = new T.Shape();
  s.moveTo(-1.55, 0);
  s.lineTo(-1.05, 0.56);
  s.lineTo(0.55, 0.58);
  s.lineTo(1.2, 0);
  const e = new T.ExtrudeGeometry(s, {depth: 1.42, bevelEnabled: !loin, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2});
  e.translate(0, 0, -0.71);
  k.add(e, 'c', -0.1, 0.9, 0, 0, 0, 0, g);
  k.add(bloc_(1.55, 0.07, 1.44, 0.03), 'c', -0.36, 1.49, 0, 0, 0, 0, W1);
  for (const z of [-0.72, 0.72])
    for (const x of [-1.0, -0.12, 0.55])
      k.add(bloc_(0.07, 0.56, 0.06, 0.01), 'c', x - 0.1, 1.2, z, 0, 0, x > 0.5 ? 0.55 : x < -0.5 ? -0.5 : 0, W1);
  for (const x of [-1.35, 1.33])
    for (const z of [-0.82, 0.82]) {
      k.add(roue(0.33, 0.22), 'c', x, 0.33, z, 0, 0, 0, t);
      if (!loin) k.add(roue(0.19, 0.235), 'c', x, 0.33, z, 0, 0, 0, c);
    }
  k.add(bloc_(0.1, 0.14, 0.4, 0.03), 'c', 2.13, 0.66, 0.58, 0, 0, 0, l)
    .add(bloc_(0.1, 0.14, 0.4, 0.03), 'c', 2.13, 0.66, -0.58, 0, 0, 0, l)
    .add(bloc_(0.1, 0.13, 0.36, 0.03), 'c', -2.13, 0.7, 0.6, 0, 0, 0, r)
    .add(bloc_(0.1, 0.13, 0.36, 0.03), 'c', -2.13, 0.7, -0.6, 0, 0, 0, r)
    .add(bloc_(0.12, 0.16, 1.7, 0.04), 'c', 2.14, 0.42, 0, 0, 0, 0, t)
    .add(bloc_(0.12, 0.16, 1.7, 0.04), 'c', -2.14, 0.42, 0, 0, 0, 0, t);
  return souder(k.geo(k.m.get('c')));
};
