/* ---------- terrain de la campagne (stand de tir) ---------- */
graine(795352637);
const HALF = 112,
  SITES = [
    {x: -50, z: 18},
    {x: 4, z: -4},
    {x: 38, z: -44}
  ],
  CAMPS = [
    {x: -4, z: 92},
    {x: -14, z: -94}
  ],
  LX = 86,
  FARMS = [
    {x: -82, z: -38},
    {x: -80, z: 62},
    {x: 55, z: 22},
    {x: -52, z: -76},
    {x: 44, z: 72},
    {x: 52, z: -86}
  ];
const vn = (() => {
  const t = Float32Array.from({length: 4096}, R);
  return (x, z) => {
    const i = floor(x),
      j = floor(z),
      f = ss(x - i),
      g = ss(z - j),
      a = (p, q) => t[(p & 63) + ((q & 63) << 6)];
    return lerp(lerp(a(i, j), a(i + 1, j), f), lerp(a(i, j + 1), a(i + 1, j + 1), f), g);
  };
})();
const smooth = (a, b, x) => ss(clamp((x - a) / (b - a), 0, 1));
const roads = [
  [CAMPS[0], SITES[0]],
  [CAMPS[0], SITES[1]],
  [SITES[0], SITES[1]],
  [SITES[1], SITES[2]],
  [SITES[2], CAMPS[1]],
  [SITES[0], CAMPS[1]]
];
// distance à la route la plus proche ; elles serpentent, de sept mètres au plus
function roadD(x, z) {
  let d = 99;
  for (const [a, b] of roads) {
    const dx = b.x - a.x,
      dz = b.z - a.z,
      l2 = dx * dx + dz * dz,
      t = clamp(((x - a.x) * dx + (z - a.z) * dz) / l2, 0, 1),
      px = x - a.x - dx * t,
      pz = z - a.z - dz * t,
      loin = d + (7 * sqrt(l2)) / 99;
    if (px * px + pz * pz > loin * loin) continue;
    const w = sin(t * PI) * 7 * sin(t * 9);
    d = min(d, hypot(px + (w * dz) / 99, pz - (w * dx) / 99));
  }
  return d;
}
const craters = [];
for (let i = 0; i < 34; i++) {
  const x = (R() - 0.5) * 190,
    z = (R() - 0.5) * 190;
  if (abs(x - LX) > 16 && !FARMS.some(f => hypot(x - f.x, z - f.z) < 14)) craters.push([x, z, 1.6 + R() * 2.6]);
}
function rawH(x, z) {
  let h = vn(x * 0.021 + 9, z * 0.021 + 3) * 11 + vn(x * 0.06, z * 0.06) * 2.6 + vn(x * 0.2, z * 0.2) * 0.5 - 6;
  let w = 0;
  for (const s of [...SITES, ...CAMPS]) w = max(w, 1 - smooth(17, 34, hypot(x - s.x, z - s.z)));
  for (const s of FARMS) w = max(w, 1 - smooth(9, 25, hypot(x - s.x, z - s.z)));
  h = lerp(h, 0, w);
  h = lerp(h, h * 0.4, 1 - smooth(2, 9, roadD(x, z)));
  h = lerp(h, 0.0, (1 - smooth(9, 15, abs(x - LX))) * (1 - smooth(88, 100, abs(z))));
  for (const [a, b, r] of craters) {
    const d = hypot(x - a, z - b) / r;
    if (d < 1.6) h += d < 1 ? -(1 - d * d) * r * 0.32 + 0.18 * d : (0.18 * (1.6 - d)) / 0.6;
  }
  const e = max(abs(x), abs(z));
  if (e > 104) h += (e - 104) ** 0.95 * (0.16 + vn(x * 0.05, z * 0.05) * 0.62);
  return h;
}
const GN = 216,
  GS = 1.5,
  G0 = (-GN * GS) / 2,
  HG = new Float32Array((GN + 1) ** 2);
for (let j = 0; j <= GN; j++) for (let i = 0; i <= GN; i++) HG[j * (GN + 1) + i] = rawH(G0 + i * GS, G0 + j * GS);
let HF = null; // sol défini par une fonction (carte en ville)
function H(x, z) {
  if (HF) return HF(x, z);
  const u = clamp((x - G0) / GS, 0, GN - 0.001),
    v = clamp((z - G0) / GS, 0, GN - 0.001),
    i = floor(u),
    j = floor(v),
    f = u - i,
    g = v - j,
    o = j * (GN + 1) + i;
  return lerp(lerp(HG[o], HG[o + 1], f), lerp(HG[o + GN + 1], HG[o + GN + 2], f), g);
}
{
  const g = new T.PlaneGeometry(GN * GS, GN * GS, GN, GN);
  g.rotateX(-PI / 2);
  const p = g.attributes.position,
    c = new Float32Array(p.count * 3),
    G1 = C('#74bd4c'),
    G2 = C('#b4c654'),
    D = C('#dcb27a'),
    Q = C('#c9b896'),
    TROU = C('#4c4034'),
    k = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    p.setY(i, HG[i]);
    k.copy(G1).lerp(G2, smooth(0.3, 0.7, vn(x * 0.05 + 3, z * 0.05)));
    k.lerp(D, (1 - smooth(1.8, 4.6, roadD(x, z) + vn(x * 0.4, z * 0.4) * 2)) * 0.95);
    for (const s of SITES) k.lerp(Q, (1 - smooth(12, 24, hypot(x - s.x, z - s.z) + vn(x * 0.3, z * 0.3) * 6)) * 0.7);
    if (abs(x - LX) < 9 && abs(z) < 92) k.lerp(D, 0.7);
    for (const [a, b, r] of craters) {
      const d = hypot(x - a, z - b);
      if (d < r * 1.5) k.lerp(TROU, (1 - smooth(r * 0.5, r * 1.5, d)) * 0.8);
    }
    c.set([k.r, k.g, k.b], i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  g.computeVertexNormals();
  const ms = mat({vertexColors: true}, 'dirt');
  for (const c of decoupe(g, 54)) {
    const m = new T.Mesh(c, ms);
    m.receiveShadow = true;
    WG.add(m);
  }
  for (let L = 0; L < 3; L++) {
    const n = 90,
      rr = 260 + L * 95,
      q = [],
      ix = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 2 * PI,
        h = 14 + L * 24 + vn((i % n) * 0.24 + L * 9, L) * (48 + L * 26) + vn((i % n) * 0.9, L) * 10;
      q.push(cos(a) * rr, -20, sin(a) * rr, cos(a) * rr, h, sin(a) * rr);
      if (i < n) {
        const o = i * 2;
        ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
      }
    }
    const b = new T.BufferGeometry();
    b.setAttribute('position', new T.Float32BufferAttribute(q, 3));
    b.setIndex(ix);
    WG.add(
      new T.Mesh(
        b,
        new T.MeshBasicMaterial({
          color: new T.Color(['#9ba493', '#a9b1a7', '#b4bbb4'][L]),
          side: T.DoubleSide,
          fog: false,
          toneMapped: false
        })
      )
    );
  }
}
