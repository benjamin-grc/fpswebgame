/* ---------- arbres des autres styles, éclairage, bascule en direct ---------- */
{
  const fM = mat({}, 'feuille'),
    tM = mat({color: C('#8a6a4a')}, 'uni'),
    bouge = (a, b) => STV.push([a, b]),
    h1_ = (x, z, k) => {
      const v = sin(x * 12.9898 + z * 78.233 + k * 37.7) * 43758.5453;
      return v - floor(v);
    };
  const im = (geo, m, l, grp, v) => {
    const q = new T.InstancedMesh(geo, m, l.length);
    l.forEach(([x, y, z, sx, sy, sz, yaw, c], i) => {
      _o.position.set(x, y, z);
      _o.rotation.set(0, yaw, 0);
      _o.scale.set(sx, sy, sz);
      _o.updateMatrix();
      q.setMatrixAt(i, _o.matrix);
      if (c) q.setColorAt(i, c);
    });
    q.castShadow = q.receiveShadow = true;
    q.frustumCulled = false;
    q.visible = false;
    grp.add(q);
    bouge(q, v);
    return q;
  };
  // boule un peu irrégulière, lisse
  const bl = new T.IcosahedronGeometry(1, 3),
    p = bl.attributes.position;
  {
    const g = T.BufferGeometryUtils;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        k = 1 + 0.06 * sin(x * 4 + 1) * cos(z * 5) + 0.05 * sin(y * 5 + 2),
        n = V(x, y, z).normalize();
      p.setXYZ(i, x * k, y * k, z * k);
      bl.attributes.normal.setXYZ(i, n.x, n.y, n.z);
    }
  }
  const cube = new T.BoxGeometry(1, 1, 1),
    tr1 = new T.CylinderGeometry(0.13, 0.24, 1, 14),
    pal = [
      ['#8ed05c', '#a9da62', '#74c465', '#ffb454', '#ff9a6e'],
      ['#5fbf5a', '#72c95f', '#55b36a']
    ],
    pal2 = [
      ['#5fae3c', '#74bd3e', '#4c9a3f', '#e0952e'],
      ['#3f8f3f', '#4fa044', '#378445']
    ],
    col = (q, k, x, z) => {
      const l = q[k];
      return C(l[floor(h1_(x, z, 1) ** 1.5 * l.length)]).multiplyScalar(0.92 + h1_(x, z, 2) * 0.16);
    };
  const T1 = [],
    F1 = [],
    T2 = [],
    F2 = [];
  MC.tr.forEach((l, k) =>
    l.forEach(([x, z, s]) => {
      const y = H_(MC, x, z),
        a = h1_(x, z, 3) * 6.28,
        c = col(pal, k, x, z),
        d = col(pal2, k, x, z);
      if (k === 0) {
        T1.push([x, y + 1.35 * s, z, s, 2.9 * s, s, a]);
        const w = 1.55 + h1_(x, z, 4) * 0.35;
        F1.push([x, y + 4.1 * s, z, w * s, w * 0.95 * s, w * s, a, c]);
        for (let i = 0; i < 3; i++) {
          const t = a + i * 2.1,
            r = (0.62 + 0.2 * h1_(x, z, 5 + i)) * w;
          F1.push([
            x + cos(t) * 0.95 * s,
            y + (3.55 + 0.45 * i) * s,
            z + sin(t) * 0.95 * s,
            r * s,
            r * s * 0.9,
            r * s,
            t,
            c.clone().multiplyScalar(0.93 + i * 0.06)
          ]);
        }
        T2.push([x, y + 1.4 * s, z, 0.42 * s, 3 * s, 0.42 * s, 0]);
        const W_ = 2.5 + h1_(x, z, 4) * 0.5;
        F2.push(
          [x, y + 3.9 * s, z, W_ * s, 1.9 * s, W_ * s, 0, d],
          [
            x + (h1_(x, z, 6) - 0.5) * 0.5 * s,
            y + 5.3 * s,
            z + (h1_(x, z, 7) - 0.5) * 0.5 * s,
            W_ * 0.66 * s,
            1.1 * s,
            W_ * 0.66 * s,
            0,
            d.clone().multiplyScalar(1.12)
          ]
        );
        const t = (floor(h1_(x, z, 8) * 4) * PI) / 2;
        F2.push([
          x + cos(t) * 1.25 * s,
          y + 3.45 * s,
          z + sin(t) * 1.25 * s,
          1.25 * s,
          1.1 * s,
          1.25 * s,
          0,
          d.clone().multiplyScalar(0.9)
        ]);
      } else {
        T1.push([x, y + 0.6 * s, z, 0.8 * s, 1.6 * s, 0.8 * s, a]);
        F1.push(
          [x, y + 4.3 * s, z, 1 * s, 3.5 * s, 1 * s, a, c],
          [x, y + 6.6 * s, z, 0.66 * s, 2.3 * s, 0.66 * s, a, c.clone().multiplyScalar(1.07)]
        );
        T2.push([x, y + 0.7 * s, z, 0.36 * s, 1.8 * s, 0.36 * s, 0]);
        F2.push(
          [x, y + 3 * s, z, 1.7 * s, 3.2 * s, 1.7 * s, 0, d],
          [x, y + 5.6 * s, z, 1.3 * s, 2.4 * s, 1.3 * s, 0, d.clone().multiplyScalar(1.08)],
          [x, y + 7.4 * s, z, 0.8 * s, 1.6 * s, 0.8 * s, 0, d.clone().multiplyScalar(1.16)]
        );
      }
    })
  );
  // cartoon : houppiers faits de grosses touffes sculptées, éclairés du bas vert sombre au sommet doré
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
    return g;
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
  {
    const palC = [
        ['#6f9a44', '#86a34c', '#587f45', '#a98a3e', '#9c6a3a'],
        ['#456f4c', '#557a48', '#3d6650']
      ],
      G_ = [
        [houppier(chene, 2, 2.7, 6.6), houppier(chene, 1, 2.7, 6.6)],
        [houppier(rond3, 2, 2.6, 6.3), houppier(rond3, 1, 2.6, 6.3)],
        [houppier(peup, 2, 1.2, 9), houppier(peup, 1, 1.2, 9)]
      ],
      Lc = [
        [[], []],
        [[], []],
        [[], []]
      ];
    MC.tr.forEach((l, k) =>
      l.forEach(([x, z, s]) => {
        const y = H_(MC, x, z) - 0.1,
          c = col(palC, k, x, z),
          e = 0.92 + h1_(x, z, 9) * 0.16;
        Lc[k ? 2 : h1_(x, z, 10) < 0.5 ? 0 : 1][max(abs(x), abs(z)) > 109 ? 1 : 0].push([
          x,
          y,
          z,
          s * e,
          s * (1.84 - e),
          s * e,
          h1_(x, z, 3) * 6.28,
          c
        ]);
      })
    );
    Lc.forEach((q, k) =>
      q.forEach((l, d) => {
        if (l.length && d) im(G_[k][d], fC, l, MC.g, [1, 0, 0]).castShadow = false;
        else if (l.length) im(G_[k][d], fC, l, MC.g, [1, 0, 0]);
      })
    );
    im(
      houppier(hai, 2, 0, 1.1),
      fC,
      MC.haies.map(([x, z, h]) => [
        x,
        H_(MC, x, z) - 0.1,
        z,
        1.02,
        h / 1.08,
        1.05,
        h1_(x, z, 3) * 6.28,
        C(['#5f8544', '#728f48', '#4f7448'][floor(h1_(x, z, 1) * 3)])
      ]),
      MC.g,
      [1, 0, 0]
    );
  }
  for (const [x, z, h] of MC.haies) {
    const y = H_(MC, x, z),
      c = C(['#7cc95a', '#8ad05e', '#6cbf5c'][floor(h1_(x, z, 1) * 3)]);
    F1.push([x, y + h * 0.42, z, 0.78, h * 0.56, 0.78, h1_(x, z, 3) * 6, c]);
    F2.push([x, y + h * 0.46, z, 1.1, h * 0.96, 1.1, 0, C(['#5aa63e', '#64b042', '#4f9a40'][floor(h1_(x, z, 1) * 3)])]);
  }
  im(tr1, tM, T1, MC.g, [0, 1, 0]);
  im(bl, fM, F1, MC.g, [0, 1, 0]);
  im(cube, tM, T2, MC.g, [0, 0, 1]);
  im(cube, fM, F2, MC.g, [0, 0, 1]);
  // campagne et ville : on reprend les arbres existants, redressés
  const m4 = new T.Matrix4(),
    P_ = V(),
    Q_ = new T.Quaternion(),
    S_ = V(),
    c4 = new T.Color();
  for (const [t, f, g] of ARB) {
    const lire = (o, k, kx) => {
        const l = [];
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, m4);
          m4.decompose(P_, Q_, S_);
          let c = null;
          if (o.instanceColor) {
            o.getColorAt(i, c4);
            c = c4.clone();
          }
          l.push([P_.x, P_.y, P_.z, S_.x * k, S_.y * kx, S_.z * k, 0, c]);
        }
        return l;
      },
      ht = t.geometry.parameters.height || 4;
    im(tr1, tM, lire(t, 1, ht), g, [0, 1, 0]);
    im(bl, fM, lire(f, 0.95, 0.95), g, [0, 1, 0]);
    im(cube, tM, lire(t, 0.36, ht), g, [0, 0, 1]);
    im(cube, fM, lire(f, 1.45, 1.35), g, [0, 0, 1]);
    STV.push([t, [1, 0, 0]], [f, [1, 0, 0]]);
  }
}
function H_(m, x, z) {
  return m.hf ? m.hf(x, z) : H(x, z);
}
// lumière de chaque style, appliquée après celle de la carte
function lumiere() {
  const u = sky.material.uniforms;
  u.st.value = post.m.uniforms.st.value = STY;
  if (!STY) {
    // fin d'après-midi : soleil bas et chaud, ombres longues et froides
    const f = cur === MB ? '#c9cbc8' : '#d8cfbe';
    if (cur === MC) SUN.set(-0.8, 0.4, -0.45).normalize();
    else if (cur === MB) SUN.set(-0.62, 0.52, -0.52).normalize();
    else SUN.set(-0.7, 0.38, -0.55).normalize();
    scene.fog.color.set(f);
    u.f.value.set(f);
    u.zn.value.set(0.25, 0.43, 0.62);
    scene.fog.near *= 1.7;
    scene.fog.far *= 1.8;
    sun.color.copy(C('#ffd5a0'));
    sun.intensity = 2.75;
    hemi.color.copy(C('#b4c8e2'));
    hemi.groundColor.copy(C('#8c7a62'));
    hemi.intensity = 1.02;
    return;
  }
  const rd = STY === 1,
    f = rd ? '#e3ece6' : '#c6e2f0';
  scene.fog.color.set(f);
  u.f.value.set(f);
  u.zn.value.set(...(rd ? [0.42, 0.7, 0.9] : [0.33, 0.62, 0.9]));
  scene.fog.near *= rd ? 0.8 : 1.25;
  scene.fog.far *= 1.1;
  sun.color.copy(C(rd ? '#fff0da' : '#fff8ea'));
  sun.intensity = rd ? 1.95 : 2.2;
  hemi.color.copy(C(rd ? '#e2ecff' : '#dcecff'));
  hemi.groundColor.copy(C(rd ? '#ecdfe0' : '#c9bcab'));
  hemi.intensity = rd ? 1.45 : 1.2;
}
function herbe() {
  const q = cfg.q;
  MC.pb.count = [7500, 17000, 17000][q];
  MC.pg.count = [
    [2400, 5600, 9000],
    [2400, 5600, 9000],
    [0, 0, 0]
  ][STY][q];
  for (const f of MC.fl) f.count = ([120, 280, 420][q] * (STY ? 1 : 0.45)) | 0;
  MC.pg.material.color.set(STY ? '#ffffff' : '#c3b994');
  MC.pb.material.color.set(STY ? '#ffffff' : '#d8c6a0');
}
function montre() {
  for (const [o, v] of STV) o.visible = !!v[STY];
  for (const [o, g] of STG) o.geometry = g[STY];
  const sg = o => {
    if (o.userData.ct) o.visible = STY === 0;
    const q = SG[o.userData.sg];
    if (q) {
      o.geometry = q.g[STY];
      o.material = q.m[STY];
    }
  };
  scene.traverse(sg);
  vs.traverse(sg);
  for (const g of gM) if (g) g.traverse(sg);
  for (const k in AM) {
    const m = AM[k];
    m.c0 = m.c0 || m.color.clone();
    m.color.copy(STY === 1 && ACR[k] ? C(ACR[k]) : m.c0);
  }
  for (const [m, ...c] of STC) m.color.copy(c[STY] || c[0]);
  for (const [o, m] of STM) o.material = m[STY];
}
function setStyle(n) {
  STY = clamp(n | 0, 0, 2);
  $('vig').style.opacity = [1, 0.45, 0.2][STY];
  styleDef();
  montre();
  for (const b of bots) b.habille();
  useMap(cur);
  herbe();
  for (const s of [scene, vs])
    s.traverse(o => {
      const l = o.material && (Array.isArray(o.material) ? o.material : [o.material]);
      if (l) for (const m of l) m.needsUpdate = true;
    });
}
