/* ---------- arbres et haies ---------- */
// le feuillage des arbres et des haies d'une carte ; leur place et leurs troncs sont posés avec le décor
function planter(M) {
  const h1_ = (x, z, k) => {
    const v = sin(x * 12.9898 + z * 78.233 + k * 37.7) * 43758.5453;
    return v - floor(v);
  };
  // une couleur de la palette, tirée d'après la position
  const col = (l, x, z) => C(l[floor(h1_(x, z, 1) ** 1.5 * l.length)]).multiplyScalar(0.92 + h1_(x, z, 2) * 0.16);
  // houppiers faits de grosses touffes sculptées, éclairés du bas vert sombre au sommet doré
  const houppier = (lobes, det, bas, haut) => {
    if (bas > 2) ((lobes = lobes.map(([x, y, z, r, e = 1]) => [x * 0.94, 2.35 + (y - 2.7) * 1.3, z * 0.94, r, e * 1.2])), (haut += 1));
    const P = [],
      N = [],
      K = [],
      a = V(),
      b = V(),
      c = V();
    lobes.forEach(([x, y, z, r, e = 1], q) => {
      const g = new T.IcosahedronGeometry(1, det),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        a.fromBufferAttribute(p, i).normalize();
        const k =
          1 +
          0.2 * (abs(sin(a.x * 3.3 + q * 1.7) * sin(a.y * 3.1 + q) * sin(a.z * 3.4 + q * 2.3)) ** 0.5 - 0.45) +
          0.05 * sin(a.x * 7 + q) * cos(a.z * 6 + a.y * 5);
        p.setXYZ(i, x + a.x * r * k, y + a.y * r * e * k, z + a.z * r * k);
      }
      const dans = v => lobes.some(([X, Y, Z, R_, E = 1], j) => j !== q && hypot(v.x - X, (v.y - Y) / E, v.z - Z) < R_ * 0.86);
      const f = [];
      for (let i = 0; i < p.count; i += 3) {
        a.fromBufferAttribute(p, i);
        b.fromBufferAttribute(p, i + 1);
        c.fromBufferAttribute(p, i + 2);
        if (dans(a) && dans(b) && dans(c)) continue;
        f.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      }
      const h = new T.BufferGeometry();
      h.setAttribute('position', new T.Float32BufferAttribute(f, 3));
      plis(h, 75);
      const n = h.attributes.normal;
      for (let i = 0; i < n.count; i++) {
        const X = f[i * 3],
          Y = f[i * 3 + 1],
          Z = f[i * 3 + 2],
          t = smooth(bas, haut, Y);
        a.set(X, (Y - (bas + haut) * 0.45) * 0.8, Z).normalize();
        b.fromBufferAttribute(n, i).multiplyScalar(0.72).addScaledVector(a, 0.36);
        b.y += 0.06;
        b.normalize();
        P.push(X, Y, Z);
        N.push(b.x, b.y, b.z);
        const v = 0.95 + (0.1 * ((q * 7) % 5)) / 4;
        K.push(lerp(0.42, 1.05, t) * v, lerp(0.52, 0.98, t) * v, lerp(0.6, 0.72, t) * v);
      }
    });
    // touffes : losanges pointus piqués sur la surface, éclairés comme le houppier
    if (det > 1) {
      let sd = 7;
      const al = () => (sd = (sd * 16807) % 2147483647) / 2147483647,
        cen = (bas + haut) * 0.45;
      for (let i = 0, n = 0; n < (bas > 2 ? 170 : lobes.length > 5 ? 120 : 50) && i < 1000; i++) {
        const q = lobes[floor(al() * lobes.length)],
          [x, y, z, r, e = 1] = q,
          u = al() * 6.283,
          w = al() * 1.7 - 0.85,
          h = sqrt(1 - w * w);
        a.set(cos(u) * h, w, sin(u) * h);
        const X = x + a.x * r * 1.02,
          Y = y + a.y * r * e * 1.02,
          Z = z + a.z * r * 1.02;
        if (lobes.some(o => o !== q && hypot(X - o[0], (Y - o[1]) / (o[4] || 1), Z - o[2]) < o[3] * 0.95)) continue;
        n++;
        const t = smooth(bas, haut, Y);
        b.set(X, (Y - cen) * 0.8, Z)
          .normalize()
          .multiplyScalar(0.6)
          .addScaledVector(a, 0.5);
        b.y += 0.06;
        b.normalize();
        for (let k = 0; k < 3; k++) {
          const l = (bas > 2 ? 0.36 : 0.24) * (0.7 + al() * 0.7),
            d = a
              .clone()
              .multiplyScalar(0.55)
              .add(V(al() - 0.5, al() * 0.7 - 0.45, al() - 0.5).multiplyScalar(1.3))
              .normalize(),
            o = d
              .clone()
              .cross(V(al() - 0.5, al() - 0.5, al() - 0.5))
              .normalize()
              .multiplyScalar(l * 0.34),
            v = 0.86 + al() * 0.3,
            P0 = [X, Y, Z],
            P1 = [X + d.x * l * 0.5 + o.x, Y + d.y * l * 0.5 + o.y, Z + d.z * l * 0.5 + o.z],
            P2 = [X + d.x * l, Y + d.y * l, Z + d.z * l],
            P3 = [X + d.x * l * 0.5 - o.x, Y + d.y * l * 0.5 - o.y, Z + d.z * l * 0.5 - o.z];
          for (const Q of [P0, P1, P2, P0, P2, P3]) {
            P.push(...Q);
            N.push(b.x, b.y, b.z);
            K.push(lerp(0.46, 1.12, t) * v, lerp(0.55, 1.02, t) * v, lerp(0.6, 0.72, t) * v);
          }
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(K, 3));
    return souder(g);
  };
  const fC = mat({vertexColors: true, side: T.DoubleSide}, 'feuille'),
    chene = [
      [0, 4.5, 0, 1.5, 0.95],
      [1.15, 3.8, 0.25, 1.05, 0.9],
      [0.3, 3.65, 1.1, 1.08, 0.9],
      [-1, 3.75, 0.75, 1.02, 0.9],
      [-1.1, 3.95, -0.55, 1.08, 0.9],
      [-0.05, 3.7, -1.15, 1.05, 0.9],
      [0.95, 4.1, -0.8, 1, 0.9],
      [0.5, 5.05, 0.35, 1.15, 0.95],
      [-0.5, 5.2, -0.2, 1.1, 0.95],
      [0.05, 6, -0.02, 0.95, 0.95]
    ],
    rond3 = [
      [0, 4.3, 0, 1.65, 0.92],
      [1.15, 3.7, 0.7, 1.05, 0.85],
      [-0.75, 3.65, 1.1, 1.05, 0.85],
      [-1.3, 3.8, -0.45, 1, 0.85],
      [0.35, 3.65, -1.35, 1.08, 0.85],
      [0.45, 5.3, -0.35, 1.15, 0.85],
      [-0.5, 5.15, 0.5, 1, 0.85]
    ],
    peup = [
      [0, 1.95, 0, 0.72],
      [0.12, 3.05, 0.08, 0.9, 1.05],
      [-0.1, 4.35, -0.06, 0.95, 1.05],
      [0.1, 5.6, 0.06, 0.88, 1.05],
      [-0.06, 6.8, 0, 0.74, 1.1],
      [0.03, 7.9, 0, 0.55, 1.15],
      [0, 8.8, 0, 0.34, 1.4]
    ],
    hai = [
      [-0.34, 0.5, 0.02, 0.55, 0.95],
      [0.34, 0.55, -0.04, 0.56, 0.95],
      [0, 0.66, 0.03, 0.5, 0.95]
    ];
  const palC = [
      ['#6f9a44', '#86a34c', '#587f45', '#a98a3e', '#9c6a3a'],
      ['#456f4c', '#557a48', '#3d6650']
    ],
    // chêne, arbre rond, peuplier : la forme détaillée de près, la même sans ses touffes de loin
    essences = [
      [chene, 2.7, 6.6],
      [rond3, 2.6, 6.3],
      [peup, 1.2, 9]
    ].map(([lobes, bas, haut]) => ({pres: houppier(lobes, 2, bas, haut), loin: houppier(lobes, 1, bas, haut), l: []}));
  M.tr.forEach((l, k) =>
    l.forEach(([x, z, s]) => {
      const e = s * (0.92 + h1_(x, z, 9) * 0.16);
      essences[k ? 2 : h1_(x, z, 10) < 0.5 ? 0 : 1].l.push([
        x,
        surface(x, z) - 0.1,
        z,
        e,
        s * 1.84 - e,
        e,
        h1_(x, z, 3) * 6.28,
        col(palC[k], x, z)
      ]);
    })
  );
  // au-delà de 85 m, un arbre sort de la zone des ombres
  for (const {pres, loin, l} of essences)
    new Lot(
      M,
      fC,
      [
        {geo: pres, max: 42},
        {geo: loin, max: 85},
        {geo: loin, ombre: false}
      ],
      l
    );
  const haie = houppier(hai, 1, 0, 1.1);
  new Lot(
    M,
    fC,
    [
      {geo: houppier(hai, 2, 0, 1.1), max: 26},
      {geo: haie, max: 70},
      {geo: haie, ombre: false}
    ],
    M.haies.map(([x, z, h]) => [
      x,
      surface(x, z) - 0.1,
      z,
      1.02,
      h / 1.08,
      1.05,
      h1_(x, z, 3) * 6.28,
      C(['#5f8544', '#728f48', '#4f7448'][floor(h1_(x, z, 1) * 3)])
    ])
  );
}
planter(MC);
