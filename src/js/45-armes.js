/* ---------- armes ---------- */
graine(1377600319);
class Mk {
  constructor() {
    this.m = new Map();
  }
  add(g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, c) {
    g = g.index ? g.toNonIndexed() : g;
    _o.position.set(x, y, z);
    _o.rotation.set(rx, ry, rz);
    _o.scale.setScalar(1);
    _o.updateMatrix();
    g.applyMatrix4(_o.matrix);
    if (!this.m.has(m)) this.m.set(m, {p: [], n: [], c: []});
    const q = this.m.get(m),
      P = g.attributes.position.array,
      N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i++) {
      q.p.push(P[i]);
      q.n.push(N[i]);
    }
    if (c) for (let i = 0; i < P.length / 3; i++) q.c.push(c.r, c.g, c.b);
    return this;
  }
  out() {
    const g = new T.Group();
    for (const [m, q] of this.m) g.add(new T.Mesh(this.geo(q), m));
    return g;
  }
  geo(q) {
    const b = new T.BufferGeometry();
    b.setAttribute('position', new T.Float32BufferAttribute(q.p, 3));
    b.setAttribute('normal', new T.Float32BufferAttribute(q.n, 3));
    if (q.c.length) b.setAttribute('color', new T.Float32BufferAttribute(q.c, 3));
    return b;
  }
}
// pièce toute en rondeurs : la paume des gants
function galet(w, h, d) {
  if (w * h * d < 1.6e-6) return new T.BoxGeometry(1e-5, 1e-5, 1e-5);
  const g_ = v => (v < 0.011 ? v * 1.15 : v * 1.1 + 0.002);
  w = g_(w);
  h = g_(h);
  d = d < 0.03 ? g_(d) : d + 0.004;
  const m = min(w, h, d),
    r = min(m * 0.49, max(m * 0.4, min(0.022, min(w, h) * 0.42)));
  const g = new T.BoxGeometry(1, 1, 1, 5, 5, 5),
    p = g.attributes.position,
    n = g.attributes.normal,
    H_2 = [w / 2, h / 2, d / 2],
    f = (t, H) => {
      const s = Math.sign(t),
        a = abs(t);
      return a > 0.45 ? s * H : a > 0.25 ? s * (H - r * 0.32) : s * max(0, H - r);
    };
  for (let i = 0; i < p.count; i++) {
    const q = [f(p.getX(i), H_2[0]), f(p.getY(i), H_2[1]), f(p.getZ(i), H_2[2])],
      c = q.map((v, k) => {
        const rk = min(r, H_2[k]);
        return clamp(v, -(H_2[k] - rk), H_2[k] - rk);
      }),
      e = q.map((v, k) => v - c[k]),
      l = hypot(...e) || 1,
      nn = e.map(v => v / l);
    p.setXYZ(i, c[0] + nn[0] * min(r, H_2[0]), c[1] + nn[1] * min(r, H_2[1]), c[2] + nn[2] * min(r, H_2[2]));
    n.setXYZ(i, ...nn);
  }
  return g;
}
// pièce d'arme : bloc épaissi, bien carré, juste une fine arête cassée
function bloc(w, h, d) {
  if (w * h * d < 1.6e-6) return new T.BoxGeometry(0, 0, 0);
  w *= w < 0.011 ? 1.2 : 1.15;
  h *= h < 0.011 ? 1.15 : 1.09;
  const m = min(w, h, d),
    r = clamp(m * 0.09, 0.0004, 0.0026),
    q = [w / 2, h / 2, d / 2],
    P = [],
    a = V(),
    b = V(),
    c = V(),
    pt = (k, s) => s.map((v, i) => v * (i === k ? q[i] : q[i] - r)),
    tri = (A, B, D) => {
      a.set(...A);
      b.set(...B).sub(a);
      c.set(...D).sub(a);
      const o = b.cross(c).dot(V(A[0] + B[0] + D[0], A[1] + B[1] + D[1], A[2] + B[2] + D[2])) > 0;
      P.push(...A, ...(o ? B : D), ...(o ? D : B));
    },
    qd = (A, B, D, E) => {
      tri(A, B, D);
      tri(A, D, E);
    };
  for (let k = 0; k < 3; k++) {
    const u = (k + 1) % 3,
      v = (k + 2) % 3,
      S_ = (x, y, z) => {
        const s = [0, 0, 0];
        s[k] = x;
        s[u] = y;
        s[v] = z;
        return s;
      };
    for (const e of [-1, 1]) {
      qd(pt(k, S_(e, -1, -1)), pt(k, S_(e, 1, -1)), pt(k, S_(e, 1, 1)), pt(k, S_(e, -1, 1)));
      for (const f of [-1, 1]) qd(pt(u, S_(-1, e, f)), pt(u, S_(1, e, f)), pt(v, S_(1, e, f)), pt(v, S_(-1, e, f)));
    }
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(pt(0, [x, y, z]), pt(1, [x, y, z]), pt(2, [x, y, z]));
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(P.length), 3));
  return g;
}
// boîte aux arêtes arrondies, pour le reste du décor
function rb(w, h, d, r = 0.004) {
  r = min(r, w * 0.45, h * 0.45, d * 0.45);
  const s = new T.Shape(),
    a = w / 2 - r,
    b = h / 2 - r;
  s.moveTo(-a, -b);
  s.lineTo(a, -b);
  s.lineTo(a, b);
  s.lineTo(-a, b);
  const g = new T.ExtrudeGeometry(s, {depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 2});
  g.translate(0, 0, -d / 2 + r);
  return g;
}
// canon, tube, vis : tige à huit pans, un peu plus épaisse que nature
function tige(r, l, r2 = r) {
  const k = r < 0.012 ? 1.4 : 1.16,
    a = r * k,
    b = r2 * k,
    c = min(min(a, b) * 0.12, l * 0.1),
    g = new T.LatheGeometry(
      [
        [0, -l / 2],
        [max(1e-4, a - c), -l / 2],
        [a, -l / 2 + c],
        [b, l / 2 - c],
        [max(1e-4, b - c), l / 2],
        [0, l / 2]
      ].map(p => new T.Vector2(...p)),
      8
    );
  g.rotateY(PI / 8);
  g.rotateX(-PI / 2);
  return g;
}
const cy = (r, l, r2 = r, n = 18) => new T.CylinderGeometry(r2, r, l, n).rotateX(-PI / 2),
  cp = (r, l) => new T.CapsuleGeometry(r, l, 5, 12);
