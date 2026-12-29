/* ---------- mode « Dernier debout » : butin, zone, largage ---------- */
const items = [],
  lootG = new T.Group();
scene.add(lootG);
// par arme : balles dans une boîte, intérêt pour un bot, chances d'être trouvée
const AMMO = [45, 8, 24, 10, 48, 45, 100, 14, 40, 12, 8, 50, 60, 12, 5, 14, 14],
  RANK = [4, 3, 1, 3, 3, 4, 5, 4, 3, 2, 2, 4, 3, 3, 5, 4, 2, 0],
  LOOTW = [12, 5, 9, 8, 10, 10, 5, 7, 7, 6, 5, 9, 9, 8, 3, 7, 7],
  LOOTT = LOOTW.reduce((a, b) => a + b, 0);
const zone = {x: 0, z: 0, r: 150, nx: 0, nz: 0, nr: 80, fx: 0, fz: 0, fr: 150, ph: 0, t: 0, mv: false, on: false};
// attente, durée de fermeture, rayon final, dégâts par seconde
const PH = [
  [45, 35, 78, 1],
  [35, 30, 46, 2],
  [30, 25, 25, 4],
  [25, 25, 11, 7],
  [20, 30, 0.5, 12]
];
let lootT = 0,
  drop = null,
  dropped = false,
  winT = 0,
  bfsN = 0;
/* modèles au sol : les armes de vue sans les bras, en version clonée */
const gM = W.map(w => (w.mod ? fondre(w.mod, bm) : null));
const glowT = tex(64, g => {
  g.clearRect(0, 0, 64, 64);
  const q = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  q.addColorStop(0, 'rgba(255,255,255,.95)');
  q.addColorStop(0.55, 'rgba(255,255,255,.35)');
  q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, 64, 64);
});
const glowG = new T.PlaneGeometry(1.7, 1.7);
glowG.rotateX(-PI / 2);
const beamG = new T.CylinderGeometry(0.035, 0.035, 1.5, 6, 1, true);
beamG.translate(0, 0.75, 0);
const rarM = RAR.map(r => [
  new T.MeshBasicMaterial({map: glowT, color: r.c, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.8}),
  new T.MeshBasicMaterial({
    color: r.c,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    opacity: 0.38,
    blending: T.AdditiveBlending
  })
]);
const LM = {
  a: new Mk()
    .add(rb(0.3, 0.18, 0.19, 0.02), S('#4f5b3a', 0.8, 0.1), 0, 0.09, 0)
    .add(rb(0.31, 0.03, 0.2, 0.01), S('#30371f', 0.8, 0.1), 0, 0.14, 0)
    .add(rb(0.12, 0.06, 0.2, 0.005), br, 0, 0.07, 0.002)
    .out(),
  m: new Mk()
    .add(rb(0.32, 0.2, 0.22, 0.03), S('#e9ece6', 0.7, 0), 0, 0.1, 0)
    .add(rb(0.13, 0.045, 0.225, 0.004), S('#1f9a5b', 0.7, 0), 0, 0.1, 0)
    .add(rb(0.045, 0.13, 0.225, 0.004), S('#1f9a5b', 0.7, 0), 0, 0.1, 0)
    .add(rb(0.1, 0.025, 0.03, 0.008), dk, 0, 0.215, 0)
    .out(),
  p: new Mk()
    .add(rb(0.36, 0.42, 0.09, 0.04), S('#2f5f86', 0.75, 0.1), 0, 0.22, 0, -0.25)
    .add(rb(0.22, 0.12, 0.03, 0.01), S('#1c3a52', 0.8, 0.1), 0, 0.17, 0.075, -0.25)
    .out(),
  g: new Mk()
    .add(new T.SphereGeometry(0.09, 14, 10), S('#4a5236', 0.6, 0.3), 0, 0.1, 0)
    .add(cy(0.022, 0.06), gm, 0, 0.2, 0, PI / 2)
    .add(rb(0.02, 0.1, 0.03, 0.004), gm, 0.04, 0.17, 0, 0, 0, 0.35)
    .out(),
  // fumigène : longue boîte grise à bande claire
  f: new Mk()
    .add(cy(0.055, 0.17), S('#6f7a82', 0.6, 0.2), 0, 0.09, 0, PI / 2)
    .add(cy(0.0565, 0.045), S('#ece6d6', 0.7, 0), 0, 0.105, 0, PI / 2)
    .add(cy(0.0565, 0.014), S('#d9a94f', 0.7, 0), 0, 0.06, 0, PI / 2)
    .add(cy(0.032, 0.03), gm, 0, 0.19, 0, PI / 2)
    .add(rb(0.016, 0.13, 0.03, 0.004), gm, 0.062, 0.15, 0, 0, 0, 0.12)
    .out(),
  // flash : tube sombre percé, deux bagues claires
  l: new Mk()
    .add(cy(0.04, 0.17), S('#30353d', 0.6, 0.2), 0, 0.1, 0, PI / 2)
    .add(cy(0.052, 0.026, 0.052, 6), S('#b9c2c9', 0.5, 0.2), 0, 0.022, 0, PI / 2)
    .add(cy(0.052, 0.026, 0.052, 6), S('#b9c2c9', 0.5, 0.2), 0, 0.178, 0, PI / 2)
    .add(cy(0.0415, 0.03), S('#7fb0d0', 0.6, 0), 0, 0.1, 0, PI / 2)
    .add(cy(0.022, 0.03), gm, 0, 0.205, 0, PI / 2)
    .add(rb(0.016, 0.12, 0.028, 0.004), gm, 0.058, 0.16, 0, 0, 0, 0.1)
    .out(),
  // jetons : une pile penchée et deux pièces à côté
  j: (() => {
    const k = new Mk(),
      or = S('#e0a73e', 0.4, 0.3),
      bord = S('#a87428', 0.5, 0.3);
    for (let i = 0; i < 5; i++)
      k.add(cy(0.052, 0.016, 0.052, 12), i % 2 ? bord : or, 0.004 * sin(i * 2), 0.01 + i * 0.017, 0.004 * cos(i * 3), PI / 2);
    return k
      .add(cy(0.052, 0.016, 0.052, 12), or, 0.1, 0.01, 0.04, PI / 2)
      .add(cy(0.052, 0.016, 0.052, 12), bord, 0.02, 0.045, -0.085, 0.45)
      .out();
  })(),
  // médaille : disque d'or debout, ruban plié au-dessus
  y: new Mk()
    .add(cy(0.09, 0.022, 0.09, 14), S('#a87428', 0.5, 0.3), 0, 0.12, 0)
    .add(cy(0.074, 0.032, 0.074, 14), S('#e8b44e', 0.4, 0.3), 0, 0.12, 0)
    .add(rb(0.03, 0.09, 0.04, 0.004), S('#8a5c22', 0.5, 0.2), 0, 0.12, 0)
    .add(rb(0.09, 0.03, 0.04, 0.004), S('#8a5c22', 0.5, 0.2), 0, 0.125, 0)
    .add(rb(0.09, 0.11, 0.014, 0.003), S('#a34a38', 0.8, 0), 0, 0.26, 0)
    .add(rb(0.024, 0.112, 0.017, 0.002), S('#f4ead2', 0.8, 0), 0, 0.26, 0)
    .out()
};
// objets du sac d'après leur sorte au sol
const PARK = {m: 'soin', g: 'gren', f: 'fumi', l: 'flash', e: 'fusee'},
  sorteG = () => ['g', 'g', 'f', 'f', 'l', 'l', 'e'][floor(rnd(7))];
{
  // couché sur le flanc, un peu plus grand que nature, pour qu'on le reconnaisse
  const o = pistoletEclairant();
  o.rotation.set(0, 0, PI / 2);
  o.position.set(-0.03, 0.04, 0.05);
  o.scale.setScalar(1.7);
  LM.e = new T.Group().add(o);
}
for (const k in LM) LM[k] = fondre(LM[k], bm);
// halo au sol et trait de lumière des objets rares : six objets à dessiner en tout, quel que soit le butin
const halos = rarM.map(([a, b]) =>
  [new T.InstancedMesh(glowG, a, 200), new T.InstancedMesh(beamG, b, 200)].map(m => {
    m.count = 0;
    m.frustumCulled = false;
    lootG.add(m);
    return m;
  })
);
function halo(it) {
  const [a, b] = halos[it.rar],
    petit = it.k !== 'w',
    {x, y, z} = it.g.position;
  if (a.count >= 200) return;
  _o.rotation.set(0, 0, 0);
  _o.position.set(x, y + 0.05, z);
  _o.scale.setScalar(petit ? 0.62 : 1);
  _o.updateMatrix();
  a.setMatrixAt(a.count++, _o.matrix);
  // le trait de lumière est réservé à ce qui est rare : partout, on aurait dit des piquets blancs
  if (!it.rar) return;
  _o.position.y = y;
  _o.scale.set(1, petit ? 0.6 : 1, 1);
  _o.updateMatrix();
  b.setMatrixAt(b.count++, _o.matrix);
}
// au sol, chaque accessoire est un seul maillage
const gX = {},
  enBloc = id => (gX[id] || (gX[id] = fondre(piece(id), bm))).clone();
