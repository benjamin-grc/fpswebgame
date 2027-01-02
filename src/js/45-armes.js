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
    if (!this.m.has(m)) this.m.set(m, {p: [], n: [], c: [], u: []});
    const q = this.m.get(m),
      P = g.attributes.position.array,
      N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i++) {
      q.p.push(P[i]);
      q.n.push(N[i]);
    }
    if (c) for (let i = 0; i < P.length / 3; i++) q.c.push(c.r, c.g, c.b);
    // les arêtes cassées, que l'usure éclaircit
    const u = g.attributes.us;
    for (let i = 0; i < P.length / 3; i++) q.u.push(u ? u.getX(i) : 0);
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
    if (q.u && q.u.some(v => v)) b.setAttribute('us', new T.Float32BufferAttribute(q.u, 1));
    return b;
  }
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
    U = [],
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
      U.push(us, us, us);
    },
    qd = (A, B, D, E, u) => {
      us = u;
      tri(A, B, D);
      tri(A, D, E);
    };
  let us = 0;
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
      qd(pt(k, S_(e, -1, -1)), pt(k, S_(e, 1, -1)), pt(k, S_(e, 1, 1)), pt(k, S_(e, -1, 1)), 0);
      for (const f of [-1, 1]) qd(pt(u, S_(-1, e, f)), pt(u, S_(1, e, f)), pt(v, S_(1, e, f)), pt(v, S_(-1, e, f)), 1);
    }
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(pt(0, [x, y, z]), pt(1, [x, y, z]), pt(2, [x, y, z]));
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(P.length), 3));
  g.setAttribute('us', new T.Float32BufferAttribute(U, 1));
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
// genre : 'metal' brossé, 'poly' grenu, 'bois' veiné
const S = (c, r, m, genre = m > 0.2 ? 'metal' : 'poly') => {
  const q = brut(new T.MeshStandardMaterial({color: C(c), roughness: r, metalness: m, envMapIntensity: 1.1}), genre);
  q.userData.genre = genre;
  return q;
};
const gm = S('#3a3f42', 0.42, 0.75),
  dk = S('#1d2022', 0.55, 0.5),
  py = S('#2b2e2f', 0.72, 0.05),
  tn = S('#a08a64', 0.62, 0.08),
  br = S('#d8a648', 0.28, 0.9);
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
  // un anneau fin, quatre repères et un point
  map: tex(256, g => {
    g.clearRect(0, 0, 256, 256);
    g.strokeStyle = g.fillStyle = '#a80d06'; // linéaire : rouge sourd à l’écran
    g.lineWidth = 13;
    g.beginPath();
    g.arc(128, 128, 92, 0, 7);
    g.stroke();
    for (let i = 0; i < 4; i++) {
      g.save();
      g.translate(128, 128);
      g.rotate((i * PI) / 2);
      g.fillRect(-6.5, 92, 13, 26);
      g.restore();
    }
    g.beginPath();
    g.arc(128, 128, 15, 0, 7);
    g.fill();
  })
});
// rh, lh : où se tiennent les mains droite et gauche ; elles-mêmes sont dans 452-mains.js
function arms(g, rh, lh) {
  g.R = new T.Group();
  g.L = new T.Group();
  g.R.position.set(...rh);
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
// le couteau : le modèle dépend du skin (447-lames.js), vetir() l'échange
function gCouteau() {
  const g = new T.Group();
  g.mag = new T.Group();
  g.bolt = new T.Group();
  g.lame = new T.Group();
  g.lame.add(couteau('').clone());
  g.add(g.mag, g.bolt, g.lame);
  arms(g, [0, 0, 0], [-0.2, -0.05, 0.02]);
  g.mz = V(0, 0, -0.2);
  g.ej = V();
  g.sy = 0;
  g.sz = -0.42;
  return g;
}
const RAR = [
  {n: 'commun', c: '#d5dcdc'},
  {n: 'rare', c: '#7fb0d2'},
  {n: 'épique', c: '#e0a040'}
];
// ajouter une arme : une fiche ici, avant le couteau, puis une ligne à la même place dans TEINTES et MIRE (plus bas), SHOTS (12),
// MONT (455), RL (47), BW (60), AMMO, RANK, LOOTW (72), et les repères des mains (755, tout en bas)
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
    kz: 0.034,
    kr: 0.036,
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
    kz: 0.1,
    kr: 0.12,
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
    kz: 0.03,
    kr: 0.13,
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
    kz: 0.085,
    kr: 0.13,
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
    kz: 0.022,
    kr: 0.03,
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
    kz: 0.048,
    kr: 0.052,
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
    kz: 0.04,
    kr: 0.03,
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
    kz: 0.065,
    kr: 0.07,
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
    kz: 0.018,
    kr: 0.016,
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
    kz: 0.05,
    kr: 0.26,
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
    kz: 0.12,
    kr: 0.24,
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
    kz: 0.03,
    kr: 0.032,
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
    kz: 0.02,
    kr: 0.034,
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
    kz: 0.06,
    kr: 0.085,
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
    kz: 0.15,
    kr: 0.16,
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
    kz: 0.075,
    kr: 0.1,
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
    kz: 0.045,
    kr: 0.2,
    rec: () => [1.9, rnd(-0.5, 0.5)],
    rt: [1.7, 2.1],
    snd: {len: 0.18, body: 1.45, hi: 5800, lo: 280, th: 1.6, f: 140, rev: 1.1},
    ret: 7,
    shk: 0.26,
    fs: 0.28
  },
  {
    // toujours sur soi. Un coup suffit, mais il faut être tout près ; vite : on court plus vite avec lui qu'avec n'importe quelle arme
    name: 'Couteau',
    make: gCouteau,
    melee: 1,
    vite: 1.16,
    rpm: 92,
    dmg: 250,
    hs: 1,
    vel: 1,
    mag: 1,
    res: 0,
    ads: 0.2,
    zoom: 1,
    hip: [0.165, -0.165, -0.43],
    kz: 0,
    kr: 0,
    rec: () => [0, 0],
    rt: [1, 1],
    snd: {},
    ret: 9,
    shk: 0.05,
    fs: 0.1
  }
];
// le couteau ferme la liste
const FIST = W.length - 1;
const rig = new T.Group();
vs.add(rig);
// arêtes franches et couleurs propres à l'arme n° i
function finir(g, i) {
  g.traverse(o => {
    if (!o.isMesh || o.geometry.type !== 'BufferGeometry') return;
    for (let q = o; q; q = q.parent) if (q === g.L || q === g.R) return;
    plis(o.geometry, 36);
    // de quelle matière est la pièce, pour pouvoir la peindre (456-skins.js)
    if (i !== FIST) o.userData.ro = sorteMat(o.material);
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
    gv: '#6d5128',
    ca: '#a34a38',
    mg: '#5e3a2a',
    fr: '#a34a38',
    nk: '#a7aeb5',
    sa: '#94835d'
  },
  TM = new Map();
// les matières d'une arme, par leur nom : gm métal, dk sombre, py poignée, tn garniture, br laiton, ou l'une de celles d'AM
const MATS = {gm, dk, py, tn, br},
  sorteMat = m => Object.keys(MATS).find(k => MATS[k] === m) || Object.keys(AM).find(k => AM[k] === m) || '';
function teinte(m, i) {
  const t = TEINTES[i],
    k = [gm, dk, py, tn].indexOf(m);
  let c = k >= 0 && t ? t[k] : null;
  if (!c) for (const q in AM) if (AM[q] === m) c = ACC[q];
  if (!c && m === br) c = '#a8874a';
  if (!c) return m;
  const ge = m.userData.genre || 'metal',
    id = c + m.roughness + ge;
  if (!TM.has(id)) TM.set(id, S(c, m.roughness, ge === 'metal' ? 0.6 : 0.03, ge));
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
    const {position: p, normal: n, us} = o.geometry.attributes,
      ix = o.geometry.index,
      c = o.material.color;
    n3.getNormalMatrix(o.matrixWorld);
    for (let i = 0, l = ix ? ix.count : p.count; i < l; i++) {
      const j = ix ? ix.getX(i) : i;
      v.fromBufferAttribute(p, j).applyMatrix4(o.matrixWorld);
      P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, j).applyMatrix3(n3).normalize();
      N.push(v.x, v.y, v.z);
      const e = 1 + (us ? us.getX(j) * 0.35 : 0);
      K.push(c.r * e, c.g * e, c.b * e);
    }
  });
  const o = new T.Mesh(souder(geom(P, N, K)), m),
    g = new T.Group();
  o.castShadow = true;
  return g.add(o);
}
// organes de visée, fins : t : œilleton (o), grand anneau (f), cran (c) ou cran de pistolet à deux points clairs (p) ;
// ar, av : recul du cran et du guidon ; b : là où ils sont posés ; an : anneau fin autour du guidon ; l : perle de laiton
const perleM = new T.MeshBasicMaterial({color: C('#f5793b'), toneMapped: false}),
  laitonM = new T.MeshBasicMaterial({color: C('#f0bd62'), toneMapped: false}),
  ivoireM = new T.MeshBasicMaterial({color: C('#f1e9d4'), toneMapped: false});