const S = (c, r, m) => brut(new T.MeshStandardMaterial({color: C(c), roughness: r, metalness: m, envMapIntensity: 1.1}), 1);
const MAT_BLANC = new T.MeshBasicMaterial({color: '#d8ffd0'});
// mains gantées et manches
const gantM = S('#5c4433', 0.8, 0),
  padM = S('#8a6b4b', 0.8, 0),
  cufM = S('#434f3e', 0.85, 0);
function main(p, rot, s) {
  const k = new Mk(),
    q = V(...p);
  k.add(galet(0.054, 0.086, 0.072), gantM, 0, 0, 0);
  for (let i = 0; i < 4; i++)
    k.add(cp(0.0132, 0.026), gantM, -s * 0.03, 0.033 - i * 0.0225, -0.03, 0, 0, PI / 2).add(
      cp(0.0126, 0.022),
      gantM,
      -s * 0.047,
      0.033 - i * 0.0225,
      -0.007,
      PI / 2,
      0,
      0
    );
  k.add(cp(0.0145, 0.036), gantM, s * 0.006, 0.05, -0.018, PI / 2.4, 0, 0).add(galet(0.02, 0.07, 0.045), padM, s * 0.026, 0.002, 0.004);
  // manchette puis manche, dans l'axe de l'avant-bras
  const e = V(0, 0, 0).lerp(q, 0.2),
    e2 = V(0, 0, 0).lerp(q, 0.42);
  k.add(new T.CylinderGeometry(0.037, 0.042, 0.05, 18), gantM, ...e.toArray(), ...rot).add(
    new T.TorusGeometry(0.0435, 0.0105, 10, 22).rotateX(PI / 2),
    cufM,
    ...e2.toArray(),
    ...rot
  );
  k.add(cp(0.0475, 0.42), slv, ...p, ...rot);
  return k;
}
const gm = S('#3a3f42', 0.42, 0.75),
  dk = S('#1d2022', 0.55, 0.5),
  py = S('#2b2e2f', 0.72, 0.05),
  tn = S('#a08a64', 0.62, 0.08),
  br = S('#d8a648', 0.28, 0.9),
  slv = S('#4f5848', 0.95, 0);