function put(it) {
  // avant d'entrer au village, on pose dans sa réserve
  if (prep) return garderAuCoffre(it);
  // entre amis, ce qu'on pose passe par le serveur, qui lui donne un numéro et le montre à tous (79-butin-commun.js)
  if (jeu.multi && it.n === undefined) {
    if (semis < 0) return direPose(it);
    it.n = semis++;
  }
  const g = (it.g = new T.Group());
  const m = it.k === 'x' ? enBloc(it.id) : (it.k === 'w' ? gM[it.i] : LM[it.k]).clone();
  if (it.k === 'w') {
    m.scale.setScalar(1.25);
    m.position.set(0, 0.5, 0.28);
    m.rotation.z = 0.25;
    garnir(m, it.i, it.att || (it.att = {}), 0, enBloc);
  } else if (it.k === 'x') {
    m.scale.setScalar(2.1);
    m.position.set(0, 0.3, 0);
    m.rotation.z = 0.2;
  } else m.scale.setScalar(it.k === 'y' ? 1.6 : 1.15);
  it.sp = new T.Group();
  it.sp.add(m);
  it.sp.rotation.y = rnd(6);
  g.add(it.sp);
  // l'ombre d'une balle ou d'un viseur ne se voit pas
  if (it.k !== 'w')
    m.traverse(o => {
      o.castShadow = false;
    });
  g.position.set(it.x, it.y, it.z);
  lootG.add(g);
  items.push(it);
  return it;
}
// le dessus de ce qu'il y a là : le sol, un plancher, une marche, un banc
function solEn(x, z) {
  const y = H(x, z);
  return castWorld(V(x, y + 0.8, z), V(0, -1, 0), 0.8) ? max(y, y + 0.8 - hitR.t) : y;
}
const addW = (i, x, z, rar = 0, o = {}) => put({k: 'w', i, m: BASEW[i].mag, rar, x, z, y: o.y ?? solEn(x, z), ...o});
const addX = (id, x, z, o = {}) => put({k: 'x', id, rar: PIECES[id].r, x, z, y: o.y ?? solEn(x, z), ...o});
const addI = (k, x, z, o = {}) => put({k, x, z, y: o.y ?? solEn(x, z), ...o});
// balles dans cette boîte
const balles = it => it.q ?? AMMO[it.i];
function drip(it) {
  if (prep) return sortirDuCoffre(it);
  lootG.remove(it.g);
  const i = items.indexOf(it);
  if (i >= 0) items.splice(i, 1);
}
const nc = v => clamp(floor(v - N0), 1, NN - 2),
  cell = (x, z) => nc(z) * NN + nc(x),
  free = (x, z) => abs(x) < 108 && abs(z) < 108 && !blk[cell(x, z)] && acces[cell(x, z)] < 65535;