const MIRE = {
  0: {t: 'o', ar: 0.03, av: -0.455, b: 0.079, an: 1},
  1: {t: 'c', ar: 0.03, av: -0.8, b: 0.05, an: 1},
  7: {t: 'o', ar: 0.03, av: -0.52, b: 0.0745, an: 1},
  8: {t: 'c', ar: 0.02, av: -0.5, b: 0.053},
  2: {t: 'p', ar: 0.018, av: -0.148, b: 0.04},
  3: {t: 'f', ar: 0.02, av: -0.64, b: 0.046, l: 1},
  4: {ar: 0, av: -0.31, b: 0.05},
  5: {t: 'c', ar: -0.17, av: -0.59, b: 0.05},
  6: {t: 'o', ar: 0.025, av: -0.62, b: 0.07, an: 1},
  9: {t: 'p', ar: 0.004, av: -0.236, b: 0.044},
  10: {t: 'c', ar: -0.035, av: -0.42, b: 0.04, l: 1},
  11: {t: 'o', ar: 0.045, av: -0.165, b: 0.125},
  12: {t: 'p', ar: 0.045, av: -0.125, b: 0.055},
  13: {t: 'c', ar: -0.13, av: -0.625, b: 0.048, l: 1},
  14: {t: 'o', ar: 0.03, av: -0.49, b: 0.078, an: 1},
  15: {t: 'f', ar: 0, av: -0.62, b: 0.064},
  16: {t: 'p', ar: 0.034, av: -0.178, b: 0.06}
};
// plaque mince, dessinée de face (x, y en millimètres) ; e : épaisseur
function plaque(l, e) {
  const s = new T.Shape(l.map(([x, y]) => new T.Vector2(x / 1e3, y / 1e3)));
  return new T.ExtrudeGeometry(s, {depth: e / 1e3, bevelEnabled: false}).translate(0, 0, -e / 2e3);
}
// un pied qui s'affine de bas en haut
const pied = (lb, lh, b, h, e) =>
  plaque(
    [
      [-lb / 2, b],
      [lb / 2, b],
      [lh / 2, h],
      [-lh / 2, h]
    ],
    e
  );
