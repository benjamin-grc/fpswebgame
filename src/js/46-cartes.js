/* ---------- cartes ---------- */
// une carte = son décor, ses collisions, ses bâtiments, son sol ; useMap change toutes les références d'un coup.
// MA : le stand de tir ; MC : le village (465-village.js)
const MA = {
  g: WG,
  bx,
  cells,
  blds,
  barrels,
  smokes,
  hf: null,
  map: null,
  poi: [...SITES, ...FARMS],
  sun: [-0.7, 0.38, -0.55],
  fog: [76.5, 594],
  brume: '#d8cfbe'
};
const MC = {
  g: new T.Group(),
  bx: [],
  cells: Array.from({length: CN * CN}, () => []),
  blds: [],
  barrels: [],
  smokes: [],
  hf: null,
  map: null,
  poi: [],
  tours: [],
  sun: [-0.8, 0.4, -0.45],
  fog: [136, 612],
  brume: '#d8cfbe'
};
scene.add(MC.g);
let cur = MA,
  mapS = null;
function useMap(m) {
  cur = m;
  MA.g.visible = m === MA;
  MC.g.visible = m === MC;
  bx = m.bx;
  cells = m.cells;
  blds = m.blds;
  barrels = m.barrels;
  smokes = m.smokes;
  HF = m.hf;
  if (m.map) mapS = m.map;
  // fin d'après-midi partout : le soleil bas et la brume changent un peu d'une carte à l'autre
  SUN.set(...m.sun).normalize();
  [scene.fog.near, scene.fog.far] = m.fog;
  scene.fog.color.set(m.brume);
  sky.material.uniforms.f.value.set(m.brume);
}
// voiture garée, d'un seul maillage ; la carrosserie prend la couleur de chaque exemplaire
const carGeo = (() => {
  const k = new Mk(),
    W1 = C('#ffffff'),
    g = C('#10161b'),
    t = C('#0c0d0e'),
    c = C('#8f9698'),
    l = C('#fff3cf'),
    r = C('#7d120c');
  k.add(rb(4.3, 0.52, 1.78, 0.14), 'c', 0, 0.56, 0, 0, 0, 0, W1).add(rb(4.1, 0.2, 1.66, 0.08), 'c', 0, 0.84, 0, 0, 0, 0, W1);
  const s = new T.Shape();
  s.moveTo(-1.55, 0);
  s.lineTo(-1.05, 0.56);
  s.lineTo(0.55, 0.58);
  s.lineTo(1.2, 0);
  const e = new T.ExtrudeGeometry(s, {depth: 1.42, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2});
  e.translate(0, 0, -0.71);
  k.add(e, 'c', -0.1, 0.9, 0, 0, 0, 0, g);
  k.add(rb(1.55, 0.07, 1.44, 0.03), 'c', -0.36, 1.49, 0, 0, 0, 0, W1);
  for (const z of [-0.72, 0.72])
    for (const x of [-1.0, -0.12, 0.55])
      k.add(rb(0.07, 0.56, 0.06, 0.01), 'c', x - 0.1, 1.2, z, 0, 0, x > 0.5 ? 0.55 : x < -0.5 ? -0.5 : 0, W1);
  for (const x of [-1.35, 1.33])
    for (const z of [-0.82, 0.82]) k.add(cy(0.33, 0.22), 'c', x, 0.33, z, 0, 0, 0, t).add(cy(0.19, 0.235), 'c', x, 0.33, z, 0, 0, 0, c);
  k.add(rb(0.1, 0.14, 0.4, 0.03), 'c', 2.13, 0.66, 0.58, 0, 0, 0, l)
    .add(rb(0.1, 0.14, 0.4, 0.03), 'c', 2.13, 0.66, -0.58, 0, 0, 0, l)
    .add(rb(0.1, 0.13, 0.36, 0.03), 'c', -2.13, 0.7, 0.6, 0, 0, 0, r)
    .add(rb(0.1, 0.13, 0.36, 0.03), 'c', -2.13, 0.7, -0.6, 0, 0, 0, r)
    .add(rb(0.12, 0.16, 1.7, 0.04), 'c', 2.14, 0.42, 0, 0, 0, 0, t)
    .add(rb(0.12, 0.16, 1.7, 0.04), 'c', -2.14, 0.42, 0, 0, 0, 0, t);
  return k.geo(k.m.get('c'));
})();