function near(x, z, r, out) {
  for (let i = 0; i < 30; i++) {
    const a = rnd(6.283),
      q = sqrt(random()) * r,
      u = x + cos(a) * q,
      v = z + sin(a) * q;
    if (free(u, v)) {
      out.set(u, 0, v);
      return true;
    }
  }
  return false;
}
const pickW = () => {
    let r = random() * LOOTT;
    for (let i = 0; i < LOOTW.length; i++) if ((r -= LOOTW[i]) < 0) return i;
    return 0;
  },
  pickR = () => {
    const r = random();
    return r < 0.66 ? 0 : r < 0.92 ? 1 : 2;
  };
function clearLoot() {
  for (const [a, b] of halos) a.count = b.count = 0;
  for (const it of [...items]) drip(it);
  if (drop) {
    scene.remove(drop.g);
    drop = null;
  }
  zone.on = false;
  wallM.visible = false;
}
function pair(x, z, rar, o) {
  const i = pickW(),
    ra = rar ?? pickR();
  addW(i, x, z, ra, {...o, att: habiller(i, ra === 2 ? 1 + floor(rnd(2.2)) : ra === 1 && random() < 0.55 ? 1 : 0)});
  const q = V();
  if (o && o.roof) {
    // les balles à côté de l'arme, sur le même plancher : ni dans un meuble, ni au-dessus de l'escalier
    let u = x + 0.25,
      v = z + 0.1;
    for (let k = 0; k < 8; k++) {
      const a = 0.36 + (k * PI) / 4,
        x1 = x + 0.8 * cos(a),
        z1 = z + 0.8 * sin(a);
      if (!castWorld(V(x1, o.y + 0.7, z1), V(0, -1, 0), 1) || abs(hitR.t - 0.7) > 0.12) continue;
      u = x1;
      v = z1;
      break;
    }
    addI('a', u, v, {i, ...o});
  } else if (near(x, z, 1.6, q)) addI('a', q.x, q.z, {i});
}
const haut = (b, f) => (f ? (b.y1 ?? 0.3) + f * 3 : (b.y0 ?? 0.14));
// une place libre à l'étage f de cette maison
function coin(b, f) {
  const y = haut(b, f);
  for (let t = 0; t < 16; t++) {
    const x = b.x + sr() * (b.nx - 1.2),
      z = b.z + sr() * (b.nz - 1.2);
    if (f && (b.trou ? x > b.trou[0] && x < b.trou[2] && z > b.trou[1] && z < b.trou[3] : x < b.x - b.nx + 2.4)) continue;
    // dans la grange, l'étage ne couvre pas toute la surface
    if (f && !castWorld(V(x, y + 0.6, z), V(0, -1, 0), 0.8)) continue;
    if (
      f
        ? !cells[cid(x, z)].some(
            e => e.on && abs(e.x - x) < e.hx + 0.35 && abs(e.z - z) < e.hz + 0.35 && e.y + e.hy > y + 0.2 && e.y - e.hy < y + 1.2
          )
        : free(x, z) &&
          !cells[cid(x, z)].some(
            e => e.on && abs(e.x - x) < e.hx + 0.2 && abs(e.z - z) < e.hz + 0.2 && e.y + e.hy > y + 0.12 && e.y - e.hy < 1
          )
    )
      return [x, z];
  }
  return null;
}
// à l'extraction : des jetons un peu partout, davantage dans les étages, et les médailles, chacune dans son lieu une fois sur trois
function tresors() {
  const q = V();
  for (const b of blds)
    for (let f = 0; f < b.F; f++)
      for (let k = 0; k < 2; k++)
        if (random() < (f ? 0.5 : 0.36)) {
          const s = coin(b, f);
          if (s) addI('j', s[0], s[1], {q: 4 + floor(rnd(f ? 15 : 9)), ...(f && {y: haut(b, f), roof: b})});
        }
  for (let k = 0; k < 10; k++) if (near(rnd(-95, 95), rnd(-95, 95), 12, q)) addI('j', q.x, q.z, {q: 3 + floor(rnd(6))});
  MEDAILLES.forEach((m, i) => {
    if (random() > 0.34) return;
    if (m.s) {
      const [x, y, z] = m.s[floor(rnd(m.s.length))];
      return addI('y', x, z, {i, rar: 2, y, roof: {}});
    }
    const b = maisonDe(m),
      f = floor(rnd(b.F)),
      s = coin(b, f);
    if (s) addI('y', s[0], s[1], {i, rar: 2, ...(f && {y: haut(b, f), roof: b})});
  });
}
const maisonDe = m =>
  typeof m.b === 'string'
    ? blds.find(b => b.nom === m.b)
    : blds.reduce((a, b) => (hypot(b.x - m.b[0], b.z - m.b[1]) < hypot(a.x - m.b[0], a.z - m.b[1]) ? b : a));
