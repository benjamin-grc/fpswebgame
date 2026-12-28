/* ---------- l'atelier des armes : des pièces découpées de profil, aux arêtes cassées ---------- */
// Tout est en millimètres ici. Un profil se lit de côté : une liste de points [z, y], le canon vers les z négatifs.
// l : contour ; w : épaisseur ; c : largeur de l'arête cassée ; trous : contours percés de part en part
function profil(l, w, c = 1.6, trous = []) {
  const P = [],
    U = [],
    h = w / 2,
    aire = q => q.reduce((s, [z, y], i) => (([a, b]) => s + z * b - a * y)(q[(i + 1) % q.length]), 0),
    sens = (q, s) => (aire(q) * s < 0 ? [...q].reverse() : q),
    // chaque point rentre dans la matière, le long de la bissectrice de son angle
    rentre = q =>
      q.map((p, i) => {
        const a = q[(i + q.length - 1) % q.length],
          b = q[(i + 1) % q.length],
          u = [p[0] - a[0], p[1] - a[1]],
          v = [b[0] - p[0], b[1] - p[1]],
          lu = hypot(...u) || 1,
          lv = hypot(...v) || 1,
          n = [-u[1] / lu - v[1] / lv, u[0] / lu + v[0] / lv],
          k = c / max(0.35, (n[0] ** 2 + n[1] ** 2) / 2);
        return [p[0] + n[0] * k, p[1] + n[1] * k];
      }),
    bords = [sens(l, 1), ...trous.map(t => sens(t, -1))],
    dedans = bords.map(rentre),
    pt = (x, [z, y], u) => {
      P.push(x / 1e3, y / 1e3, z / 1e3);
      U.push(u);
    },
    tri = (A, B, D, o, u) => {
      // o : de quel côté regarde la face
      const q = [A, B, D].map(([x, [z, y]]) => [x, y, z]),
        a = q[1].map((v, i) => v - q[0][i]),
        b = q[2].map((v, i) => v - q[0][i]),
        s = (a[1] * b[2] - a[2] * b[1]) * o[0] + (a[2] * b[0] - a[0] * b[2]) * o[1] + (a[0] * b[1] - a[1] * b[0]) * o[2];
      for (const e of s >= 0 ? [A, B, D] : [A, D, B]) pt(e[0], e[1], u);
    },
    quad = (A, B, D, E, o, u) => {
      tri(A, B, D, o, u);
      tri(A, D, E, o, u);
    };
  // les deux flancs, découpés en tranches entre deux points qui se suivent : les trous ne posent alors aucun problème
  const cotes = dedans.flatMap(q => q.map((p, i) => [p, q[(i + 1) % q.length]])),
    zs = [...new Set(dedans.flat().map(p => Math.round(p[0] * 1e3) / 1e3))].sort((a, b) => a - b);
  for (let i = 1; i < zs.length; i++) {
    const a = zs[i - 1],
      b = zs[i],
      m = (a + b) / 2,
      en = ([p, q], z) => p[1] + (q[1] - p[1]) * clamp((z - p[0]) / (q[0] - p[0]), 0, 1),
      l = cotes.filter(([p, q]) => min(p[0], q[0]) < m && max(p[0], q[0]) > m).sort((u, v) => en(u, m) - en(v, m));
    for (let k = 0; k + 1 < l.length; k += 2)
      for (const s of [-1, 1])
        quad(
          [s * h, [a, en(l[k], a)]],
          [s * h, [b, en(l[k], b)]],
          [s * h, [b, en(l[k + 1], b)]],
          [s * h, [a, en(l[k + 1], a)]],
          [s, 0, 0],
          0
        );
  }
  // la tranche, et les deux arêtes cassées
  bords.forEach((q, j) =>
    q.forEach((p, i) => {
      const n = (i + 1) % q.length,
        b = q[n],
        a = dedans[j][i],
        e = dedans[j][n],
        o = [0, -(b[0] - p[0]), b[1] - p[1]];
      quad([c - h, p], [c - h, b], [h - c, b], [h - c, p], o, 0);
      for (const s of [-1, 1]) quad([s * (h - c), p], [s * (h - c), b], [s * h, e], [s * h, a], [s * hypot(o[1], o[2]), o[1], o[2]], 1);
    })
  );
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(P.length), 3));
  g.setAttribute('us', new T.Float32BufferAttribute(U, 1));
  return g;
}
// pièce tournée : liste de [rayon, z], dans un sens ou dans l'autre ; n pans
function tourne(l, n = 14) {
  if (l[0][1] > l[l.length - 1][1]) l = [...l].reverse();
  const g = new T.LatheGeometry(
    l.map(([r, z]) => new T.Vector2(max(1e-5, r / 1e3), z / 1e3)),
    n
  );
  g.rotateY(PI / n);
  g.rotateX(PI / 2);
  return g;
}
// arc : bande courbe, pour les chargeurs. Part de (z, y), descend de lg en s'avançant ; ep : épaisseur, k : courbure en radians
function arc(z, y, lg, ep, k, a0 = 0, n = 7) {
  const av = [],
    ar = [];
  let u = z,
    v = y;
  for (let i = 0; i <= n; i++) {
    const a = a0 + (k * i) / n,
      nz = cos(a),
      ny = -sin(a);
    av.push([u - (nz * ep) / 2, v - (ny * ep) / 2]);
    ar.push([u + (nz * ep) / 2, v + (ny * ep) / 2]);
    if (i === n) break;
    u -= (sin(a) * lg) / n;
    v -= (cos(a) * lg) / n;
  }
  return {bord: [...av, ...ar.reverse()], bout: [u, v, a0 + k]};
}
class Forge {
  constructor() {
    this.g = new T.Group();
    this.k = new Mk();
  }
  // profil ; x : décalage de côté
  p(m, l, w, c, trous, x = 0) {
    this.k.add(profil(l, w, c, trous), m, x / 1e3);
    return this;
  }
  // bloc : largeur, hauteur, longueur, puis position et angles
  b(m, w, h, d, x, y, z, rx, ry, rz) {
    this.k.add(bloc(w / 1e3, h / 1e3, d / 1e3), m, x / 1e3, y / 1e3, z / 1e3, rx, ry, rz);
    return this;
  }
  // tube plein le long du canon, de z0 à z1 ; r1 : rayon à l'autre bout
  t(m, r, z0, z1, y, r1 = r, x = 0, n = 14) {
    const c = min(r, r1, abs(z1 - z0)) * 0.16;
    this.k.add(
      tourne(
        [
          [0, z0],
          [r - c, z0],
          [r, z0 + Math.sign(z1 - z0) * c],
          [r1, z1 - Math.sign(z1 - z0) * c],
          [r1 - c, z1],
          [0, z1]
        ],
        n
      ),
      m,
      x / 1e3,
      y / 1e3
    );
    return this;
  }
  // axe ou vis en travers de l'arme, qui affleure des deux côtés
  a(m, r, w, y, z, x = 0, n = 10) {
    this.k.add(
      tourne(
        [
          [0, -w / 2],
          [r * 0.8, -w / 2],
          [r, -w / 2 + r * 0.2],
          [r, w / 2 - r * 0.2],
          [r * 0.8, w / 2],
          [0, w / 2]
        ],
        n
      ),
      m,
      x / 1e3,
      y / 1e3,
      z / 1e3,
      0,
      PI / 2
    );
    return this;
  }
  // rail à crans, le dessus à la hauteur y
  rail(m, z0, z1, y, w = 21) {
    this.b(m, w * 0.62, 7, z0 - z1, 0, y - 8, (z0 + z1) / 2);
    const n = Math.round((z0 - z1) / 15);
    for (let i = 0; i < n; i++)
      this.p(
        m,
        [
          [z0 - 2 - i * 15, y - 5.4],
          [z0 - 2 - i * 15, y],
          [z0 - 11.5 - i * 15, y],
          [z0 - 11.5 - i * 15, y - 5.4]
        ],
        w,
        1.3
      );
    return this.b(m, w * 0.84, 2.2, z0 - z1, 0, y - 5, (z0 + z1) / 2);
  }
  // pontet et queue de détente ; z, y : le haut, à l'arrière
  pontet(m, d, z, y, l = 66, h = 32, w = 11) {
    return this.p(
      m,
      [
        [z, y],
        [z - l, y],
        [z - l, y - h + 9],
        [z - l + 9, y - h],
        [z - 12, y - h],
        [z, y - h + 10]
      ],
      w,
      1.4,
      [
        [
          [z - 5, y - 3],
          [z - l + 4.5, y - 3],
          [z - l + 4.5, y - h + 11],
          [z - l + 11, y - h + 4.5],
          [z - 14, y - h + 4.5],
          [z - 5, y - h + 12]
        ]
      ]
    ).p(
      d,
      [
        [z - l * 0.36, y + 2],
        [z - l * 0.52, y + 2],
        [z - l * 0.56, y - h * 0.42],
        [z - l * 0.5, y - h * 0.8],
        [z - l * 0.43, y - h * 0.8],
        [z - l * 0.45, y - h * 0.4]
      ],
      6.5,
      1.1
    );
  }
  // poignée pistolet : z : son axe à mi-hauteur ; y : le haut ; h : hauteur ; a : pente
  poignee(m, z, y, h = 100, a = 0.32, w = 32, plaque = null) {
    const q = l => l.map(([u, v]) => [z + u + tan(a) * (v - h / 2), y - v]);
    this.p(
      m,
      q([
        [-20, 0],
        [22, -4],
        [25, 14],
        [19, 34],
        [21, h * 0.7],
        [24, h - 6],
        [18, h],
        [-20, h + 2],
        [-23, h - 6],
        [-18, h * 0.74],
        [-22, h * 0.6],
        [-17, h * 0.44],
        [-21, h * 0.3],
        [-17, 14]
      ]),
      w,
      5
    );
    // plaquettes quadrillées
    const n = plaque || m;
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++)
        this.p(
          n,
          q([
            [-11, 20 + i * h * 0.135],
            [12, 18 + i * h * 0.135],
            [12, 18 + i * h * 0.135 + h * 0.085],
            [-11, 20 + i * h * 0.135 + h * 0.085]
          ]),
          3,
          1,
          [],
          s * (w / 2 - 0.4)
        );
    return this;
  }
  fini() {
    this.g.add(...this.k.out().children);
    return this.g;
  }
}
// un chargeur courbe, nervuré, avec sa semelle et la première balle ; l'origine en haut, au centre
function chargeurDe(m, s, lg, ep, k, w = 24, a0 = 0, balle = 1, y0 = 6) {
  const f = new Forge(),
    q = arc(0, y0, lg, ep, k, a0),
    n = q.bord.length / 2,
    [u, v, a] = q.bout;
  f.p(m, q.bord, w, 2);
  // nervures le long du dos et du ventre
  const mil = (i, t) => {
    const A = q.bord[i],
      B = q.bord[2 * n - 1 - i];
    return [lerp(A[0], B[0], t), lerp(A[1], B[1], t)];
  };
  for (const [t0, t1] of [
    [0.1, 0.26],
    [0.42, 0.58],
    [0.74, 0.9]
  ]) {
    const l = [];
    for (let i = 2; i < n; i++) l.push(mil(i, t0));
    for (let i = n - 1; i > 1; i--) l.push(mil(i, t1));
    f.p(m, l, w + 2.6, 1.2);
  }
  const c = cos(a),
    d = sin(a),
    r = (x, y) => [u + x * c - y * d, v - x * d - y * c];
  f.p(s, [r(-ep / 2 - 2.5, -3), r(ep / 2 + 3, -3), r(ep / 2 + 3, 5.5), r(ep / 2 - 3, 8), r(-ep / 2 - 2.5, 6)], w + 5, 1.8);
  if (balle) f.t(br, 5.2, ep * 0.36, -ep * 0.12, y0 + 3.5).t(br, 4.4, -ep * 0.12, -ep * 0.4, y0 + 3.5, 1.6);
  return f.fini();
}
