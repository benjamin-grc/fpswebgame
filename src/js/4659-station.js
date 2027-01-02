/* ---------- carte « station » : une station de ski sous la neige ---------- */
// Bâtie la première fois qu'on la choisit, comme la ville. Le village est à plat, à zéro ; au nord, la montagne monte à dix-sept mètres,
// avec ses pistes, sa télécabine et son refuge ; à l'ouest, des chalets sur une terrasse ; à l'est, un lac gelé en contrebas.
// Trois chemins vers le haut : la grande piste, à découvert ; la piste des sapins, à l'ouest ; la piste de la dameuse, derrière la falaise.
const CIME = 17,
  TERRASSE = 4,
  GLACE = -2.5,
  // le sol de chaque bâtiment : x, z, demi-largeurs, hauteur (en quarts de mètre : voir peindreRelief)
  SOLS_MS = {
    gareBas: [-22, -32, 7, 6, 0],
    ecole: [19, -27, 6, 4, 0],
    bar: [34, -11, 4, 6, 0],
    hotel: [-34, -4, 4, 6, 0],
    epicerie: [34, 8, 4, 5, 0],
    boulangerie: [-13, 31, 6, 4, 0],
    secours: [-35, 34, 5, 6, 0],
    chapelle: [-54, 48, 5, 3, 1.25],
    sud1: [46, 32, 5, 4, 0],
    sud2: [-12, 50, 4, 4, 0],
    sud3: [14, 62, 4, 6, 0],
    sud4: [-13, 70, 4, 5, -0.25],
    garage: [55, -20, 6, 5, 0],
    ouest1: [-64, -20, 4, 5, TERRASSE],
    ouest2: [-88, -6, 4, 6, TERRASSE + 0.25],
    ouest3: [-63, 1, 4, 4, TERRASSE],
    pisteurs: [47, -60, 4, 4, 12],
    gareHaut: [-22, -95, 6, 5, CIME],
    refuge: [9, -96, 6, 4, CIME],
    lac: [62, 64, 4, 4, -0.5]
  },
  // rues et chemins : points, puis demi-largeur
  RUES_MS = [
    [[4, 120], [3, 84], [0, 62], [0, 21], 3],
    [[-120, 36], [-94, 33], [-70, 27], [-44, 21], [0, 21.5], [42, 21.5], [58, 16], [57, 2], [55, -12], 2.7],
    [[-54, 24], [-68, 15], [-78, 3], [-78, -16], [-76, -34], 1.9],
    [[57, 0], [70, -12], [73, -34], [66, -52], [59, -70], [44, -86], [20, -89], 1.7],
    [[0, 76], [14, 77], [44, 77], 2.6],
    [[58, 16], [62, 34], [61, 56], 1.5]
  ],
  // pistes damées, du haut vers le bas : la grande, celle des sapins
  PISTES_MS = [
    [[4, -90], [12, -76], [7, -58], [-2, -42], [-1, -24], 11.5],
    [[-32, -90], [-48, -78], [-58, -62], [-52, -46], [-38, -36], 5]
  ],
  // place déneigée, patinoire, parking ; x0, z0, x1, z1
  PLACE_MS = [-27, -18, 27, 16.5],
  PATIN_MS = [14, 29, 38, 43],
  GALERIE = [-104, -84, 29.6, 36.6];
// distance au bord de la bande la plus proche d'une liste de lignes brisées, négative dedans
function bandes(liste) {
  const S = new Float64Array(
    liste.flatMap(r =>
      r.slice(0, -2).flatMap(([a, b], i) => {
        const dx = r[i + 1][0] - a,
          dz = r[i + 1][1] - b;
        return [a, b, dx, dz, 1 / (dx * dx + dz * dz), r[r.length - 1]];
      })
    )
  );
  return (x, z) => {
    let d = 99;
    for (let i = 0; i < S.length; i += 6) {
      const px = x - S[i],
        pz = z - S[i + 1],
        t = clamp((px * S[i + 2] + pz * S[i + 3]) * S[i + 4], 0, 1);
      d = min(d, hypot(px - S[i + 2] * t, pz - S[i + 3] * t) - S[i + 5]);
    }
    return d;
  };
}
const auRect = ([a, b, c, d], x, z) => {
  const u = max(a - x, x - c),
    v = max(b - z, z - d);
  return u > 0 && v > 0 ? hypot(u, v) : max(u, v);
};
const rueMS = bandes(RUES_MS),
  pisteMS = bandes(PISTES_MS),
  // moins de 1 sur la glace du lac
  lacMS = (x, z) => hypot((x - 82) / 22, (z - 40) / 17) + (vn(x * 0.11, z * 0.11) - 0.5) * 0.16;