function scatter() {
  const q = V();
  // immeubles : du butin à chaque étage, les étages rapportent plus
  for (const b of blds) {
    const big = b.nx * b.nz > 36;
    for (let f = 0; f < b.F; f++) {
      const y = haut(b, f),
        o = f ? {y, roof: b} : {},
        spot = () => coin(b, f);
      for (let k = 0; k < (big ? 2 : 1); k++)
        if (random() < (f ? 0.4 : 0.68)) {
          const s = spot();
          if (s) pair(s[0], s[1], f ? (random() < 0.45 ? 1 : random() < 0.25 ? 2 : 0) : undefined, o);
        }
      for (const k of ['m', 'p', 'g', 'a'])
        if (random() < (k === 'm' ? 0.5 : k === 'g' ? 0.45 : 0.3)) {
          const s = spot();
          if (s) addI(k === 'g' ? sorteG() : k, s[0], s[1], {i: floor(rnd(FIST)), ...o});
        }
      for (let k = 0; k < (big ? 3 : 2); k++)
        if (random() < 0.62) {
          const s = spot();
          if (s) addX(tirer(), s[0], s[1], o);
        }
    }
  }
  for (const t of cur.tours || []) {
    pair(t.x + 0.4, t.z, random() < 0.5 ? 2 : 1, {y: t.top + 0.02, roof: {}});
    // la chambre de l'horloge et l'étage des meules
    for (const [x, y, z] of t.etages) {
      const o = {y: t.y + y + 0.02, roof: {}};
      if (random() < 0.7) addX(tirer(), t.x + x, t.z + z, o);
      if (random() < 0.5) addI(random() < 0.5 ? 'p' : sorteG(), t.x + x + 0.8, t.z + z - 0.3, o);
    }
  }
  if (cur === MC)
    for (const [x, z] of [
      [-23.2, 8],
      [-22, 11],
      [-29.5, 30]
    ])
      pair(x, z, random() < 0.4 ? 2 : 1, {y: -2.98, roof: {}});
  for (let k = 0; k < 14; k++)
    if (near(rnd(-95, 95), rnd(-95, 95), 12, q)) {
      pair(q.x, q.z);
      if (random() < 0.5) addI(random() < 0.6 ? 'm' : 'p', q.x + 0.8, q.z);
      if (random() < 0.5) addX(tirer(), q.x - 0.8, q.z + 0.3);
    }
  if (jeu.sortir) tresors();
}
/* zone */
const wallM = new T.Mesh(
  new T.CylinderGeometry(1, 1, 1, 96, 1, true),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {t: gU, gr: {value: grain}},
    vertexShader:
      'varying vec3 p;varying vec3 w;void main(){p=position;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader:
      'varying vec3 p,w;uniform float t;uniform sampler2D gr;void main(){float a=atan(p.z,p.x)*6.;float n=texture2D(gr,vec2(a*.35,w.y*.03-t*.05)).r;float h=clamp(p.y+.5,0.,1.);float d=smoothstep(0.,14.,distance(w,cameraPosition));gl_FragColor=vec4(mix(vec3(.45,.86,1.),vec3(1.),n*.4),(.12+.45*pow(1.-h,2.))*(.45+n)*mix(.35,1.,d));}'
  })
);
wallM.visible = false;
wallM.frustumCulled = false;
wallM.renderOrder = 8;
scene.add(wallM);
function nextZone() {
  const p = PH[min(zone.ph, PH.length - 1)];
  zone.fx = zone.x;
  zone.fz = zone.z;
  zone.fr = zone.r;
  zone.nr = p[2];
  const lim = max(0, min(zone.r - p[2], max(6, HALF - p[2] * 0.8)));
  for (let i = 0; i < 40; i++) {
    const a = rnd(6.283),
      q = sqrt(random()) * lim * 0.85;
    zone.nx = clamp(zone.x + cos(a) * q, -84, 84);
    zone.nz = clamp(zone.z + sin(a) * q, -84, 84);
    if (free(zone.nx, zone.nz)) break;
  }
  zone.t = p[0];
  zone.mv = false;
}
const outside = p => hypot(p.x - zone.x, p.z - zone.z) > zone.r;
/* navigation libre des bots, un seul calcul par image */
const bq = new Int32Array(NN * NN);
function route(b, x, z) {
  if (bfsN > 0) return false;
  bfsN++;
  const f = (b.ff || (b.ff = new Uint16Array(NN * NN))).fill(65535),
    s = cell(b.p.x, b.p.z);
  let a = 0,
    e = 0,
    c = cell(x, z);
  f[c] = 0;
  bq[e++] = c;
  while (a < e) {
    c = bq[a++];
    const d = f[c] + 1;
    if (f[s] < 65535 && d > f[s] + 4) break;
    const i = c % NN;
    if (i > 0 && !blk[c - 1] && f[c - 1] > d) {
      f[c - 1] = d;
      bq[e++] = c - 1;
    }
    if (i < NN - 1 && !blk[c + 1] && f[c + 1] > d) {
      f[c + 1] = d;
      bq[e++] = c + 1;
    }
    if (c >= NN && !blk[c - NN] && f[c - NN] > d) {
      f[c - NN] = d;
      bq[e++] = c - NN;
    }
    if (c < NN * NN - NN && !blk[c + NN] && f[c + NN] > d) {
      f[c + NN] = d;
      bq[e++] = c + NN;
    }
  }
  b.gl = {x, z};
  b.gt = rnd(14, 24);
  b.sx = b.p.x;
  b.sz = b.p.z;
  b.sc = 2.5;
  return true;
}
Bot.prototype.roam = function (dt) {
  this.gt -= dt;
  const danger =
    hypot(this.p.x - zone.x, this.p.z - zone.z) > zone.r - 3 ||
    ((zone.mv || zone.t < 14) && hypot(this.p.x - zone.nx, this.p.z - zone.nz) > zone.nr * 0.85);
  for (const it of items) {
    if (it.roof || hypot(it.x - this.p.x, it.z - this.p.z) > 1.4) continue;
    if (it.k === 'w') {
      if (RANK[it.i] > RANK[this.w]) {
        if (this.w !== FIST) addW(this.w, this.p.x, this.p.z, this.rar);
        this.arm(it.i);
        this.rar = it.rar;
        drip(it);
        this.gl = null;
        break;
      }
    } else if (it.k === 'm' && this.hp < 70) {
      this.hp = min(100, this.hp + 50);
      drip(it);
      break;
    } else if (it.k === 'p' && this.ar < 30) {
      this.ar = 50;
      drip(it);
      break;
    }
  }
  if (this.gl && (this.sc -= dt) < 0) {
    if (hypot(this.p.x - this.sx, this.p.z - this.sz) < 1.2) this.gl = null;
    this.sx = this.p.x;
    this.sz = this.p.z;
    this.sc = 2.5;
  }
  const d = this.gl ? hypot(this.gl.x - this.p.x, this.gl.z - this.p.z) : 0;
  if (this.gl && (d < 1 || this.gt < 0 || (danger && !this.dg))) {
    if (d < 1 && !danger && this.w !== FIST && random() < 0.6) this.ho = rnd(1, 4);
    this.gl = null;
  }
  this.dg = danger;
  if (this.ho > 0) {
    this.ho -= dt;
    this.yaw += sin(tm * 0.7 + this.ph) * dt * 0.9;
    this.dir.set(0, 0, 0);
    if (!danger) return 0;
    this.ho = 0;
  }
  if (!this.gl) {
    const q = V();
    let ok = false;
    if (danger) ok = near(zone.nx, zone.nz, max(2, zone.nr * 0.7), q);
    else if (this.w === FIST || (RANK[this.w] < 3 && random() < 0.7)) {
      let bd = 1e9;
      for (const it of items)
        if (it.k === 'w' && !it.roof && RANK[it.i] > RANK[this.w]) {
          const e = hypot(it.x - this.p.x, it.z - this.p.z) + rnd(18);
          if (e < bd && free(it.x, it.z)) {
            bd = e;
            q.set(it.x, 0, it.z);
            ok = true;
          }
        }
    }
    if (!ok) {
      const s = random() < 0.6 ? cur.poi[floor(rnd(cur.poi.length))] : {x: zone.nx, z: zone.nz};
      if (hypot(s.x - zone.nx, s.z - zone.nz) < zone.nr + 20) ok = near(s.x, s.z, 14, q);
      else ok = near(zone.nx, zone.nz, zone.nr * 0.8, q);
    }
    if (!ok || !route(this, q.x, q.z)) {
      this.dir.set(0, 0, 0);
      return 0;
    }
  }
  if (!pente(this.ff, this.p.x, this.p.z, this.dir)) this.dir.set(this.gl.x - this.p.x, 0, this.gl.z - this.p.z);
  return this.w === FIST || danger ? 5.4 : 4.1;
};
function dropBot(e) {
  // sur le plancher où il se tenait
  const y = {y: e.p.y};
  if (e.w !== FIST) {
    addW(e.w, e.p.x, e.p.z, e.rar, {...y, att: habiller(e.w, random() < 0.4 ? 1 : 0)});
    if (random() < 0.45) addX(tirer(), e.p.x + 0.3, e.p.z - 0.9, y);
    addI('a', e.p.x + 0.7, e.p.z + 0.4, {...y, i: e.w});
  }
  if (random() < 0.5) addI('m', e.p.x - 0.7, e.p.z + 0.3, y);
  if (random() < 0.3) addI('p', e.p.x - 0.2, e.p.z - 0.8, y);
  if (random() < 0.35) addI(sorteG(), e.p.x - 0.8, e.p.z - 0.5, y);
}
/* joueur : ramasser et se soigner */
let look_ = null;
function gain(t) {
  const d = document.createElement('div');
  d.textContent = t;
  $('pts').prepend(d);
  while ($('pts').children.length > 3) $('pts').lastChild.remove();
  setTimeout(() => d.remove(), 1700);
}
function grab(q) {
  const it = q && q.k ? q : look_;
  if (!it || me.dead || me.sw || !(prep ? coffre.l : items).includes(it)) return;
  const i = it.i;
  me.heal = 0;
  if (it.k !== 'w') {
    prendre(it);
    return;
  }
  if (demander(it, () => grab(it))) return;
  // déjà la même arme : on garde les munitions, et ses accessoires vont dans le sac
  if (prep && me.inv.includes(i)) return dire('Vous emportez déjà cette arme');
  if (me.inv.includes(i)) {
    me.rar[i] = max(me.rar[i], it.rar);
    me.am[i].r += it.m;
    for (const s in it.att) if (!ranger(it.att[s])) addX(it.att[s], it.x + sr() * 0.5, it.z + sr() * 0.5, {y: it.y});
    drip(it);
    look_ = null;
    A.click(1500, 0.4, 0.05);
    gain(`${W[i].name} : munitions reprises`);
    hud();
    return;
  }
  let s = me.inv.indexOf(-1);
  if (s < 0) {
    s = max(0, me.inv.indexOf(me.wi));
    poserArme(s, it.y);
  }
  me.inv[s] = i;
  me.rar[i] = it.rar;
  me.att[i] = {...it.att};
  monter(i, me.att[i]);
  me.am[i].m = min(it.m, W[i].mag);
  if (!it.old) me.am[i].r += floor(W[i].mag / 2);
  drip(it);
  look_ = null;
  A.click(1100, 0.5, 0.06);
  if (prep) prendreEnMain(i);
  else swap(i);
  hud();
}
// pose une de ses deux armes au sol, avec tout ce qui est monté dessus
function poserArme(s, y) {
  const o = me.inv[s];
  if (o < 0) return;
  addW(o, me.p.x + sr() * 0.3 - sin(me.yaw) * 0.7, me.p.z + sr() * 0.3 - cos(me.yaw) * 0.7, me.rar[o], {
    m: me.am[o].m,
    y: y ?? me.p.y,
    att: {...me.att[o]},
    old: 1
  });
  me.am[o].m = 0;
  if (prep) rendreBalles(o);
  me.att[o] = {};
  monter(o, {});
  me.inv[s] = -1;
}
function heal() {
  if (me.dead || me.heal > 0 || me.med <= 0 || me.hp >= 100 || me.rel || me.sw) return;
  me.heal = 2.2;
  A.click(700, 0.35, 0.12);
}
// ramasser ou ouvrir : la porte qu'on regarde, sinon l'objet à ramasser
function interagir() {
  if (me.dead) return;
  porte_ && !(look_ && hypot(look_.x - me.p.x, look_.z - me.p.z) < 1.1) ? actionner(porte_) : grab();
}
function porteTip() {
  if (!porte_ || (look_ && hypot(look_.x - me.p.x, look_.z - me.p.z) < 1.1)) return '';
  return isT ? (porte_.but ? 'Fermer la porte' : 'Ouvrir la porte') : `${K('agit')} pour ${porte_.but ? 'fermer' : 'ouvrir'} la porte`;
}
function lootTip() {
  const s = jeu.sortir && sortieTip();
  if (s) return s;
  if (me.heal > 0) return `Soin en cours, ${me.heal.toFixed(1)} s`;
  const p = porteTip();
  if (p) return p;
  if (look_)
    return `${isT ? 'Prendre' : K('agit') + ' pour prendre'} : ${look_.k === 'x' ? PIECES[look_.id].n : W[look_.i].name} (${RAR[look_.rar].n})`;
  if (tm - lootT < 14) return isT ? 'Le sac s’ouvre avec le bouton Sac' : K('sac') + ' pour ouvrir le sac';
  const g = aideRoue();
  if (g) return g;
  if (me.hp < 55 && me.med > 0) return isT ? 'Soin disponible' : K('soin') + ' pour se soigner';
  return '';
}
function hudLoot() {
  const l = jeu.butin;
  $('inv').hidden = $('arb').hidden = !l;
  for (const b of document.querySelectorAll('.lo')) b.hidden = !l && !(jeu.multi && b.dataset.k === 'agit');
  if (!l) return;
  const v = $('inv');
  v.textContent = '';
  me.inv.forEach((i, k) => {
    const s = document.createElement('span'),
      n = document.createElement('b');
    const t = nomTouche(touche['arme' + (k + 1)]);
    n.textContent = t.length < 3 ? t : k + 1;
    s.append(n);
    if (i >= 0) {
      const o = ombre(i, me.att && me.att[i]),
        d = el('i');
      d.style.setProperty('--m', `url('${o.m}')`);
      s.append(d);
      s.style.setProperty('--r', me.rar[i] ? RAR[me.rar[i]].c : '');
      s.className = i === me.wi ? 'on' : '';
    } else s.className = 'vide';
    v.append(s);
  });
}
function mapLoot(g) {
  g.lineWidth = 1.6;
  g.strokeStyle = '#a9d2e6';
  g.beginPath();
  g.arc(zone.x - me.p.x, zone.z - me.p.z, zone.r, 0, 7);
  g.stroke();
  g.strokeStyle = '#e6decb';
  g.setLineDash([3, 2.5]);
  g.beginPath();
  g.arc(zone.nx - me.p.x, zone.nz - me.p.z, zone.nr, 0, 7);
  g.stroke();
  g.setLineDash([]);
  if (drop) {
    let x = drop.x - me.p.x,
      y = drop.z - me.p.z;
    const d = hypot(x, y);
    if (d > 56) {
      x *= 56 / d;
      y *= 56 / d;
    }
    g.fillStyle = '#e0a040';
    g.fillRect(x - 3.5, y - 3.5, 7, 7);
  }
}
function startLoot() {
  Object.assign(zone, {x: 0, z: 0, r: 150, ph: 0, on: true});
  nextZone();
  dropped = false;
  winT = 0;
  lootT = tm;
  look_ = null;
  scatter();
  const P = [];
  for (let k = 0; k <= bots.length; k++) {
    let best = null,
      bd = -1;
    for (let i = 0; i < 14; i++) {
      const u = rnd(-102, 102),
        v = rnd(-102, 102);
      if (!free(u, v)) continue;
      const d = P.reduce((m, o) => min(m, hypot(o.x - u, o.z - v)), 99);
      if (d > bd) {
        bd = d;
        best = {x: u, z: v};
      }
    }
    P.push(best || {x: 0, z: 42});
  }
  const s = P[0];
  me.p.set(s.x, H(s.x, s.z), s.z);
  me.yaw = atan2(s.x, s.z);
  me.wi = FIST;
  me.sac = [];
  me.am = W.map(w => ({m: w.melee ? 1 : 0, r: 0}));
  bots.forEach((b, i) => {
    b.off = 0;
    b.spawn(P[i + 1].x, P[i + 1].z);
    b.gt = 0;
    b.ho = 0;
  });
  wallM.visible = true;
  hud();
}
// la zone, le largage et ses blessés : en solo seulement
function upZone(dt) {
  const p = PH[min(zone.ph, PH.length - 1)];
  bfsN = 0;
  zone.t -= dt;
  if (zone.mv) {
    const k = clamp(1 - zone.t / p[1], 0, 1);
    zone.x = lerp(zone.fx, zone.nx, k);
    zone.z = lerp(zone.fz, zone.nz, k);
    zone.r = lerp(zone.fr, zone.nr, k);
    if (zone.t <= 0) {
      if (zone.ph < PH.length - 1) {
        zone.ph++;
        nextZone();
      } else zone.t = 0;
    }
  } else if (zone.t <= 0) {
    zone.mv = true;
    zone.t = p[1];
    feed('La zone se referme');
    cur === MC ? A.cloche(3) : A.click(500, 0.5, 0.3);
  }
  wallM.position.set(zone.x, 12, zone.z);
  wallM.scale.set(zone.r, 50, zone.r);
  const out = outside(me.p) && !me.dead;
  if (out) {
    me.hp -= p[3] * dt;
    me.sup = max(me.sup, 0.45);
    if (me.hp <= 0) die(null);
  }
  for (const b of bots)
    if (!b.dead && !b.off) {
      if (outside(b.p)) {
        b.hp -= p[3] * dt;
        if (b.hp <= 0) {
          b.ar = 0;
          hurt(b, 999, null, b.p, false, 'Zone', V(0, 0, 1));
        }
      } else if (b.alert <= 0 && b.hp < 80) b.hp += 2.5 * dt;
    }
  /* largage */
  if (!dropped && zone.ph >= 1 && !zone.mv) {
    dropped = true;
    const q = V();
    if (near(zone.nx, zone.nz, zone.nr * 0.6, q)) {
      const g = new Mk()
        .add(rb(1.3, 1, 1.3, 0.05), S('#c96a2a', 0.7, 0.1), 0, 0.5, 0)
        .add(rb(1.36, 0.12, 1.36, 0.03), dk, 0, 0.5, 0)
        .add(rb(0.12, 1.04, 1.36, 0.03), dk, 0, 0.5, 0)
        .out();
      g.traverse(o => {
        if (o.isMesh) o.castShadow = true;
      });
      scene.add(g);
      drop = {g, x: q.x, z: q.z, y: 70, s: 0};
      feed('Largage en approche');
    }
  }
  if (drop) {
    const h = H(drop.x, drop.z);
    if (drop.y > h) {
      drop.y -= 8 * dt;
      if (drop.y <= h) {
        drop.y = h;
        A.boom(V(drop.x, h, drop.z));
        for (let i = 0; i < 14; i++)
          smoke.add(V(drop.x, h + 0.2, drop.z), sr() * 5, rnd(1.5), sr() * 5, rnd(1, 2.2), 0.8, 3, COL.dirt, 0.6, 0, 2);
        addW([1, 6, 7, 14, 14][floor(rnd(5))], drop.x + 1.4, drop.z, 2);
        addW([0, 5, 8, 11, 15][floor(rnd(5))], drop.x - 1.4, drop.z, 2);
        addX(['x6', 'sil', 'vari'][floor(rnd(3))], drop.x + 1.1, drop.z + 1.1);
        addX(['lvert', 'bipied', 'comp', 'x3'][floor(rnd(4))], drop.x - 1.1, drop.z - 1.1);
        addI('p', drop.x, drop.z + 1.4);
        addI('m', drop.x, drop.z - 1.4);
        addI('f', drop.x + 0.6, drop.z + 1.6);
        addI('l', drop.x - 0.6, drop.z + 1.6);
        for (const it of items.slice(-8)) if (it.k === 'w') addI('a', it.x * 0.6 + drop.x * 0.4, it.z + 1.2, {i: it.i});
      }
    }
    drop.g.position.set(drop.x, drop.y, drop.z);
    if ((drop.s -= dt) < 0) {
      drop.s = 0.14;
      smoke.add(
        V(drop.x, drop.y + 1.1, drop.z),
        sr() * 0.4,
        rnd(2, 3.5),
        sr() * 0.4,
        rnd(3, 5),
        0.5,
        rnd(2.5, 4),
        [0.92, 0.42, 0.12],
        0.6,
        -0.1,
        0.1
      );
    }
  }
  viserPorte();
}
function survivants(dt) {
  const n = bots.filter(b => !b.dead).length + (me.dead ? 0 : 1);
  inscrire($('alv'), `${n} survivant${n > 1 ? 's' : ''}`);
  const z = $('zn'),
    s = Math.ceil(zone.t),
    out = outside(me.p) && !me.dead;
  habit_(z, out ? 'out' : '');
  inscrire(z, out ? 'Hors zone, revenez dans le cercle' : zone.mv ? `La zone se referme, ${s} s` : `Fermeture dans ${s} s`);
  if (!me.dead && n === 1 && (winT += dt) > 1.6) endLoot(true);
}
// ce qui se ramasse en marchant dessus : ça me sert, et j'ai la place
const utile = it => 'ajy'.includes(it.k) || (PARK[it.k] ? !!place_(PARK[it.k]) : it.k === 'p' && me.ar < 100);
function ramasser(it) {
  let t = '';
  if (prep && it.k === 'a') return puiser(it, 2);
  if (it.k === 'a') {
    me.am[it.i].r += balles(it);
    t = `+${balles(it)} munitions, ${W[it.i].name}`;
  } else if (it.k === 'j') {
    me.jet += it.q;
    t = `+${nb(it.q, 'jeton')}`;
    A.piece();
  } else if (it.k === 'y') {
    me.mdl.push(it.i);
    t = `Médaille : ${MEDAILLES[it.i].n}`;
    annonce('Une médaille ! Ressortez vivant');
    A.piece(1);
  } else if (PARK[it.k] && ranger(PARK[it.k])) {
    t = `${inf(PARK[it.k]).n}, dans le sac`;
    premiere(PARK[it.k]);
  } else if (it.k === 'p' && me.ar < 100) {
    blinder();
    t = 'Plaque de blindage';
  }
  if (!t) return;
  drip(it);
  gain(t);
  A.click(1900, 0.3, 0.04);
  hud();
}
// entre amis, le serveur tient aussi l'armure et les soins
function blinder() {
  me.ar = min(100, me.ar + 50);
  if (jeu.multi && !prep) envoyer(['s', 1]);
}
function upLoot(dt) {
  if (zone.on) upZone(dt);
  /* objets proches */
  look_ = null;
  let bd = 2.5;
  const fx = -sin(me.yaw),
    fz = -cos(me.yaw);
  for (const it of [...items]) {
    if (it.roof && it.roof.down && it.y > H(it.x, it.z) + 0.1) it.g.position.y = it.y = max(H(it.x, it.z), it.y - 9 * dt);
    const dx = it.x - me.p.x,
      dz = it.z - me.p.z,
      d = hypot(dx, dz);
    const ps = it.g.position;
    it.g.visible =
      hypot(ps.x - cam.position.x, ps.z - cam.position.z) < (it.k === 'x' ? 26 : cur !== MA ? 38 : 60) &&
      (cur === MA || abs(ps.y - cam.position.y) < 7);
    if (it.g.visible) ombreDe(it, hypot(ps.x - cam.position.x, ps.z - cam.position.z) < 13);
    if (it.g.visible && it.rar !== undefined && (it.k === 'w' || it.k === 'x' || it.k === 'y')) {
      it.sp.rotation.y += dt * 0.9;
      halo(it);
    }
    if (it.pose && d > 2) it.pose = 0;
    if (me.dead || abs(it.y - me.p.y) > 1.5 || d > 2.5) continue;
    if (it.k === 'w' || it.k === 'x') {
      if ((d < 1.1 || (dx * fx + dz * fz) / d > 0.45) && d < bd) {
        bd = d;
        look_ = it;
      }
      continue;
    }
    if (d < 1.35 && !it.pose && utile(it) && !demander(it, () => ramasser(it))) ramasser(it);
  }
  if (me.heal > 0) {
    if (inp.fire || me.spr > 0.5) me.heal = 0;
    else {
      me.heal -= dt;
      if (me.heal <= 0) {
        me.heal = 0;
        me.med--;
        me.hp = min(100, me.hp + 50);
        if (jeu.multi) envoyer(['s', 0]);
        A.click(1400, 0.35, 0.06);
        hud();
      }
    }
  }
  styler($('arb').firstChild, 'width', Math.ceil(me.ar) + '%');
  if (zone.on) survivants(dt);
}
