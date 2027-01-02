/* ---------- boîtes : décor, collisions, destruction ---------- */
const BM = {
  wall: mat({}, 'wall'),
  stone: mat({}, 'stone'),
  metal: mat({roughness: 0.55, metalness: 0.35}, 'rib'),
  steel: mat({roughness: 0.6, metalness: 0.5}, 'stone'),
  wood: mat({}, 'wood'),
  bag: mat({}, 'bag'),
  mur: mat({}, 'mur'),
  pierre: mat({}, 'pierre'),
  tuile: mat({roughness: 0.85}, 'tuile'),
  paille: mat({}, 'paille'),
  // en ville
  enduit: mat({}, 'enduit'),
  brique: mat({}, 'brique'),
  zinc: mat({roughness: 0.55, metalness: 0.3}, 'zinc'),
  verre: mat({roughness: 0.16, metalness: 0.25, envMapIntensity: 1.3}, 'verre'),
  // à la montagne
  neige: mat({}, 'neige')
};
const SND = {
  wall: 'stone',
  stone: 'stone',
  metal: 'metal',
  steel: 'metal',
  wood: 'wood',
  bag: 'dirt',
  mur: 'stone',
  pierre: 'stone',
  tuile: 'stone',
  paille: 'dirt',
  enduit: 'stone',
  brique: 'stone',
  zinc: 'metal',
  verre: 'metal',
  neige: 'dirt'
};
const CS = 4,
  CN = 64;
let bx = [],
  cells = Array.from({length: CN * CN}, () => []),
  cid = (x, z) => clamp(floor((x + 128) / CS), 0, CN - 1) + clamp(floor((z + 128) / CS), 0, CN - 1) * CN;