function mire(g, i) {
  const m = MIRE[i];
  if (!m) return;
  const k = new Mk(),
    dk_ = teinte(dk, i),
    y = g.sy * 1e3,
    b = m.b * 1e3,
    bille = (r, mt, x, h, z) => k.add(new T.SphereGeometry(r / 1e3, 12, 8), mt, x / 1e3, h / 1e3, z),
    // l'anneau et son pied
    anneau = (r, e, z, lb = 9) =>
      k
        .add(new T.TorusGeometry(r / 1e3, e / 1e3, 8, 40), dk_, 0, g.sy, z)
        .add(pied(lb, 2.4, b - 1, y - r, 2.6), dk_, 0, 0, z)
        .add(pied(lb + 2, lb, b - 1, min(b + 4, y - r), 7), dk_, 0, 0, z);
  if (m.t === 'o') anneau(5.9, 0.6, m.ar);
  else if (m.t === 'f') anneau(7.6, 0.7, m.ar, 11);
  else if (m.t) {
    // cran en U, le haut de la plaque juste sous la ligne de mire
    const pis = m.t === 'p',
      L = pis ? 8.6 : 7.2,
      n = pis ? 2.5 : 2.1,
      h = y - (pis ? 0.5 : 0.9),
      c = h - 2.6,
      u = [];
    for (let a = 0; a <= 8; a++) u.push([n * cos((a / 8) * PI), c - n * 0.55 * sin((a / 8) * PI)]);
    // haut perchée, la plaque tient sur un pied étroit
    const bas = max(b - 1, h - 6.4);
    if (bas > b) k.add(pied(9, 4.6, b - 1, bas + 0.5, 2.2), dk_, 0, 0, m.ar).add(pied(11, 9, b - 1, b + 3, 7), dk_, 0, 0, m.ar);
    k.add(
      plaque(
        [
          [0.8 - L, bas],
          [L - 0.8, bas],
          [L, bas + 0.8],
          [L, h - 0.8],
          [L - 0.8, h],
          [n, h],
          ...u,
          [-n, h],
          [0.8 - L, h],
          [-L, h - 0.8],
          [-L, bas + 0.8]
        ],
        2.4
      ),
      dk_,
      0,
      0,
      m.ar
    );
    if (pis) for (const x of [-1, 1]) bille(0.72, ivoireM, x * 5.1, c, m.ar + 0.0011);
  }
  // guidon : une lame et sa perle, que l'on pose sur la cible
  k.add(pied(4.2, 1.7, b - 1, y - 0.8, 4.5), dk_, 0, 0, m.av);
  bille(m.av < -0.3 ? 1.7 : 1.3, m.l ? laitonM : perleM, 0, y, m.av + 0.0012);
  if (m.an) k.add(new T.TorusGeometry(0.0092, 0.0007, 8, 40), dk_, 0, g.sy, m.av).add(pied(7, 2.6, b - 1, y - 9, 4.5), dk_, 0, 0, m.av);
  const o = k.out();
  o.userData.mire = 1;
  // sur le canon scié, la perle bascule avec les canons
  if (i === 10) {
    o.position.copy(g.mag.position).negate();
    g.mag.add((g.fer = new T.Group()));
    g.fer.add(o);
    return;
  }
  // tout ce qui disparaît quand on monte un viseur
  g.fer = g.fer || new T.Group();
  g.fer.add(o);
  g.add(g.fer);
  // le chien du revolver s'abaisse pour dégager le cran
  if (i === 9) for (const c of g.bolt.children) c.geometry.translate(0, -0.012, 0.004);
}
// trait d'encre autour de l'arme tenue en main, un par groupe mobile
function encrer(g) {
  const nu = [HOLO, dotM, perleM, laitonM, ivoireM],
    f = o => {
      const l = [];
      for (const c of [...o.children]) {
        if (c.userData.mire || c.userData.nu || (c.material && c.material.userData.nu) || nu.includes(c.material)) continue;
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
  } else w.mod = couteau('').clone();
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