const HOLO = new T.MeshBasicMaterial({
  color: '#9fd8e8',
  transparent: true,
  opacity: 0.07,
  depthWrite: false,
  stencilWrite: true,
  stencilRef: 1,
  stencilZPass: T.ReplaceStencilOp,
  side: T.DoubleSide
});
const dotM = new T.MeshBasicMaterial({
  transparent: true,
  depthTest: false,
  depthWrite: false,
  toneMapped: false,
  stencilWrite: true,
  stencilRef: 1,
  stencilFunc: T.EqualStencilFunc,
  map: tex(128, g => {
    g.clearRect(0, 0, 128, 128);
    g.strokeStyle = g.fillStyle = '#ff2d18';
    g.lineWidth = 9;
    g.beginPath();
    g.arc(64, 64, 48, 0, 7);
    g.stroke();
    for (let i = 0; i < 4; i++) {
      g.save();
      g.translate(64, 64);
      g.rotate((i * PI) / 2);
      g.fillRect(-4.5, 38, 9, 22);
      g.restore();
    }
    g.beginPath();
    g.arc(64, 64, 9, 0, 7);
    g.fill();
  })
});
// rh, lh : place des mains droite et gauche sur l'arme
function arms(g, rh, lh) {
  g.R = main([0.071, -0.13, 0.23], [PI / 2 + 0.5, 0, -0.3], 1).out();
  g.R.position.set(...rh);
  g.L = main([-0.098, -0.125, 0.22], [PI / 2 + 0.5, 0, 0.42], -1).out();
  g.L.position.set(...lh);
  g.add(g.R, g.L);
  return g;
}
// flamme au bout du canon
function fl() {
  const g = new T.Group(),
    m = new T.MeshBasicMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      toneMapped: false,
      map: tex(128, (c, n) => {
        c.fillStyle = '#000';
        c.fillRect(0, 0, n, n);
        c.translate(64, 64);
        c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 9; i++) {
          c.rotate(i * 2.4);
          const l = 26 + R() * 36,
            q = c.createLinearGradient(0, 0, l, 0);
          q.addColorStop(0, '#fff1c4');
          q.addColorStop(0.4, '#ff9a38');
          q.addColorStop(1, '#000');
          c.fillStyle = q;
          c.beginPath();
          c.moveTo(0, -7);
          c.quadraticCurveTo(l * 0.5, -5, l, 0);
          c.quadraticCurveTo(l * 0.5, 5, 0, 7);
          c.fill();
        }
        const q = c.createRadialGradient(0, 0, 2, 0, 0, 30);
        q.addColorStop(0, '#fff');
        q.addColorStop(1, '#000');
        c.fillStyle = q;
        c.fillRect(-64, -64, 128, 128);
      })
    });
  const a = new T.Mesh(new T.PlaneGeometry(1, 1), m);
  g.add(a);
  for (let i = 0; i < 2; i++) {
    const b = new T.Mesh(new T.PlaneGeometry(1.5, 0.5), m);
    b.position.z = -0.5;
    b.rotation.set((i * PI) / 2, PI / 2, 0, 'YXZ');
    g.add(b);
  }
  g.visible = false;
  return g;
}
function gRifle() {
  const g = new T.Group(),
    k = new Mk();
  k.add(bloc(0.05, 0.058, 0.25), gm, 0, 0.036, -0.06)
    .add(bloc(0.044, 0.052, 0.2), py, 0, -0.012, -0.045)
    .add(bloc(0.05, 0.06, 0.075), py, 0, -0.03, -0.115);
  k.add(bloc(0.052, 0.056, 0.3), tn, 0, 0.034, -0.335);
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) {
      k.add(bloc(0.004, 0.014, 0.034), dk, s * 0.0262, 0.042, -0.215 - i * 0.046);
      k.add(bloc(0.004, 0.009, 0.034), dk, s * 0.0262, 0.02, -0.215 - i * 0.046);
    }
  k.add(bloc(0.021, 0.01, 0.54), dk, 0, 0.069, -0.215);
  for (let i = 0; i < 26; i++) k.add(bloc(0.023, 0.005, 0.011), dk, 0, 0.076, 0.045 - i * 0.0205);
  k.add(tige(0.0098, 0.16), dk, 0, 0.036, -0.55).add(tige(0.0155, 0.075, 0.0165), gm, 0, 0.036, -0.65);
  for (let i = 0; i < 3; i++) k.add(bloc(0.036, 0.007, 0.009), dk, 0, 0.036, -0.632 - i * 0.02);
  k.add(bloc(0.03, 0.03, 0.03), dk, 0, 0.045, -0.5).add(tige(0.011, 0.09, 0.011), gm, 0, 0.005, -0.45);
  k.add(tige(0.0165, 0.13), gm, 0, 0.026, 0.11)
    .add(bloc(0.038, 0.105, 0.135), tn, 0, 0.0, 0.205)
    .add(bloc(0.032, 0.03, 0.12), tn, 0, 0.055, 0.19)
    .add(bloc(0.036, 0.12, 0.014), dk, 0, 0, 0.277);
  k.add(bloc(0.034, 0.105, 0.046), py, 0, -0.082, 0.03, -0.32)
    .add(bloc(0.012, 0.005, 0.066), dk, 0, -0.056, -0.032)
    .add(bloc(0.012, 0.028, 0.005), dk, 0, -0.044, -0.066)
    .add(bloc(0.007, 0.022, 0.006), gm, 0, -0.042, -0.028, 0.25);
  k.add(bloc(0.004, 0.02, 0.06), dk, 0.0255, 0.04, -0.075)
    .add(tige(0.006, 0.008), gm, -0.026, -0.012, 0.0, 0, PI / 2)
    .add(bloc(0.004, 0.007, 0.02), gm, -0.027, -0.012, -0.008, 0.4);
  g.add(k.out());
  const m = new Mk();
  for (let i = 0; i < 5; i++)
    m.add(bloc(0.025, 0.042, 0.062 - 0.0), i === 4 ? dk : py, 0, -0.02 - i * 0.036, -0.004 - i * i * 0.0024, i * 0.055);
  m.add(tige(0.0045, 0.03), br, 0, 0.008, -0.004);
  g.mag = new T.Group();
  g.mag.add(m.out());
  g.mag.position.set(0, -0.045, -0.118);
  g.add(g.mag);
  const b = new Mk()
    .add(bloc(0.05, 0.009, 0.022), dk, 0, 0.066, 0.072)
    .add(bloc(0.005, 0.016, 0.055), gm, 0.0275, 0.04, -0.075)
    .out();
  g.bolt = b;
  g.add(b);
  arms(g, [0, -0.075, 0.032], [-0.004, -0.012, -0.33]);
  g.L.rotation.z = 0.9;
  g.mz = V(0, 0.036, -0.7);
  g.ej = V(0.035, 0.045, -0.07);
  g.sy = 0.104;
  g.sz = -0.3;
  return g;
}
function gSniper() {
  const g = new T.Group(),
    k = new Mk();
  k.add(bloc(0.046, 0.06, 0.34), tn, 0, -0.004, -0.18)
    .add(tige(0.02, 0.3), gm, 0, 0.036, -0.07)
    .add(bloc(0.044, 0.075, 0.24), tn, 0, -0.012, 0.17, 0.06)
    .add(bloc(0.036, 0.035, 0.13), tn, 0, 0.045, 0.18)
    .add(bloc(0.04, 0.115, 0.018), dk, 0, -0.015, 0.295)
    .add(bloc(0.036, 0.1, 0.048), tn, 0, -0.075, 0.055, -0.45);
  k.add(tige(0.0125, 0.56, 0.0095), dk, 0, 0.036, -0.55).add(tige(0.018, 0.1, 0.018), gm, 0, 0.036, -0.86);
  for (let i = 0; i < 3; i++) k.add(bloc(0.04, 0.008, 0.013), dk, 0, 0.036, -0.835 - i * 0.026);
  k.add(bloc(0.012, 0.005, 0.07), dk, 0, -0.05, -0.01).add(bloc(0.007, 0.024, 0.006), gm, 0, -0.038, -0.004, 0.25);
  for (const s of [-1, 1]) k.add(tige(0.006, 0.2), gm, s * 0.02, -0.03, -0.42);
  g.add(k.out());
  const m = new Mk().add(bloc(0.03, 0.065, 0.09), dk, 0, -0.03, 0);
  g.mag = new T.Group();
  g.mag.add(m.out());
  g.mag.position.set(0, -0.04, -0.09);
  g.add(g.mag);
  const b = new Mk()
    .add(tige(0.009, 0.09), gm, 0, 0.036, 0.06)
    .add(cp(0.0055, 0.045), gm, 0.034, 0.026, 0.075, 0, 0, PI / 2.6)
    .add(new T.SphereGeometry(0.0125, 12, 10), dk, 0.06, 0.012, 0.075)
    .out();
  g.bolt = b;
  g.add(b);
  arms(g, [0, -0.07, 0.06], [-0.004, -0.045, -0.27]);
  g.L.rotation.z = 0.9;
  g.mz = V(0, 0.036, -0.93);
  g.ej = V(0.03, 0.05, -0.03);
  g.sy = 0.079;
  g.sz = -0.3;
  return g;
}
function gPistol() {
  const g = new T.Group(),
    k = new Mk();
  k.add(bloc(0.026, 0.022, 0.175), py, 0, 0, -0.06)
    .add(bloc(0.03, 0.11, 0.046), py, 0, -0.058, 0.014, -0.2)
    .add(bloc(0.012, 0.005, 0.05), py, 0, -0.036, -0.045)
    .add(bloc(0.012, 0.03, 0.006), py, 0, -0.024, -0.071)
    .add(bloc(0.007, 0.02, 0.006), gm, 0, -0.02, -0.035, 0.25)
    .add(tige(0.007, 0.02), dk, 0, 0.024, -0.155);
  g.add(k.out());
  const b = new Mk().add(bloc(0.028, 0.03, 0.19), gm, 0, 0.026, -0.062);
  for (let i = 0; i < 6; i++) b.add(bloc(0.0292, 0.022, 0.003), dk, 0, 0.026, 0.018 - i * 0.0065);
  b.add(bloc(0.004, 0.009, 0.008), dk, 0, 0.0445, -0.148)
    .add(bloc(0.0085, 0.01, 0.008), dk, -0.0078, 0.045, 0.022)
    .add(bloc(0.0085, 0.01, 0.008), dk, 0.0078, 0.045, 0.022);
  for (const [x, z] of [
    [0, -0.1435],
    [-0.0078, 0.0265],
    [0.0078, 0.0265]
  ])
    b.add(new T.SphereGeometry(0.0017, 8, 6), MAT_BLANC, x, 0.046, z);
  b.add(bloc(0.004, 0.012, 0.034), br, 0.0128, 0.03, -0.055);
  g.bolt = b.out();
  g.add(g.bolt);
  const m = new Mk()
    .add(bloc(0.021, 0.1, 0.034), dk, 0, 0, 0, -0.2)
    .add(bloc(0.028, 0.012, 0.046), py, 0, -0.054, 0.011, -0.2)
    .out();
  g.mag = m;
  m.position.set(0, -0.066, 0.016);
  g.add(m);
  arms(g, [0, -0.055, 0.02], [-0.012, -0.068, 0.0]);
  g.L.rotation.set(0.1, 0.25, 0.12);
  g.mz = V(0, 0.026, -0.17);
  g.ej = V(0.02, 0.04, -0.05);
  g.sy = 0.0475;
  g.sz = -0.42;
  return g;
}
function gShotgun() {
  const g = new T.Group(),
    k = new Mk();
  k.add(bloc(0.044, 0.066, 0.22), gm, 0, 0.012, -0.06)
    .add(tige(0.0125, 0.5), dk, 0, 0.036, -0.42)
    .add(tige(0.0115, 0.4), gm, 0, 0.008, -0.37)
    .add(bloc(0.036, 0.012, 0.02), dk, 0, 0.02, -0.55)
    .add(new T.SphereGeometry(0.0045, 8, 6), br, 0, 0.061, -0.655)
    .add(bloc(0.005, 0.014, 0.01), dk, 0, 0.053, -0.655);
  k.add(bloc(0.036, 0.1, 0.05), tn, 0, -0.062, 0.045, -0.5)
    .add(bloc(0.04, 0.062, 0.2), tn, 0, -0.018, 0.16, 0.12)
    .add(bloc(0.038, 0.1, 0.05), tn, 0, -0.03, 0.265)
    .add(bloc(0.038, 0.108, 0.014), dk, 0, -0.03, 0.295)
    .add(bloc(0.012, 0.005, 0.07), dk, 0, -0.052, -0.02)
    .add(bloc(0.007, 0.022, 0.006), gm, 0, -0.036, -0.014, 0.25)
    .add(bloc(0.014, 0.006, 0.16), dk, 0, 0.047, -0.06);
  g.add(k.out());
  const b = new Mk().add(bloc(0.05, 0.044, 0.15), tn, 0, 0.004, -0.34);
  for (let i = 0; i < 5; i++) b.add(bloc(0.052, 0.03, 0.006), dk, 0, 0.004, -0.29 - i * 0.024);
  g.bolt = b.out();
  g.add(g.bolt);
  g.mag = new T.Group();
  g.mag.add(
    new Mk()
      .add(tige(0.0095, 0.045), S('#a83222', 0.6, 0), 0, 0, -0.0)
      .add(tige(0.0098, 0.012), br, 0, 0, 0.026)
      .out()
  );
  g.mag.position.set(0, 0.0, -0.07);
  g.add(g.mag);
  arms(g, [0, -0.066, 0.045], [-0.004, -0.034, -0.34]);
  g.L.rotation.z = 0.9;
  g.mz = V(0, 0.036, -0.7);
  g.ej = V(0.03, 0.025, -0.06);
  g.sy = 0.066;
  g.sz = -0.3;
  return g;
}
function gSmg() {
  const g = new T.Group(),
    k = new Mk();
  k.add(bloc(0.044, 0.062, 0.27), py, 0, 0.03, -0.08)
    .add(bloc(0.04, 0.045, 0.1), py, 0, -0.01, -0.09)
    .add(bloc(0.042, 0.04, 0.13), dk, 0, 0.024, -0.27)
    .add(tige(0.0085, 0.1), dk, 0, 0.034, -0.37)
    .add(tige(0.014, 0.05), gm, 0, 0.034, -0.41);
  k.add(bloc(0.032, 0.1, 0.045), py, 0, -0.075, 0.03, -0.3)
    .add(bloc(0.012, 0.005, 0.06), dk, 0, -0.05, -0.03)
    .add(bloc(0.007, 0.02, 0.006), gm, 0, -0.036, -0.026, 0.25)
    .add(bloc(0.02, 0.006, 0.24), dk, 0, 0.063, -0.08);
  for (const s of [-1, 1]) k.add(tige(0.005, 0.2), gm, s * 0.017, 0.03, 0.14);
  k.add(bloc(0.044, 0.1, 0.016), dk, 0, 0.0, 0.245);
  g.fer = new T.Group();
  g.add(g.fer);
  g.fer.add(
    new Mk()
      .add(new T.TorusGeometry(0.0085, 0.0022, 8, 20), dk, 0, 0.09, 0.02)
      .add(bloc(0.012, 0.02, 0.012), dk, 0, 0.073, 0.02)
      .out()
  );
  k.add(bloc(0.03, 0.026, 0.014), dk, 0, 0.055, -0.31)
    .add(bloc(0.003, 0.024, 0.004), dk, 0, 0.078, -0.31)
    .add(bloc(0.004, 0.022, 0.01), dk, -0.012, 0.076, -0.31)
    .add(bloc(0.004, 0.022, 0.01), dk, 0.012, 0.076, -0.31);
  g.add(k.out());
  const m = new Mk();
  for (let i = 0; i < 5; i++) m.add(bloc(0.021, 0.04, 0.034), i === 4 ? dk : py, 0, -0.02 - i * 0.036, -i * i * 0.0014, i * 0.03);
  g.mag = new T.Group();
  g.mag.add(m.out());
  g.mag.position.set(0, -0.03, -0.105);
  g.add(g.mag);
  g.bolt = new Mk()
    .add(tige(0.006, 0.03), gm, -0.03, 0.044, -0.12, 0, PI / 2)
    .add(bloc(0.004, 0.014, 0.045), gm, 0.0225, 0.036, -0.09)
    .out();
  g.add(g.bolt);
  arms(g, [0, -0.068, 0.03], [-0.004, -0.018, -0.27]);
  g.L.rotation.z = 0.9;
  g.mz = V(0, 0.034, -0.45);
  g.ej = V(0.03, 0.04, -0.08);
  g.sy = 0.09;
  g.sz = -0.3;
  return g;
}
function gFists() {
  const g = new T.Group();
  g.mag = new T.Group();
  g.bolt = new T.Group();
  g.add(g.mag, g.bolt);
  arms(g, [0.13, -0.01, 0.02], [-0.13, -0.01, -0.06]);
  g.R.rotation.set(-0.25, 0.25, 0.5);
  g.L.rotation.set(-0.25, -0.25, -0.5);
  g.mz = V(0, 0, -0.2);
  g.ej = V();
  g.sy = 0;
  g.sz = -0.42;
  return g;
}
const RAR = [
  {n: 'commun', c: '#d5dcdc'},
  {n: 'rare', c: '#4fb0ff'},
  {n: 'épique', c: '#ffb02e'}
];
// ajouter une arme : une fiche ici, avant les mains nues, puis une ligne à la même place dans TEINTES et MIRE (plus bas), SHOTS (12),
// MONT (455), RL (47), BW (60), et AMMO, RANK, LOOTW (72)
// raf : balles par appui ; bolt : culasse à manœuvrer entre deux tirs ; pump : à la pompe ; lev : au levier ; pel : plombs ; gros : démolit les murs
const W = [
  {
    name: 'Fusil MR-7',
    make: gRifle,
    rpm: 720,
    auto: 1,
    dmg: 27,
    hs: 2.1,
    vel: 640,
    mag: 30,
    res: 180,
    ads: 0.2,
    zoom: 1.2,
    hip: [0.125, -0.15, -0.43],
    spr: [1.7, 0.045],
    bloom: [0.24, 0.035],
    kz: 0.034,
    kr: 0.036,
    ky: 0.012,
    rec: n => [n === 0 ? 0.78 : n < 9 ? 0.5 : 0.3, 0.2 * sin(n * 0.62 + 0.5) + 0.06 * sr()],
    rt: [2, 2.55],
    snd: {len: 0.13, body: 1.25, hi: 6200, lo: 420, th: 1.35, f: 172, rev: 0.85},
    ret: 9,
    shk: 0.13,
    fs: 0.24
  },
  {
    name: 'Fusil de précision L-90',
    make: gSniper,
    rpm: 48,
    bolt: 1,
    dmg: 88,
    hs: 2.4,
    vel: 820,
    mag: 5,
    res: 35,
    ads: 0.27,
    zoom: 1.15,
    cal: 1,
    hip: [0.13, -0.155, -0.44],
    spr: [4, 0],
    bloom: [0, 0],
    kz: 0.1,
    kr: 0.12,
    ky: 0.03,
    rec: () => [3.1, rnd(-0.5, 0.5)],
    rt: [2.6, 3],
    snd: {len: 0.24, body: 1.5, hi: 5200, lo: 190, th: 1.8, f: 128, rev: 1.7},
    ret: 4.5,
    shk: 0.4,
    fs: 0.4
  },
  {
    name: 'Pistolet P-11',
    pis: 1,
    make: gPistol,
    rpm: 420,
    dmg: 34,
    hs: 2,
    vel: 380,
    mag: 15,
    res: 75,
    ads: 0.14,
    zoom: 1.2,
    hip: [0.1, -0.12, -0.44],
    spr: [1.3, 0.08],
    bloom: [0.5, 0.12],
    kz: 0.03,
    kr: 0.13,
    ky: 0.02,
    rec: () => [1.05, rnd(-0.3, 0.3)],
    rt: [1.35, 1.7],
    snd: {len: 0.1, body: 1, hi: 7200, lo: 600, th: 1, f: 215, rev: 0.6},
    ret: 11,
    shk: 0.12,
    fs: 0.17
  },
  {
    name: 'Fusil à pompe T-12',
    make: gShotgun,
    rpm: 78,
    bolt: 1,
    pump: 1,
    nc: 1,
    pel: 9,
    dmg: 15,
    hs: 1.5,
    vel: 400,
    mag: 6,
    res: 36,
    ads: 0.22,
    zoom: 1.2,
    hip: [0.12, -0.135, -0.42],
    spr: [2.9, 2.1],
    bloom: [0, 0],
    kz: 0.085,
    kr: 0.13,
    ky: 0.03,
    rec: () => [2.6, rnd(-0.5, 0.5)],
    rt: [2.2, 2.6],
    snd: {len: 0.2, body: 1.6, hi: 4600, lo: 240, th: 1.7, f: 140, rev: 1.2},
    ret: 7,
    shk: 0.34,
    fs: 0.36
  },
  {
    name: 'PM K-5',
    make: gSmg,
    rpm: 880,
    auto: 1,
    dmg: 19,
    hs: 1.8,
    vel: 420,
    mag: 32,
    res: 192,
    ads: 0.15,
    zoom: 1.25,
    hip: [0.11, -0.14, -0.42],
    spr: [1.35, 0.12],
    bloom: [0.17, 0.05],
    kz: 0.022,
    kr: 0.03,
    ky: 0.014,
    rec: n => [n < 6 ? 0.36 : 0.27, 0.24 * sin(n * 0.8) + 0.09 * sr()],
    rt: [1.8, 2.2],
    snd: {len: 0.09, body: 1, hi: 7000, lo: 650, th: 0.95, f: 205, rev: 0.5},
    ret: 10,
    shk: 0.09,
    fs: 0.17
  },
  {
    name: 'Fusil KR-762',
    make: gKR,
    nh: 1,
    rpm: 600,
    auto: 1,
    dmg: 37,
    hs: 2.1,
    vel: 560,
    mag: 30,
    res: 150,
    ads: 0.24,
    zoom: 1.35,
    hip: [0.125, -0.135, -0.42],
    spr: [2, 0.08],
    bloom: [0.3, 0.06],
    kz: 0.048,
    kr: 0.052,
    ky: 0.026,
    rec: n => [n === 0 ? 1.25 : n < 6 ? 0.85 : 0.6, 0.42 * sin(n * 0.9) + 0.2 * sr()],
    rt: [2.3, 2.9],
    snd: {len: 0.16, body: 1.45, hi: 5000, lo: 300, th: 1.6, f: 140, rev: 1.1},
    ret: 7,
    shk: 0.2,
    fs: 0.32
  },
  {
    name: 'Mitrailleuse LX-8',
    make: gLX,
    nh: 1,
    nc: 1,
    rpm: 650,
    auto: 1,
    dmg: 32,
    hs: 1.9,
    vel: 620,
    mag: 100,
    res: 200,
    ads: 0.36,
    zoom: 1.3,
    hip: [0.13, -0.16, -0.4],
    spr: [2.6, 0.12],
    bloom: [0.12, 0.02],
    kz: 0.04,
    kr: 0.03,
    ky: 0.016,
    rec: n => [n < 8 ? 0.6 : 0.26, 0.16 * sr()],
    rt: [4.6, 5.2],
    snd: {len: 0.17, body: 1.4, hi: 4800, lo: 280, th: 1.6, f: 130, rev: 1.2},
    ret: 8,
    shk: 0.17,
    fs: 0.34
  },
  {
    name: "Fusil d'élite DM-4",
    make: gDM,
    rpm: 300,
    cal: 1,
    dmg: 56,
    hs: 2.4,
    vel: 760,
    mag: 12,
    res: 60,
    ads: 0.24,
    zoom: 1.2,
    hip: [0.12, -0.145, -0.42],
    spr: [2.8, 0],
    bloom: [0.3, 0.02],
    kz: 0.065,
    kr: 0.07,
    ky: 0.02,
    rec: () => [1.35, rnd(-0.35, 0.35)],
    rt: [2.2, 2.8],
    snd: {len: 0.18, body: 1.4, hi: 5400, lo: 260, th: 1.5, f: 138, rev: 1.3},
    ret: 7,
    shk: 0.24,
    fs: 0.28
  },
  {
    name: 'Carabine silencieuse VS-9',
    make: gVS,
    sil: 1,
    rpm: 680,
    auto: 1,
    dmg: 29,
    hs: 2.2,
    vel: 300,
    mag: 20,
    res: 120,
    ads: 0.17,
    zoom: 1.2,
    hip: [0.11, -0.13, -0.42],
    spr: [1.4, 0.05],
    bloom: [0.16, 0.03],
    kz: 0.018,
    kr: 0.016,
    ky: 0.008,
    rec: n => [n < 4 ? 0.34 : 0.24, 0.1 * sr()],
    rt: [1.9, 2.4],
    snd: {len: 0.06, body: 0.5, hi: 1800, lo: 300, th: 0.4, f: 150, rev: 0.1},
    ret: 12,
    shk: 0.05,
    fs: 0.06
  },
  {
    name: 'Revolver R-44',
    make: gR44,
    pis: 1,
    rev: 1,
    nc: 1,
    rpm: 150,
    dmg: 68,
    hs: 2.3,
    vel: 430,
    mag: 6,
    res: 36,
    ads: 0.17,
    zoom: 1.25,
    hip: [0.095, -0.115, -0.44],
    spr: [1.5, 0.06],
    bloom: [0.8, 0.2],
    kz: 0.05,
    kr: 0.26,
    ky: 0.04,
    rec: () => [2.4, rnd(-0.6, 0.6)],
    rt: [2.7, 2.7],
    snd: {len: 0.2, body: 1.5, hi: 5600, lo: 260, th: 1.7, f: 132, rev: 1.2},
    ret: 6,
    shk: 0.3,
    fs: 0.3
  },
  {
    name: 'Canon scié C-2',
    make: gC2,
    brk: 1,
    nc: 1,
    pel: 12,
    rpm: 320,
    dmg: 15,
    hs: 1.4,
    vel: 360,
    mag: 2,
    res: 24,
    ads: 0.15,
    zoom: 1.12,
    hip: [0.1, -0.12, -0.4],
    spr: [4.2, 3.6],
    bloom: [0, 0],
    kz: 0.12,
    kr: 0.24,
    ky: 0.06,
    rec: () => [3.6, rnd(-1, 1)],
    rt: [2, 2],
    snd: {len: 0.24, body: 1.8, hi: 4200, lo: 200, th: 2, f: 112, rev: 1.5},
    ret: 6,
    shk: 0.45,
    fs: 0.46
  },
  {
    name: 'Fusil compact BP-5',
    make: gBP,
    raf: 3,
    rpm: 1050,
    dmg: 26,
    hs: 2.1,
    vel: 660,
    mag: 25,
    res: 150,
    ads: 0.18,
    zoom: 1.25,
    hip: [0.12, -0.16, -0.36],
    spr: [1.6, 0.05],
    bloom: [0.2, 0.03],
    kz: 0.03,
    kr: 0.032,
    ky: 0.012,
    rec: n => [[0.62, 0.5, 0.42][n % 3], 0.12 * sr()],
    rt: [2.2, 2.75],
    snd: {len: 0.12, body: 1.2, hi: 6400, lo: 440, th: 1.3, f: 178, rev: 0.8},
    ret: 10,
    shk: 0.12,
    fs: 0.22
  },
  {
    name: 'Mini-PM V-10',
    make: gVX,
    rpm: 1200,
    auto: 1,
    dmg: 16,
    hs: 1.7,
    vel: 360,
    mag: 30,
    res: 180,
    ads: 0.12,
    zoom: 1.15,
    hip: [0.105, -0.125, -0.42],
    spr: [1.7, 0.3],
    bloom: [0.2, 0.1],
    kz: 0.02,
    kr: 0.034,
    ky: 0.02,
    rec: n => [n < 4 ? 0.42 : 0.34, 0.3 * sin(n * 1.1) + 0.16 * sr()],
    rt: [1.5, 1.9],
    snd: {len: 0.08, body: 0.95, hi: 7400, lo: 700, th: 0.9, f: 214, rev: 0.45},
    ret: 9,
    shk: 0.1,
    fs: 0.17
  },
  {
    name: 'Carabine à levier W-94',
    make: gLev,
    rpm: 104,
    bolt: 1,
    pump: 1,
    lev: 1,
    nc: 1,
    dmg: 62,
    hs: 2.4,
    vel: 600,
    mag: 8,
    res: 48,
    ads: 0.17,
    zoom: 1.25,
    hip: [0.12, -0.13, -0.42],
    spr: [2, 0.03],
    bloom: [0, 0],
    kz: 0.06,
    kr: 0.085,
    ky: 0.02,
    rec: () => [1.9, rnd(-0.35, 0.35)],
    rt: [2.4, 2.7],
    snd: {len: 0.18, body: 1.4, hi: 5400, lo: 240, th: 1.6, f: 136, rev: 1.3},
    ret: 7,
    shk: 0.24,
    fs: 0.28
  },
  {
    name: 'Fusil lourd H-50',
    make: gH50,
    gros: 1,
    rpm: 70,
    cal: 1,
    dmg: 135,
    hs: 2,
    vel: 860,
    mag: 5,
    res: 15,
    ads: 0.36,
    zoom: 1.15,
    hip: [0.145, -0.17, -0.4],
    spr: [5.5, 0],
    bloom: [0, 0],
    kz: 0.15,
    kr: 0.16,
    ky: 0.04,
    rec: () => [4.2, rnd(-0.8, 0.8)],
    rt: [3.6, 4.3],
    snd: {len: 0.28, body: 1.9, hi: 4400, lo: 150, th: 2.1, f: 96, rev: 2},
    ret: 4,
    shk: 0.6,
    fs: 0.6
  },
  {
    name: 'Fusil à tambour S-12',
    make: gS12,
    pel: 8,
    rpm: 230,
    dmg: 12,
    hs: 1.4,
    vel: 390,
    mag: 10,
    res: 40,
    ads: 0.24,
    zoom: 1.2,
    hip: [0.125, -0.145, -0.41],
    spr: [3.4, 2.6],
    bloom: [0.3, 0.2],
    kz: 0.075,
    kr: 0.1,
    ky: 0.035,
    rec: () => [2, rnd(-0.6, 0.6)],
    rt: [2.7, 3.3],
    snd: {len: 0.19, body: 1.5, hi: 4700, lo: 250, th: 1.6, f: 146, rev: 1.1},
    ret: 7,
    shk: 0.29,
    fs: 0.34
  },
  {
    name: 'Pistolet lourd D-50',
    make: gD50,
    pis: 1,
    rpm: 230,
    dmg: 58,
    hs: 2.2,
    vel: 440,
    mag: 7,
    res: 35,
    ads: 0.16,
    zoom: 1.25,
    hip: [0.098, -0.12, -0.44],
    spr: [1.6, 0.07],
    bloom: [0.7, 0.18],
    kz: 0.045,
    kr: 0.2,
    ky: 0.03,
    rec: () => [1.9, rnd(-0.5, 0.5)],
    rt: [1.7, 2.1],
    snd: {len: 0.18, body: 1.45, hi: 5800, lo: 280, th: 1.6, f: 140, rev: 1.1},
    ret: 7,
    shk: 0.26,
    fs: 0.28
  },
  {
    name: 'Mains nues',
    make: gFists,
    melee: 1,
    rpm: 125,
    dmg: 34,
    hs: 1.5,
    vel: 1,
    mag: 1,
    res: 0,
    ads: 0.2,
    zoom: 1,
    hip: [0, -0.17, -0.44],
    spr: [0.4, 0.4],
    bloom: [0, 0],
    kz: 0,
    kr: 0,
    ky: 0,
    rec: () => [0, 0],
    rt: [1, 1],
    snd: {},
    ret: 9,
    shk: 0.05,
    fs: 0.1
  }
];
// les mains nues ferment la liste
const FIST = W.length - 1;
const rig = new T.Group();
vs.add(rig);
// arêtes franches et couleurs propres à l'arme n° i, sauf pour les mains
function finir(g, i) {
  g.traverse(o => {
    if (!o.isMesh || o.geometry.type !== 'BufferGeometry') return;
    for (let q = o; q; q = q.parent) if (q === g.L || q === g.R) return;
    plis(o.geometry, 36);
    o.material = teinte(o.material, i);
  });
}
// couleurs de chaque arme : [métal, sombre, poignée, garniture]
const TEINTES = [
  ['#535b64', '#2a2d33', '#3b4047', '#85734f'],
  ['#50565e', '#282b31', '#3a3f46', '#5a6046'],
  ['#727a82', '#2a2d33', '#383d44', '#75593f'],
  ['#565d66', '#2a2d33', '#3a3f46', '#6e4a33'],
  ['#5d646d', '#2b2e35', '#41464e', '#6b4438'],
  ['#4f555e', '#292c32', '#3a3f46', '#734831'],
  ['#535a62', '#282b31', '#3a3f46', '#5c6347'],
  ['#626a73', '#2c2f36', '#40464e', '#8f8871'],
  ['#43484f', '#272a30', '#363b42', '#684330'],
  ['#878e96', '#33373f', '#3a3f46', '#6a4231'],
  ['#5e6771', '#2b2e35', '#3a3f46', '#6d4530'],
  ['#525961', '#292c32', '#59624a', '#6d7558'],
  ['#474d56', '#292c32', '#383d44', '#85734f'],
  ['#6a7078', '#2c2f36', '#3f444b', '#734831'],
  ['#5a5f66', '#2a2d33', '#3a3f46', '#8a7a58'],
  ['#4d535b', '#292c32', '#3c4148', '#6b4438'],
  ['#6a7078', '#30343b', '#444a52', '#734831']
];
const ACC = {
    w: '#734831',
    s: '#858c94',
    b: '#465161',
    o: '#5d6347',
    g: '#8f8871',
    mg: '#5e3a2a',
    fr: '#a34a38',
    nk: '#a7aeb5',
    sa: '#94835d'
  },
  TM = new Map();