/* ---- le relief, calculé une fois au mètre ---- */
function reliefStation() {
  const N = 341,
    O = -170,
    G = new Float32Array(N * N),
    brut = (x, z) => {
      const e = max(abs(x), abs(z)),
        // la pente nord : raide au milieu, plus douce en haut et en bas
        s = clamp((-37 - z) / 48, 0, 1),
        nord = CIME * (0.55 * s + 0.45 * s * s * (3 - 2 * s)),
        // la terrasse de l'ouest
        ouest = TERRASSE * smooth(-46, -56, x) * smooth(23, 7, z),
        // à l'est de la grande piste, une falaise ; derrière, le chemin de la dameuse monte doucement
        est =
          4.6 *
          smooth(29.5, 33, x + 2.2 * sin(z * 0.17)) *
          smooth(-45, -50, z + 1.5 * sin(x * 0.2)) *
          smooth(-90, -74, z) *
          smooth(78, 62, x),
        dp = pisteMS(x, z);
      let h = (nord ** 4 + ouest ** 4) ** 0.25 + est;
      // creux de piste, bosses et tremplins
      h -= 1.3 * smooth(0.02, 0.25, s) * (1 - smooth(-3, 5, dp)) * smooth(-90, -80, z);
      const bosse = (bx_, bz, r, a) =>
        a * exp(-(((x - bx_) / r) ** 2)) * (z < bz ? exp(-(((z - bz) / 5) ** 2)) : exp(-(((z - bz) / 1.5) ** 2)));
      h += bosse(10, -66, 4.5, 1.25) + bosse(2, -50, 4, 1.1);
      if (dp < 0 && s > 0.05 && s < 0.95)
        h += 0.16 * sin(x * 0.9 + z * 0.3) * sin(z * 0.85 - x * 0.2) * smooth(0, -3, dp) * smooth(-62, -74, z);
      // ondulations, hors du village et des pistes
      const sauvage = max(smooth(58, 72, abs(x)), smooth(-34, -46, z), smooth(50, 66, z));
      h +=
        sauvage *
        smooth(0, 6, dp) *
        smooth(0, 5, rueMS(x, z)) *
        ((vn(x * 0.05 + 9, z * 0.05) - 0.5) * 3.6 + (vn(x * 0.16, z * 0.16 + 5) - 0.5) * 1.1);
      // au sud, la vallée ; ailleurs, la montagne continue
      if (z > 62) h -= 0.035 * (z - 62);
      if (e > 102) {
        const sud = smooth(40, 90, z) * (1 - smooth(70, 112, abs(x)) * 0.6);
        h += (e - 102) ** 1.12 * lerp(0.2 + vn(x * 0.03, z * 0.03) * 0.16, -0.2, sud);
      }
      return h;
    };
  const pads = Object.values(SOLS_MS);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = i + O,
        z = j + O;
      let h = brut(x, z);
      const l = lacMS(x, z);
      h = lerp(h, 0, 1 - smooth(1.05, 1.7, l));
      h = lerp(h, GLACE, 1 - smooth(1, 1.34, l));
      // le bord des rues est relevé, la rue un peu creuse
      for (const [X, Z, a, c, y] of pads) {
        const d = max(abs(x - X) - a, abs(z - Z) - c);
        if (d < 6.5) h = lerp(h, y, 1 - smooth(1.6, 6.5, d));
      }
      const g = auRect([GALERIE[0], GALERIE[2], GALERIE[1], GALERIE[3]], x, z);
      if (g < 5) h = lerp(h, 0.25, 1 - smooth(1, 5, g));
      G[j * N + i] = h;
    }
  return {N, O, G};
}
/* ---- un sol dessiné par pavés de huit mètres : fins là où il ondule, d'un seul tenant là où il est plat ---- */
// hf : hauteur ; B : jusqu'où ; tol : l'écart permis. Rend des morceaux de quarante mètres, que l'on ne dessine que s'ils se voient
function solLeger(hf, B = 120, tol = 0.035, teinte) {
  const C8 = 8,
    n = (2 * B) / C8,
    pas = new Uint8Array(n * n),
    faux = (x0, z0, s) => {
      // le plus grand écart entre les triangles de côté s et le vrai sol, au demi-mètre près
      let e = 0;
      for (let z = z0; z < z0 + C8; z += s)
        for (let x = x0; x < x0 + C8; x += s) {
          const a = hf(x, z),
            b = hf(x + s, z),
            c = hf(x, z + s),
            d = hf(x + s, z + s);
          for (let v = 0; v <= s; v++)
            for (let u = 0; u <= s; u++) {
              const f = u / s,
                g = v / s,
                y = f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g);
              e = max(e, abs(y - hf(x + u, z + v)));
              if (e > tol) return e;
            }
        }
      return e;
    };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pas[j * n + i] = [8, 4, 2].find(s => faux(i * C8 - B, j * C8 - B, s) < tol) || 1;
  const sortie = [],
    M5 = 5;
  for (let J = 0; J < n; J += M5)
    for (let I_ = 0; I_ < n; I_ += M5) {
      const P = [],
        N = [],
        K = [],
        X = [],
        som = (x, z, dy = 0) => {
          P.push(x, hf(x, z) - dy, z);
          const a = hf(x - 0.7, z) - hf(x + 0.7, z),
            b = hf(x, z - 0.7) - hf(x, z + 0.7),
            l = hypot(a, 1.4, b);
          N.push(a / l, 1.4 / l, b / l);
          if (teinte) K.push(...teinte(x, z));
          return P.length / 3 - 1;
        };
      for (let j = J; j < min(n, J + M5); j++)
        for (let i = I_; i < min(n, I_ + M5); i++) {
          const s = pas[j * n + i],
            m = C8 / s,
            x0 = i * C8 - B,
            z0 = j * C8 - B,
            o = P.length / 3;
          for (let v = 0; v <= m; v++) for (let u = 0; u <= m; u++) som(x0 + u * s, z0 + v * s);
          for (let v = 0; v < m; v++)
            for (let u = 0; u < m; u++) {
              const a = o + v * (m + 1) + u;
              X.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2);
            }
          // une jupe vers le bas, là où le voisin est découpé autrement : pas de fente entre les deux
          for (const [di, dj] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ]) {
            const q = i + di < 0 || i + di >= n || j + dj < 0 || j + dj >= n ? 0 : pas[(j + dj) * n + i + di];
            if (q === s) continue;
            for (let u = 0; u < m; u++) {
              const pt = t => (di ? [x0 + (di > 0 ? C8 : 0), z0 + t * s] : [x0 + t * s, z0 + (dj > 0 ? C8 : 0)]),
                [a, b] = [pt(u), pt(u + 1)],
                k = [som(...a), som(...b), som(...a, 0.3), som(...b, 0.3)];
              if (di > 0 || dj < 0) X.push(k[0], k[1], k[2], k[1], k[3], k[2]);
              else X.push(k[0], k[2], k[1], k[1], k[2], k[3]);
            }
          }
        }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
      if (teinte) g.setAttribute('color', new T.Float32BufferAttribute(K, 3));
      g.setIndex(X);
      g.computeBoundingSphere();
      sortie.push(g);
    }
  return sortie;
}
/* ---- au loin : des sommets enneigés tout autour, une vallée au sud ---- */
function cimes(M, hf) {
  const A = 168,
    K = [1, 1.06, 1.16, 1.3, 1.48, 1.7, 1.98, 2.35, 2.9],
    bord = 169,
    crete = (x, z) => {
      let s = 0,
        a = 1,
        f = 0.0072;
      for (let i = 0; i < 4; i++) {
        s += a * (1 - abs(2 * vn(x * f + 31 + i * 7, z * f + 17) - 1)) ** 1.7;
        a *= 0.46;
        f *= 2.15;
      }
      return s / 1.75;
    },
    pt = [],
    P = [],
    C_ = [],
    roc = [C('#5d6678'), C('#737c8c'), C('#4c5566')],
    nei = [C('#e9eff8'), C('#d4dfee')],
    bois = [C('#3f5a58'), C('#4b6763')];
  for (const k of K)
    for (let i = 0; i < A; i++) {
      const t = (i / A) * 2 * PI,
        c = cos(t),
        s = sin(t),
        r = (bord / max(abs(c), abs(s))) * k,
        x = c * r,
        z = s * r,
        q = bord / max(abs(c), abs(s)),
        // la vallée s'ouvre au sud et se referme plus loin
        sud = smooth(0.35, 0.85, s),
        y0 = hf(c * q * 0.995, s * q * 0.995) - (k === 1 ? 0.6 : 0),
        m = smooth(1, lerp(1.9, 2.7, sud), k),
        h = lerp(lerp(150, 108, sud), 175, smooth(-0.2, -1, s)) * (0.45 + 0.55 * vn(t * 1.9 + 3, 2));
      pt.push([
        x,
        k === 1
          ? y0
          : lerp(y0, lerp(-14, 30, 1 - sud), smooth(1, 1.2, k)) + m * h * crete(x, z) ** 1.2 - 24 * sud * (1 - m) * smooth(1, 1.2, k),
        z
      ]);
    }
  const a = V(),
    b = V(),
    c = V(),
    n = V(),
    tri = (i, j, k) => {
      a.set(...pt[i]);
      b.set(...pt[j]);
      c.set(...pt[k]);
      n.subVectors(b, a).cross(c.clone().sub(a)).normalize();
      const y = (a.y + b.y + c.y) / 3,
        h = hz(i, j, k),
        // la neige tient sur les pentes douces et sur les faces au nord ; la forêt s'arrête à mi-hauteur
        q = n.y + 0.14 * (h - 0.5) + 0.07 * (n.z < 0),
        k_ = q > 0.64 ? nei[+(h < 0.5)] : y < 42 && q > 0.48 ? bois[+(h < 0.5)] : q > 0.5 && h < 0.6 ? nei[1] : roc[floor(h * 3)];
      const foret = y < 26 && q > 0.64 && h < 0.45 ? bois[+(h < 0.2)] : k_;
      P.push(...pt[i], ...pt[j], ...pt[k]);
      for (let e = 0; e < 3; e++) C_.push(foret.r, foret.g, foret.b);
    };
  for (let r = 0; r + 1 < K.length; r++)
    for (let i = 0; i < A; i++) {
      const p = r * A + i,
        q = r * A + ((i + 1) % A);
      if ((i + r) % 2) {
        tri(p, q, p + A);
        tri(q, q + A, p + A);
      } else {
        tri(p, q, q + A);
        tri(p, q + A, p + A);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C_, 3));
  g.computeVertexNormals();
  const o = new T.Mesh(g, mat({vertexColors: true, side: T.DoubleSide, roughness: 1}, 'neige'));
  o.matrixAutoUpdate = false;
  M.g.add(o);
}
function batirStation() {
  if (MS.bati) return;
  MS.bati = 1;
  const retour = [cur, WG, seed, nuit_.ici, nuit_.on];
  nuit_.ici = false;
  const {N, O, G} = reliefStation(),
    hf = (x, z) => {
      const u = clamp(x - O, 0, N - 1.001),
        v = clamp(z - O, 0, N - 1.001),
        i = u | 0,
        j = v | 0,
        f = u - i,
        g = v - j,
        o = j * N + i,
        a = G[o] + (G[o + 1] - G[o]) * f,
        b = G[o + N] + (G[o + N + 1] - G[o + N]) * f;
      return a + (b - a) * g;
    },
    glace = (x, z) => lacMS(x, z) < 1 || auRect(PATIN_MS, x, z) < 0;
  Object.assign(MS, {
    hf,
    glace,
    lac: lacMS,
    rive: (x, z) => {
      const a = atan2(z - 40, x - 82);
      return [82 + cos(a) * 22, 40 + sin(a) * 17];
    },
    noye: () => false,
    dep: () => 0,
    pas: (x, z) => (glace(x, z) ? 'glace' : auRect(PLACE_MS, x, z) < -0.3 ? 'pierre' : 'neige'),
    cloche: [SOLS_MS.chapelle[0] + 3.4, 8.4, SOLS_MS.chapelle[1]],
    // pas de lucioles dans la neige ; un corbeau de temps en temps est le seul bruit d'animal
    luciole: () => null,
    bete: null,
    caches: [
      [55, 0.1, -23.4],
      [-22, 0.1, -36.2],
      [-22, CIME + 0.1, -98.4]
    ],
    menu: {x: 3.5, z: 11.5, a: 0.34},
    fins: [],
    tick() {
      interieurs();
      for (const im of MS.fins) {
        const {center: c, radius: r} = im.geometry.boundingSphere;
        im.visible = hypot(c.x - cam.position.x, c.z - cam.position.z) < r + 38;
      }
      MS.flocons.copy(cam.position);
      MS.cable();
    }
  });
  useMap(MS);
  HF = MS.hf;
  WG = MS.g;
  graine(551930277);
  const A = chantier(MS),
    V_ = {A, cars: [], sapins: [], pose: poseur(MS, A)};
  solStation(V_);
  lesMaisons(V_);
  lesGares(V_);
  laPlaceMS(V_);
  leFrontDeNeige(V_);
  lesPistes(V_);
  leLacGele(V_);
  lOuest(V_);
  leSudMS(V_);
  laForet(V_);
  finirStation(V_);
  if (SV) installerVendeurs(MS);
  [cur, WG, seed, nuit_.ici, nuit_.on] = retour;
  useMap(retour[0]);
}
function solStation({A}) {
  const {G} = A,
    n = 480,
    d = new Uint8Array(n * n * 4),
    e8 = (v, a, b) => Math.round(clamp((v - a) / (b - a), 0, 1) * 255);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * 240 - 120,
        z = ((j + 0.5) / n) * 240 - 120,
        o = (j * n + i) * 4;
      d[o] = e8(min(rueMS(x, z), auRect([18, 70, 46, 90], x, z)), -2, 2);
      // le bas des pistes s'élargit en front de neige, jusqu'à la place
      d[o + 1] = e8(min(pisteMS(x, z), auRect([-14, -40, 11, -18.6], x, z), auRect([-34, -90, 22, -87], x, z)), -4, 4);
      d[o + 2] = e8(min((lacMS(x, z) - 1) * 9, auRect(PATIN_MS, x, z)), -2, 2);
      d[o + 3] = e8(min(auRect(PLACE_MS, x, z), auRect([2, -92, 21, -86.4], x, z)), -2, 2);
    }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat);
  t.magFilter = t.minFilter = T.LinearFilter;
  t.needsUpdate = true;
  MS.sm = {value: t};
  const m = mat({sol: MS.sm}, 'solneige');
  for (const g of solLeger(MS.hf)) {
    const o = new T.Mesh(g, m);
    o.receiveShadow = true;
    o.matrixAutoUpdate = false;
    G.add(o);
  }
  // au-delà, des mailles de cinq mètres, jusqu'au pied des sommets
  {
    const g = new T.PlaneGeometry(340, 340, 68, 68);
    g.rotateX(-PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i);
      p.setY(i, MS.hf(x, z) - (max(abs(x), abs(z)) < 122 ? 0.4 : 0));
    }
    g.computeVertexNormals();
    const P = p.array,
      dehors = (...k) => k.some(i => max(abs(P[i * 3]), abs(P[i * 3 + 2])) > 119);
    for (const c of decoupe(g, 115, dehors)) {
      const o = new T.Mesh(c, m);
      o.receiveShadow = true;
      o.matrixAutoUpdate = false;
      G.add(o);
    }
  }
  cimes(MS, MS.hf);
}