let blds = [];
function box(m, x, y, z, w, h, d, col, o = {}) {
  const yaw = o.yaw || 0,
    b = {
      m,
      x,
      y,
      z,
      hx: w / 2,
      hy: h / 2,
      hz: d / 2,
      yaw,
      c: cos(yaw),
      s: sin(yaw),
      col: C(col).multiplyScalar(0.9 + R() * 0.2),
      on: true,
      st: 0,
      ...o
    };
  bx.push(b);
  return b;
}
function finish() {
  for (const k in BM) {
    const l = bx.filter(b => b.m === k && !b.ghost);
    if (!l.length) continue;
    const g = k === 'bag' ? bagGeo() : new T.BoxGeometry(1, 1, 1),
      poser = (im, b, i) => {
        b.im = im;
        b.i = i;
        place(b);
        im.setColorAt(i, b.col);
      };
    for (const im of paquets(
      l,
      120,
      g,
      BM[k],
      poser,
      b => ombreux(b.hx * 2, b.hy * 2, b.hz * 2),
      b => [b.x, b.z]
    ))
      WG.add(im);
  }
  for (const b of bx) {
    // une porte est inscrite partout où son battant peut aller
    const tour = b.porte ? b.hx * 2 : 0,
      ex = abs(b.c) * b.hx + abs(b.s) * b.hz + 1.2 + tour,
      ez = abs(b.s) * b.hx + abs(b.c) * b.hz + 1.2 + tour;
    const s = new Set();
    for (let x = b.x - ex; x < b.x + ex + CS; x += CS)
      for (let z = b.z - ez; z < b.z + ez + CS; z += CS) s.add(cid(min(x, b.x + ex), min(z, b.z + ez)));
    for (const c of s) cells[c].push(b);
  }
}
const _o = new T.Object3D();
// deux faces posées exactement au même endroit scintillent (l'angle de deux murs, une plinthe au nu du mur). Chaque boîte
// est donc dessinée plus épaisse d'un rien, jamais comme sa voisine ; un ornement passe toujours devant le mur qui le porte
const rien = (i, long) => (long ? 0.0024 : 0.0002) + ((i * 0.618) % 1) * 0.0014;
// élément de décor sans collision ; on=0 le fait disparaître avec son mur
function poseDeco(a, on) {
  _o.position.set(a[0], a[1], a[2]);
  _o.rotation.set(a[8], a[7], a[9], 'YXZ');
  const e = 0.0044 + rien(a.i, a[3] > a[5]);
  on ? _o.scale.set(a[3] + e, a[4] + e, a[5] + e) : _o.scale.setScalar(0);
  _o.updateMatrix();
  a.im.setMatrixAt(a.i, _o.matrix);
  a.im.instanceMatrix.needsUpdate = true;
  _o.rotation.set(0, 0, 0, 'XYZ');
}
// cache ou remontre une partie d'un maillage : ses sommets sont tous ramenés au même point
function montrer(l, on) {
  const p = l.g.attributes.position,
    a = l.a * 3;
  if (on) {
    if (!l.v) return;
    p.array.set(l.v, a);
    l.v = null;
  } else {
    if (l.v) return;
    l.v = p.array.slice(a, a + l.n * 3);
    p.array.fill(0, a, a + l.n * 3);
  }
  p.needsUpdate = true;
}
function place(b) {
  if (b.dq) for (const a of b.dq) if (a.im) poseDeco(a, b.on);
  if (b.mg) for (const l of b.mg) montrer(l, b.on);
  if (!b.im) return;
  _o.position.set(b.x, b.y, b.z);
  _o.rotation.set(0, b.yaw, 0);
  const e = rien(b.i, b.hx > b.hz);
  b.on ? _o.scale.set(b.hx * 2 + e, b.hy * 2 + e, b.hz * 2 + e) : _o.scale.setScalar(0);
  _o.updateMatrix();
  b.im.setMatrixAt(b.i, _o.matrix);
  b.im.instanceMatrix.needsUpdate = true;
}
function bagGeo() {
  const g = new T.SphereGeometry(0.5, 12, 8),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++)
    for (const a of ['X', 'Y', 'Z']) {
      const v = p['get' + a](i) * 2;
      p['set' + a](i, Math.sign(v) * abs(v) ** 0.45 * 0.53);
    }
  g.computeVertexNormals();
  return g;
}
function building(x, z, nx, nz, col, o = {}) {
  // panneaux de 2 m : allège, baie, linteau
  const b = {w: [], all: [], n: 0, x, z, col, nx, nz, stairs: o.stairs, F: o.floors || 1};
  blds.push(b);
  const y = H(x, z) - 0.05,
    F = o.floors || 1;
  for (let f = 0; f < F; f++)
    for (let s = 0; s < 4; s++) {
      const n = s % 2 ? nz : nx,
        L = s % 2 ? nx : nz;
      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * 2,
          px = s === 0 || s === 2 ? x + u : x + (s === 1 ? 1 : -1) * (L - 0.15),
          pz = s === 0 || s === 2 ? z + (s === 0 ? 1 : -1) * (L - 0.15) : z + u;
        const door = f === 0 && ((s === (o.d ?? 0) && i === floor(n / 2)) || (s === ((o.d ?? 0) + 2) % 4 && i === 0)),
          win = !door && (i + f + s) % 2 === 0 && n > 1;
        [
          [0, 1.05],
          [1.05, 1.15],
          [2.2, 0.8]
        ].forEach(([y0, h], r) => {
          if ((door && r < 2) || (win && r === 1)) return;
          if (o.ruin && f === F - 1 && r + R() * 2.6 > 2.5 + (i % 3) * 0.4) return;
          const e = box('wall', px, y + f * 3 + y0 + h / 2, pz, s % 2 ? 0.3 : 2, h, s % 2 ? 2 : 0.3, col, {
            bld: b,
            wall: 1,
            key: f + '_' + s + '_' + i,
            row: r,
            br: 1
          });
          b.w.push(e);
          b.all.push(e);
        });
        if (win && R() < 0.75) {
          b.all.push(
            box(
              'wood',
              px + (s === 1 ? 0.12 : s === 3 ? -0.12 : 0),
              y + f * 3 + 1.03,
              pz + (s === 0 ? 0.12 : s === 2 ? -0.12 : 0),
              s % 2 ? 0.2 : 2.1,
              0.09,
              s % 2 ? 2.1 : 0.2,
              '#8c8378',
              {bld: b, br: 1}
            )
          );
        }
      }
    }
  for (let f = 1; f <= F; f++)
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        if (o.ruin && f === F && R() < 0.55) continue;
        b.all.push(
          box('stone', x + (i - (nx - 1) / 2) * 2, y + f * 3 + 0.1, z + (j - (nz - 1) / 2) * 2, 2, 0.22, 2, '#9c958a', {
            bld: b,
            br: 1,
            roof: 1
          })
        );
      }
  if (!o.ruin) {
    for (let s = 0; s < 4; s++) {
      const n = s % 2 ? nz : nx,
        L = s % 2 ? nx : nz;
      b.all.push(
        box(
          'wall',
          s % 2 ? x + (s === 1 ? 1 : -1) * (L - 0.12) : x,
          y + F * 3 + 0.5,
          s % 2 ? z : z + (s === 0 ? 1 : -1) * (L - 0.12),
          s % 2 ? 0.24 : n * 2,
          0.6,
          s % 2 ? n * 2 : 0.24,
          col,
          {bld: b, br: 1, ghostS: 1}
        )
      );
    }
  }
  if (o.stairs) {
    const st = o.stairs,
      N = F * 10;
    for (let k = 0; k < N; k++)
      box(
        'stone',
        x + (st === 1 ? 1 : -1) * (nx + 0.75),
        y + (k + 1) * 0.15 * 1.03,
        z + nz - 0.4 - (k * (nz * 2 - 1)) / N,
        1.4,
        (k + 1) * 0.31 * 1.0,
        (nz * 2 - 1) / N + 0.02,
        '#a19a8c'
      );
    // ouverture du parapet en haut de l'escalier
    const p = b.all.find(e => e.ghostS && abs(e.x - (x + st * (nx - 0.12))) < 0.05);
    if (p) {
      p.hz -= 1;
      p.z += 1;
    }
  }
  b.n = b.w.length;
}
function bags(x, z, yaw, n, h = 3) {
  for (let r = 0; r < h; r++)
    for (let i = 0; i < n - (r % 2); i++) {
      const u = (i - (n - 1 - (r % 2)) / 2) * 0.72,
        px = x + cos(yaw) * u,
        pz = z - sin(yaw) * u;
      // de travers, mais toujours pareil : la carte doit être identique chez tous les joueurs
      const v = sin(px * 12.9898 + pz * 78.233 + r * 37.7) * 43758.5453;
      box('bag', px, H(px, pz) + 0.15 + r * 0.27, pz, 0.78, 0.32, 0.46, '#b7a47c', {yaw: yaw + (v - floor(v) - 0.5) * 0.1});
    }
}
function cont(x, z, yaw, col, lv = 0) {
  const y = H(x, z) + lv * 2.5;
  box('metal', x, y + 1.25, z, 6, 2.5, 2.4, col, {yaw});
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      box(
        'steel',
        x + cos(yaw) * 2.95 * s + sin(yaw) * 1.17 * t,
        y + 1.25,
        z - sin(yaw) * 2.95 * s + cos(yaw) * 1.17 * t,
        0.16,
        2.54,
        0.16,
        '#4a5157',
        {yaw}
      );
}
function crate(x, z, s = 1.1, yaw = 0, lv = 0) {
  box('wood', x, H(x, z) + s / 2 + lv, z, s, s, s, '#a98a5c', {yaw, br: 1});
}
let barrels = [];
function barrel(x, z, red) {
  const b = box('steel', x, H(x, z) + 0.45, z, 0.58, 0.9, 0.58, red ? '#c03a26' : '#4c6b73', {ghost: 1, red, br: 1});
  barrels.push(b);
}
function wall(x, z, n, ax, col, h = 2) {
  for (let i = 0; i < n; i++) {
    const px = x + (ax ? 0 : (i - (n - 1) / 2) * 2),
      pz = z + (ax ? (i - (n - 1) / 2) * 2 : 0),
      y = H(px, pz);
    for (let r = 0; r < h; r++)
      if (R() < 0.93 - r * 0.13) box('wall', px, y + 0.5 + r, pz, ax ? 0.28 : 2, 1.02, ax ? 2 : 0.28, col, {br: 1});
  }
}
function wreck(x, z, yaw) {
  const y = H(x, z),
    c = cos(yaw),
    s = sin(yaw),
    p = (u, v) => [x + c * u + s * v, z - s * u + c * v],
    b = (u, h, v, w, hh, d, k, yy = 0) => {
      const q = p(u, v);
      box('steel', q[0], y + h, q[1], w, hh, d, k, {yaw: yaw + yy});
    };
  b(0, 0.95, 0, 6.2, 0.7, 2.3, '#59584b');
  b(-0.4, 1.42, 0, 4.6, 0.35, 2.9, '#5e5d4f');
  b(0, 0.5, 1.35, 6.5, 0.95, 0.6, '#34322d');
  b(0, 0.5, -1.35, 6.5, 0.95, 0.6, '#34322d');
  b(-0.3, 1.9, 0.1, 2.7, 0.75, 2, '#54533f', 0.35);
  b(-0.9, 2.32, 0.2, 0.8, 0.14, 0.8, '#3a3931', 0.35);
  const q = p(2.6, -0.85);
  box('steel', q[0], y + 1.9, q[1], 3.8, 0.2, 0.2, '#3d3c35', {yaw: yaw + 0.35});
  smokes.push(V(x, y + 1.9, z));
}
let smokes = [];
/* A : village */
{
  const s = SITES[0];
  building(s.x - 9, s.z - 8, 4, 3, '#d8c7a6', {stairs: 1});
  building(s.x + 9, s.z - 10, 3, 3, '#c99a7a', {d: 1});
  building(s.x - 11, s.z + 8, 3, 4, '#e0d5bd', {d: 1, floors: 2, ruin: 1});
  building(s.x + 9, s.z + 10, 4, 3, '#cdb594', {d: 2});
  wall(s.x, s.z + 15, 4, 0, '#cbbd9f');
  wall(s.x - 1, s.z - 14, 3, 0, '#cbbd9f');
  bags(s.x + 4, s.z + 3, 0.3, 5);
  bags(s.x - 4, s.z - 2, 1.7, 4);
  crate(s.x + 2, s.z - 5);
  crate(s.x + 3.2, s.z - 5.2, 0.9, 0.3);
  barrel(s.x - 3, s.z + 5, 1);
  barrel(s.x + 5, s.z - 6, 1);
  barrel(s.x + 5.7, s.z - 5.6, 0);
}
/* B : dépôt de conteneurs */
{
  const s = SITES[1];
  cont(s.x - 10, s.z - 7, 0, '#2f7f8a');
  cont(s.x - 10, s.z - 7, 0.0, '#c4b48c', 1);
  cont(s.x - 3, s.z - 13, 0.05, '#b4553a');
  cont(s.x + 10, s.z - 6, PI / 2, '#cfa23f');
  cont(s.x + 13, s.z + 4, PI / 2, '#2f7f8a');
  cont(s.x - 9, s.z + 9, 0.35, '#7d8d92');
  cont(s.x + 4, s.z + 13, -0.08, '#b4553a');
  building(s.x + 17, s.z + 15, 3, 3, '#b9b4a6', {floors: 1, stairs: -1, d: 2});
  wreck(s.x - 1, s.z + 5.5, 0.5);
  crate(s.x - 6, s.z - 3, 1.3);
  crate(s.x - 6, s.z - 3, 0.9, 0.4, 1.3);
  crate(s.x + 6, s.z + 7, 1.2, 0.2);
  crate(s.x - 12.5, s.z - 3.6, 1.2);
  bags(s.x + 6, s.z - 1, 1.4, 5);
  bags(s.x - 4, s.z - 7, 0, 5);
  barrel(s.x + 7, s.z - 9, 1);
  barrel(s.x + 7.7, s.z - 9.4, 1);
  barrel(s.x - 6, s.z + 6, 1);
  for (const [a, b] of [
    [-3, 0],
    [3, -9],
    [0, 10]
  ])
    box('stone', s.x + a, 0.45, s.z + b, 2.4, 0.95, 0.5, '#a9a597', {yaw: a * 0.3});
}
/* C : avant-poste */
{
  const s = SITES[2];
  building(s.x - 8, s.z - 8, 5, 3, '#a9a88f', {d: 0});
  building(s.x + 10, s.z + 8, 3, 3, '#b9b295', {ruin: 1, d: 3});
  for (let i = 0; i < 8; i++) {
    if (i % 4 === 1) continue;
    const a = (i / 8) * 2 * PI;
    bags(s.x + cos(a) * 8.5, s.z + sin(a) * 8.5 + 1, -a + PI / 2, 5);
  }
  cont(s.x + 10, s.z - 7, 0.5, '#6f7a4c');
  cont(s.x - 12, s.z + 9, 1.2, '#6f7a4c');
  crate(s.x + 2, s.z - 7, 1.2);
  crate(s.x + 3.4, s.z - 7, 1);
  barrel(s.x - 2, s.z + 7, 1);
  barrel(s.x + 6, s.z - 9, 1);
  const y = 0;
  for (let k = 0; k < 9; k++) {
    const w = 1.3 - k * 0.12;
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        box(
          'steel',
          s.x - 18 + (a * w) / 2,
          y + 1 + k * 2,
          s.z - 2 + (b * w) / 2,
          0.1,
          2.04,
          0.1,
          k % 2 ? '#d9d4c8' : '#bb3d2a',
          k > 1 ? {} : {}
        );
    box('steel', s.x - 18, y + 2 + k * 2, s.z - 2, w, 0.07, w, '#888');
  }
}
/* fermes isolées */
FARMS.forEach((f, i) => {
  building(f.x, f.z, 3 + (i % 2), 3, ['#d8c7a6', '#b9b4a6', '#c99a7a'][i % 3], {d: i % 4, stairs: i === 2 ? 1 : 0, ruin: i === 3});
  crate(f.x + 6.5, f.z + 4, 1.1, 0.3);
  crate(f.x - 6, f.z - 5, 1);
  bags(f.x + (i % 2 ? 7 : -7), f.z - 6, 0.4 * i, 4);
});
/* camps, routes, stand de tir */
for (const b of CAMPS) {
  const d = Math.sign(b.z);
  bags(b.x - 7, b.z - d * 8, 0, 6);
  bags(b.x + 7, b.z - d * 8, 0, 6);
  cont(b.x - 13, b.z, PI / 2, d > 0 ? '#3d6f93' : '#8d4136');
  cont(b.x + 13, b.z, PI / 2, d > 0 ? '#3d6f93' : '#8d4136');
}
wreck(-26, -30, 1.9);
wreck(-24, 52, -0.6);
bags(-20, 20, 1.2, 5);
bags(24, -22, 0.6, 5);
bags(-30, -4, 2, 5);
bags(16, 34, 0.2, 5);
bags(20, -66, 0, 5);
bags(-36, -54, 0.4, 5);
wall(-2, 42, 4, 0, '#cbbd9f');
wall(-34, 42, 3, 1, '#cbbd9f');
wall(24, 18, 3, 1, '#cbbd9f');
{
  const z0 = 82;
  for (let i = -1; i <= 1; i++)
    (box('wood', LX + i * 3.1, 1, z0 - 1.6, 2.6, 0.09, 0.7, '#a98a5c'),
      box('wood', LX + i * 3.1 - 1.1, 0.5, z0 - 1.6, 0.1, 1, 0.6, '#7d6644'),
      box('wood', LX + i * 3.1 + 1.1, 0.5, z0 - 1.6, 0.1, 1, 0.6, '#7d6644'));
  wall(LX - 6, 42, 2, 0, '#cbbd9f', 3);
  barrel(LX + 6, 48, 1);
  barrel(LX + 6.8, 48.4, 1);
  barrel(LX - 6, 8, 1);
  cont(LX + 7, 20, PI / 2, '#2f7f8a');
  box('stone', LX, 2, -88, 18, 4, 1.2, '#a19a8c');
  for (const s of [-1, 1])
    for (let z = -80; z < 80; z += 8) box('wood', LX + s * 8.6, H(LX + s * 8.6, z) + 0.5, z, 0.14, 1.1, 0.14, '#7d6644');
}
/* arbres et rochers */
const trees = [];
for (let i = 0; i < 700 && trees.length < 120; i++) {
  const x = (R() - 0.5) * 250,
    z = (R() - 0.5) * 250;
  if (
    roadD(x, z) < 5 ||
    abs(x - LX) < 12 ||
    [...SITES, ...CAMPS].some(s => hypot(x - s.x, z - s.z) < 25) ||
    FARMS.some(s => hypot(x - s.x, z - s.z) < 13) ||
    trees.some(t => hypot(t[0] - x, t[1] - z) < 4)
  )
    continue;
  trees.push([x, z, 0.8 + R() * 0.6]);
  if (max(abs(x), abs(z)) < 114) box('wood', x, H(x, z) + 2, z, 0.42, 4.6, 0.42, '#6d5a44', {ghost: 1});
}
{
  const tg = new T.CylinderGeometry(0.11, 0.24, 5, 7),
    tm = new T.InstancedMesh(tg, mat({color: C('#6d5a44')}, 'wood'), trees.length);
  const lg = new T.IcosahedronGeometry(1, 2),
    p = lg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      k = 0.72 + vn(x * 3 + 20, y * 3 + z * 3.1 + 20) * 0.55;
    p.setXYZ(i, x * k, y * k, z * k);
  }
  lg.computeVertexNormals();
  const K = 7,
    lm = new T.InstancedMesh(lg, mat({}, 'dirt'), trees.length * K);
  trees.forEach(([x, z, s], i) => {
    const y = H(x, z);
    _o.position.set(x, y + 2.3 * s, z);
    _o.rotation.set(sr() * 0.05, R() * 6, sr() * 0.05);
    _o.scale.setScalar(s);
    _o.updateMatrix();
    tm.setMatrixAt(i, _o.matrix);
    const pop = i % 3 === 0,
      cl = C(['#6cc04a', '#a8cc48', '#4aa850'][i % 3]);
    for (let k = 0; k < K; k++) {
      const a = k * 2.4,
        r = pop ? 0.25 : 1.05 * (k ? 1 : 0);
      _o.position.set(x + cos(a) * r * s, y + (pop ? 2.4 + k * 0.95 : 4 + (k % 3) * 0.75) * s, z + sin(a) * r * s);
      _o.rotation.set(R() * 6, R() * 6, 0);
      _o.scale.setScalar(s * (pop ? 1.05 - abs(k - 2) * 0.13 : 1.15 + R() * 0.4));
      _o.updateMatrix();
      lm.setMatrixAt(i * K + k, _o.matrix);
      lm.setColorAt(i * K + k, cl.clone().multiplyScalar(0.75 + R() * 0.5));
    }
  });
  for (const m of [tm, lm]) {
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    WG.add(m);
  }
  const rk = [];
  for (let i = 0; i < 70; i++) {
    const x = (R() - 0.5) * 215,
      z = (R() - 0.5) * 215,
      s = 0.4 + R() * 1.2;
    if (
      roadD(x, z) < 4 ||
      abs(x - LX) < 11 ||
      SITES.some(q => hypot(x - q.x, z - q.z) < 22) ||
      FARMS.some(q => hypot(x - q.x, z - q.z) < 12)
    )
      continue;
    rk.push([x, z, s]);
    if (s > 0.7) box('stone', x, H(x, z) + s * 0.3, z, s * 1.5, s * 1.1, s * 1.5, '#999', {ghost: 1});
  }
  const rm = new T.InstancedMesh(lg, mat({color: C('#968f82')}, 'stone'), rk.length);
  rk.forEach(([x, z, s], i) => {
    _o.position.set(x, H(x, z) + s * 0.2, z);
    _o.rotation.set(R(), R() * 6, R());
    _o.scale.set(s, s * 0.75, s * 1.1);
    _o.updateMatrix();
    rm.setMatrixAt(i, _o.matrix);
  });
  rm.castShadow = rm.receiveShadow = true;
  rm.frustumCulled = false;
  WG.add(rm);
}
/* barils */
function finishBarrels() {
  const g = new T.CylinderGeometry(0.29, 0.29, 0.9, 16),
    im = new T.InstancedMesh(g, BM.steel, barrels.length);
  im.castShadow = im.receiveShadow = true;
  im.frustumCulled = false;
  WG.add(im);
  barrels.forEach((b, i) => {
    b.im = im;
    b.i = i;
    b.hx = b.hz = 0.5;
    b.hy = 0.5;
    place(b);
    b.hx = b.hz = 0.29;
    b.hy = 0.45;
    im.setColorAt(i, b.col);
    b.round = 1;
  });
}
finish();
finishBarrels();
/* herbe */
const gU = {value: 0};
{
  const v = [],
    n = [],
    c = [];
  for (let b = 0; b < 6; b++) {
    const a = b * 1.05 + 0.3,
      x = cos(a) * 0.13,
      z = sin(a) * 0.13,
      w = 0.03,
      h = 0.34 + (0.2 * (b % 3)) / 2,
      lx = cos(a * 2.3) * 0.14,
      lz = sin(a * 2.3) * 0.14,
      px = -sin(a) * w,
      pz = cos(a) * w;
    v.push(x - px, 0, z - pz, x + px, 0, z + pz, x + lx, h, z + lz);
    for (let i = 0; i < 3; i++) n.push(0, 1, 0);
    c.push(0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 1.15, 1.15, 1.15);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const m = new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide});
  m.onBeforeCompile = s => {
    s.uniforms.tt = gU;
    s.vertexShader =
      'uniform float tt;\n' +
      s.vertexShader
        .replace(
          '#include <begin_vertex>',
          'vec3 transformed=position;float w_=sin(tt*1.8+instanceMatrix[3].x*.35+instanceMatrix[3].z*.22)*.1+sin(tt*4.3+instanceMatrix[3].z)*.03;transformed.x+=w_*position.y*1.8;'
        )
        .replace('#include <dithering_fragment>', '');
    s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor.a=0.;');
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;'
    );
  };
  const N = 16000,
    im = new T.InstancedMesh(g, m, N),
    a = C('#8b9550'),
    b = C('#c0ad68');
  let i = 0;
  for (let t = 0; t < 60000 && i < N; t++) {
    const x = (R() - 0.5) * 222,
      z = (R() - 0.5) * 222;
    if (
      vn(x * 0.09, z * 0.09) < 0.32 ||
      roadD(x, z) < 3.4 ||
      abs(x - LX) < 9 ||
      FARMS.some(s => hypot(x - s.x, z - s.z) < 6) ||
      (SITES.some(s => hypot(x - s.x, z - s.z) < 19) && R() < 0.85)
    )
      continue;
    _o.position.set(x, H(x, z) - 0.03, z);
    _o.rotation.set(0, R() * 6, 0);
    const s = 0.7 + R() * 0.9;
    _o.scale.set(s, s * (0.7 + R() * 0.7), s);
    _o.updateMatrix();
    im.setMatrixAt(i, _o.matrix);
    im.setColorAt(i, a.clone().lerp(b, smooth(0.3, 0.7, vn(x * 0.05 + 3, z * 0.05)) * 0.8 + R() * 0.2));
    i++;
  }
  im.count = i;
  im.frustumCulled = false;
  im.receiveShadow = true;
  WG.add(im);
}