function teinte(m, i) {
  const t = TEINTES[i],
    k = [gm, dk, py, tn].indexOf(m);
  let c = k >= 0 && t ? t[k] : null;
  if (!c) for (const q in AM) if (AM[q] === m) c = ACC[q];
  if (!c && m === br) c = '#a8874a';
  if (!c) return m;
  const id = c + m.roughness;
  if (!TM.has(id)) TM.set(id, S(c, max(0.5, m.roughness), 0.05));
  return TM.get(id);
}
// arme au sol ou tenue par un bot : une seule pièce peinte aux sommets, au lieu d'une dizaine
function fondre(modele, m) {
  const P = [],
    N = [],
    K = [],
    n3 = new T.Matrix3(),
    v = V();
  modele.updateMatrixWorld(true);
  modele.traverse(o => {
    if (!o.isMesh) return;
    const {position: p, normal: n} = o.geometry.attributes,
      ix = o.geometry.index,
      c = o.material.color;
    n3.getNormalMatrix(o.matrixWorld);
    for (let i = 0, l = ix ? ix.count : p.count; i < l; i++) {
      const j = ix ? ix.getX(i) : i;
      v.fromBufferAttribute(p, j).applyMatrix4(o.matrixWorld);
      P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, j).applyMatrix3(n3).normalize();
      N.push(v.x, v.y, v.z);
      K.push(c.r, c.g, c.b);
    }
  });
  const o = new T.Mesh(geom(P, N, K), m),
    g = new T.Group();
  o.castShadow = true;
  return g.add(o);
}
// organes de visée : deux plots carrés et une perle vive. [recul du cran, perle, écart, rayon du plot, rayon de la perle, base]
const perleM = new T.MeshBasicMaterial({color: C('#f07a3a'), toneMapped: false});
const MIRE = {
  0: [0.03, -0.455, 0.0092, 0.0034, 0.0036, 0.079],
  1: [0.03, -0.8, 0.0095, 0.0036, 0.0046, 0.05],
  7: [0.03, -0.52, 0.0092, 0.0034, 0.0038, 0.0745],
  8: [0.02, -0.5, 0.0092, 0.0034, 0.004, 0.053],
  2: [0.018, -0.148, 0.0088, 0.0033, 0.0026, 0.04],
  3: [0.02, -0.64, 0.0095, 0.0036, 0.0046, 0.046],
  4: [0, -0.31, 0, 0, 0.0034, 0.05],
  5: [-0.17, -0.59, 0.0098, 0.0038, 0.004, 0.05],
  6: [0.025, -0.62, 0.0105, 0.004, 0.0046, 0.07],
  9: [0.004, -0.236, 0.0088, 0.0033, 0.003, 0.044],
  10: [-0.035, -0.42, 0.0098, 0.0036, 0.0042, 0.04],
  11: [0.045, -0.165, 0.0095, 0.0036, 0.0038, 0.125],
  12: [0.045, -0.125, 0.0092, 0.0034, 0.0032, 0.055],
  13: [-0.13, -0.625, 0.0098, 0.0036, 0.0044, 0.048],
  14: [0.03, -0.49, 0.0098, 0.0038, 0.0044, 0.078],
  15: [-0.0, -0.62, 0.0105, 0.004, 0.0046, 0.064],
  16: [0.034, -0.178, 0.0088, 0.0033, 0.0029, 0.06]
};
function mire(g, i) {
  const m = MIRE[i];
  if (!m) return;
  const [zr, zf, e, r, p, b] = m,
    k = new Mk(),
    y = g.sy,
    dk_ = teinte(dk, i),
    h = max(0.003, y + 0.0012 - b),
    ht = max(0.012, y - p - b - 0.004);
  if (e) for (const s of [-1, 1]) k.add(new T.BoxGeometry(r * 1.75, h, r * 2.6), dk_, s * e, b + h / 2, zr);
  k.add(new T.BoxGeometry(p * 1.7, p * 1.7, p * 1.7), perleM, 0, y - 0.0008, zf).add(
    new T.BoxGeometry(p * 0.9, ht, p * 1.3),
    dk_,
    0,
    y - 0.0008 - p * 0.85 - ht / 2,
    zf
  );
  const o = k.out();
  o.userData.mire = 1;
  // tout ce qui disparaît quand on monte un viseur
  g.fer = g.fer || new T.Group();
  g.fer.add(o);
  g.add(g.fer);
  // le chien du revolver s'abaisse pour dégager le cran
  if (i === 9) for (const c of g.bolt.children) c.geometry.translate(0, -0.012, 0.004);
}
// trait d'encre autour de l'arme tenue en main, un par groupe mobile
function encrer(g) {
  const nu = [HOLO, dotM, perleM],
    f = o => {
      const l = [];
      for (const c of [...o.children]) {
        if (c.userData.mire || c.userData.nu || nu.includes(c.material)) continue;
        if (c.isMesh) l.push(c);
        else if (c.children.length && c.visible) f(c);
      }
      if (!l.length) return;
      const m = contour(l);
      m.userData.ct = 1;
      o.add(m);
    };
  f(g);
}
W.forEach((w, i) => {
  const g = (w.g = w.make());
  if (!w.melee) {
    finir(g, i);
    mire(g, i);
    // le même modèle sans les mains, pour le sol, les bots et les vignettes
    w.mod = g.clone();
    for (const o of [g.L, g.R].map(o => w.mod.children[g.children.indexOf(o)])) w.mod.remove(o);
    w.mod.traverse(o => {
      if (o.isMesh) o.castShadow = true;
    });
  }
  encrer(g);
  g.visible = false;
  rig.add(g);
  w.fl = fl();
  w.fl.position.copy(g.mz);
  g.add(w.fl);
  w.L0 = g.L.position.clone();
  w.R0 = g.R.position.clone();
  w.M0 = g.mag.position.clone();
});
class Sp {
  constructor(k, d) {
    this.k = k;
    this.d = d;
    this.x = this.v = 0;
  }
  up(dt, t = 0) {
    const n = Math.ceil(dt * 240),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += ((t - this.x) * this.k - this.v * this.d) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}
const sp = {
  z: new Sp(420, 24),
  rx: new Sp(340, 21),
  ry: new Sp(300, 19),
  rz: new Sp(260, 15),
  sx: new Sp(130, 17),
  sy: new Sp(130, 17),
  dip: new Sp(150, 16),
  cz: new Sp(210, 15),
  lean: new Sp(70, 14)
};
const tr = (p, k) => {
  if (p <= k[0][0]) return k[0].slice(1);
  for (let i = 1; i < k.length; i++)
    if (p <= k[i][0]) {
      const a = k[i - 1],
        b = k[i],
        t = ss((p - a[0]) / (b[0] - a[0]));
      return a.slice(1).map((v, j) => lerp(v, b[j + 1], t));
    }
  return k[k.length - 1].slice(1);
};
