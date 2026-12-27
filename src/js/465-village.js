/* ---------- carte « village » : maisons de pierre, blé, lac, moulin, souterrain ---------- */
const WATER = -0.42;
{
  /* relief, calculé une fois au mètre */
  const N = 341,
    O = -170,
    G = new Float32Array(N * N),
    el = (x, z, a, b, c, d) => hypot((x - a) / c, (z - b) / d);
  const flat = (x, z) =>
    max(
      1 - smooth(1, 1.35, el(x, z, 8, -2, 64, 50)),
      1 - smooth(1, 1.4, el(x, z, 62, -62, 34, 30)),
      1 - smooth(1, 1.5, el(x, z, 76, -8, 20, 24)),
      1 - smooth(6, 16, hypot(x + 33, z - 52))
    );
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = i + O,
        z = j + O;
      let h = (vn(x * 0.022 + 4, z * 0.022 + 8) - 0.5) * 5 + (vn(x * 0.07, z * 0.07) - 0.5) * 0.9;
      h *= 1 - flat(x, z);
      h += (1 - smooth(5, 24, hypot(x + 70, z + 65))) * 5.4;
      const l = el(x, z, -72, 66, 31, 23) + (vn(x * 0.09, z * 0.09) - 0.5) * 0.22;
      h = lerp(h, 0, 1 - smooth(1, 1.6, l));
      h -= (1 - smooth(0.62, 1.04, l)) * 1.65;
      const e = max(abs(x), abs(z));
      if (e > 103) h += (e - 103) ** 1.08 * (0.08 + vn(x * 0.03, z * 0.03) * 0.2);
      G[j * N + i] = h;
    }
  MC.lac = (x, z) => el(x, z, -72, 66, 31, 23) + (vn(x * 0.09, z * 0.09) - 0.5) * 0.22;
  const base = (x, z) => {
    const u = clamp(x - O, 0, N - 1.001),
      v = clamp(z - O, 0, N - 1.001),
      i = floor(u),
      j = floor(v),
      f = u - i,
      g = v - j,
      o = j * N + i;
    return lerp(lerp(G[o], G[o + 1], f), lerp(G[o + N], G[o + N + 1], f), g);
  };
  /* souterrain : couloirs en angle droit, rampe à chaque bout */
  const TR = (MC.TR = [
    [-23, -15.35, -15.5, -12.65, x => (-15.5 - x) / 6.2],
    [-24.35, -15.35, -21.65, 18.85, null],
    [-26.2, 6, -20.6, 12.5, null],
    [-30.85, 16.15, -21.65, 18.85, null],
    [-30.85, 16.15, -28.15, 48, (x, z) => (48 - z) / 6.2]
  ]);
  const dep = (MC.dep = (x, z) => {
    if (x < -32 || x > -15 || z < -16 || z > 48.5) return 0;
    let d = 0;
    for (const [a, b, c, e, f] of TR) if (x > a && x < c && z > b && z < e) d = max(d, f ? clamp(f(x, z), 0, 1) : 1);
    return d * 3;
  });
  MC.base = base;
  MC.hf = (x, z) => {
    const d = dep(x, z);
    return d ? -d : base(x, z);
  };
  MC.N = N;
  MC.O = O;
  MC.G = G;
}
/* routes et chemins, en mètres */
const VR = [
  [[2, -110], [0.7, -70], [-0.7, -43], [-2.7, -10], [0.7, 20], [1.7, 50], [-3.3, 110], 3],
  [[-50, -6.7], [-23, -9], [-1.7, -6.7], [33, -2.7], [110, -6.7], 2.7],
  [[1.7, -66.7], [20, -66.7], [37, -63], 2],
  [[-50, -6.7], [-63, -17], [-70, -46], 1.7],
  [[-1.7, 40], [-17, 45], [-35, 55], 1.7],
  [[63, -5], [68, 27], [66.7, 110], 1.7],
  [[-50, -6.7], [-75, -9], [-112, 2], 1.7]
];
const vroad = (x, z) => {
  let d = 99;
  for (const r of VR) {
    const w = r[r.length - 1];
    for (let i = 0; i < r.length - 2; i++) {
      const [a, b] = r[i],
        [c, e] = r[i + 1],
        dx = c - a,
        dz = e - b,
        t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1);
      d = min(d, hypot(x - a - dx * t, z - b - dz * t) - w);
    }
  }
  return d;
};
useMap(MC);
WG = MC.g;
{
  const G = MC.g,
    vis = {},
    FP = [],
    deco = (m, x, y, z, w, h, d, c, yaw = 0, rx = 0, rz = 0) => {
      const a = [x, y, z, w, h, d, C(c), yaw, rx, rz];
      (vis[m] || (vis[m] = [])).push(a);
      return a;
    },
    rr = (a, b) => a + R() * (b - a),
    pick = a => a[floor(R() * a.length)];
  // hasard à part, pour que les ornements ne déplacent ni le butin ni les arbres
  const hz_ = (a, b, c = 0) => {
      const v = sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
      return v - floor(v);
    },
    YAW = [0, PI / 2, PI, -PI / 2],
    BO = [],
    FL = [
      ['#ff5d6c', '#ff8fa0'],
      ['#ffd23f', '#ffb52e'],
      ['#ffffff', '#ffe9a8'],
      ['#c77dff', '#ff8fd0'],
      ['#ff7b3a', '#ffd23f']
    ],
    VE = ['#5fbf4e', '#77cf5a', '#4fae49'];
  const boule = (x, y, z, sx, sy, sz, c, l) => {
    const a = [x, y, z, sx, sy, sz, C(c), 0, 0, 0];
    BO.push(a);
    if (l) l.push(a);
  };
  const bouquet = (x, y, z, r, k, l) => {
    const p = FL[floor(hz_(x, z, k) * FL.length)];
    boule(x, y, z, r, r * 0.86, r, VE[floor(hz_(x, z, k + 1) * 3)], l);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + hz_(x, z, k + 2) * 6,
        e = i % 2 ? 0.45 : 1.05;
      boule(x + cos(a) * r * sin(e), y + r * 0.86 * cos(e) + 0.02, z + sin(a) * r * sin(e), r * 0.24, r * 0.24, r * 0.24, p[i % 2], l);
    }
  };
  const ornM = mat({vertexColors: true}, 'uni');
  const add3 = (o, x = 0, y = 0, z = 0, ry = 0) => {
    o.position.set(x, y, z);
    o.rotation.y = ry;
    o.traverse(m => {
      if (m.isMesh) m.castShadow = m.receiveShadow = true;
    });
    G.add(o);
    return o;
  };
  function vstairs(b, x, z, y0, y1, w = 1.35, run = 0.37, n = 10, dir = 1, ax = 0) {
    for (let k = 0; k < n; k++) {
      const t = y0 + ((y1 - y0) * (k + 1)) / n,
        u = k * run * dir,
        s = box('wood', ax ? x + u : x, t - 0.16, ax ? z : z + u, ax ? run + 0.04 : w, 0.32, ax ? w : run + 0.04, '#7a5634', {
          br: 1,
          hard: 1
        });
      b && b.all.push(s);
    }
  }
  /* maison à pignons, tuiles de 2 m ; ridge le long du grand côté */
  function maison(x, z, nx, nz, F, o = {}) {
    const m = o.m || 'pierre',
      col = o.col || pick(['#fbeccb', '#f7dfae', '#fff1d6', '#f5d7a2']),
      vc = o.vol || pick(['#26b3c4', '#4cbf5a', '#f0503c', '#3f8ff0', '#ffb429']),
      b = {w: [], all: [], n: 0, x, z, col, nx, nz, F, stairs: 0, y0: 0.08, y1: 0.2, attic: o.attic !== false, vil: 1};
    blds.push(b);
    FP.push([x - nx, z - nz, x + nx, z + nz]);
    const fr = o.front ?? 0,
      bk = (fr + 2) % 4,
      len = s => (s % 2 ? nz : nx),
      di = floor(len(fr) / 2),
      add = (...a) => {
        const e = box(...a);
        b.all.push(e);
        return e;
      },
      fl = f => (f ? f * 3 + 0.2 : 0.06),
      tim = m === 'mur' && !o.hall && !o.sobre,
      TC = ['#8a5632', '#7a4a2c', '#9c5a3a', '#6e4630'][floor(hz_(x, z) * 4)],
      FR = '#fff3dc',
      ax = nx >= nz,
      S = ax ? nz : nx,
      Lr = ax ? nx : nz,
      yT = F * 3;
    for (let f = 0; f < F; f++)
      for (let s = 0; s < 4; s++) {
        const n = len(s),
          L = s % 2 ? nx : nz;
        for (let i = 0; i < n; i++) {
          const u = (i - (n - 1) / 2) * 2,
            ox = s === 1 ? 1 : s === 3 ? -1 : 0,
            oz = s === 0 ? 1 : s === 2 ? -1 : 0,
            px = s % 2 ? x + ox * (L - 0.2) : x + u,
            pz = s % 2 ? z + u : z + oz * (L - 0.2);
          const big = o.gate && !f && s === fr && abs(i - di) <= 1,
            door = big || (!f && ((s === fr && i === di) || (s === bk && i === (bk % 2 ? 0 : n - 1) && !o.one))),
            win = !door && !o.blind && (s === 3 && i > 0 && i < 3 && nz >= 4 ? false : n < 4 ? i === 1 : i % 2 === (o.ph || 0));
          const D = [],
            dc = (...a) => {
              const q = deco(...a);
              D.push(q);
              return q;
            },
            LX = [
              [1, 0],
              [0, -1],
              [-1, 0],
              [0, 1]
            ][s],
            lat = (k, du, y, w, h, d, c, out = 0.05, rz = 0, rx = 0) =>
              dc(k, px + ox * (0.2 + out) + LX[0] * du, f * 3 + y, pz + oz * (0.2 + out) + LX[1] * du, w, h, d, c, YAW[s], rx, rz);
          for (const [r, y0, h] of [
            [0, 0, 1.05],
            [1, 1.05, 1.15],
            [2, 2.2, 0.8]
          ]) {
            if ((door && r < 2) || (big && r === 2) || (win && r === 1)) continue;
            const e = box(m, px, f * 3 + y0 + h / 2, pz, s % 2 ? 0.4 : 2, h, s % 2 ? 2 : 0.4, col, {
              bld: b,
              wall: 1,
              key: f + '_' + s + '_' + i,
              row: r,
              br: 1
            });
            e.dq = D;
            b.w.push(e);
            b.all.push(e);
          }
          // soubassement, chaînes d'angle, colombages
          const bord = i === 0 || i === n - 1;
          if (!f && !door) lat('pierre', 0, 0.2, 2.02, 0.44, 0.12, '#bfb096', 0.04);
          if ((m === 'pierre' && !s % 2 && bord) || (m === 'pierre' && s % 2 === 0 && bord)) {
            const cx = px > x ? 1 : -1;
            for (let k = 0; k < 5; k++) {
              const a = k % 2 ? 0.86 : 0.52,
                c = k % 2 ? 0.52 : 0.86;
              dc(
                'stone',
                x + cx * (nx - a / 2 + 0.05),
                f * 3 + 0.3 + k * 0.6,
                z + oz * (nz - c / 2 + 0.05),
                a,
                0.55,
                c,
                k % 2 ? '#f3e7cc' : '#e8d9b8'
              );
            }
          }
          if (m === 'wood') {
            lat('wood', 0, 2.86, 2.04, 0.2, 0.1, FR, 0.03);
            if (bord) for (const t of [-1, 1]) lat('wood', t * 0.9, 1.5, 0.24, 3, 0.1, FR, 0.03);
            if (!door && (i + f) % 2) {
              lat('wood', 0, 1.55, 2.9, 0.14, 0.08, FR, 0.02, 0.95);
              lat('wood', 0, 1.55, 2.9, 0.14, 0.08, FR, 0.02, -0.95);
            }
          }
          if (tim) {
            lat('wood', 0, 2.9, 2.06, 0.22, 0.12, TC, 0.03);
            lat('wood', -1, 1.5, 0.18, 3, 0.12, TC, 0.03);
            if (bord) lat('wood', 1, 1.5, 0.18, 3, 0.12, TC, 0.03);
            if (win) {
              lat('wood', 0, 0.98, 2, 0.15, 0.12, TC, 0.03);
              for (const t of [-0.36, 0.36]) lat('wood', t, 0.6, 0.13, 0.7, 0.1, TC, 0.025);
            } else if (!door) {
              const q = floor(hz_(x + i * 3.1, z + f * 7.7, s) * 3);
              if (q !== 1) lat('wood', 0, 1.52, 2.98, 0.16, 0.1, TC, 0.024, 0.97);
              if (q !== 0) lat('wood', 0, 1.52, 2.98, 0.16, 0.1, TC, 0.02, -0.97);
            }
          }
          if (win) {
            for (const t of [-1, 1]) {
              lat('wood', t * 0.94, 1.63, 0.15, 1.24, 0.14, FR, 0.045);
              for (const q of [-0.36, 0.36]) lat('wood', t * 1.42, 1.62 + q, 0.74, 0.1, 0.05, C(vc).lerp(C('#ffffff'), 0.35), 0.09);
            }
            lat('wood', 0, 2.27, 2.06, 0.17, 0.16, FR, 0.05);
            lat('stone', 0, 1.02, 2.12, 0.15, 0.36, '#f3e7cc', 0.12);
            if (hz_(px * 1.7, pz * 1.3, f) < 0.55) {
              lat('wood', 0, 0.83, 1.62, 0.27, 0.3, '#a5683c', 0.19);
              const p = FL[floor(hz_(x, z, f + 3) * FL.length)];
              for (let k = 0; k < 8; k++) {
                const u = -0.7 + k * 0.2,
                  q = hz_(px + k, pz, f),
                  bx_ = px + ox * (0.39 + (k % 2 ? 0.05 : -0.04)) + LX[0] * u,
                  bz = pz + oz * (0.39 + (k % 2 ? 0.05 : -0.04)) + LX[1] * u;
                if (k % 2) boule(bx_, f * 3 + 1.0, bz, 0.17, 0.14, 0.15, VE[k % 3], D);
                else {
                  boule(bx_, f * 3 + 0.99, bz, 0.15, 0.12, 0.14, VE[(k + 1) % 3], D);
                  boule(bx_ + ox * 0.05, f * 3 + 1.12 + q * 0.05, bz + oz * 0.05, 0.085, 0.085, 0.085, p[k % 4 ? 1 : 0], D);
                }
              }
            }
          }
          if (door && !big) {
            for (const t of [-1, 1]) lat('wood', t * 1.0, 1.12, 0.2, 2.34, 0.16, FR, 0.05);
            lat('wood', 0, 2.3, 2.24, 0.2, 0.18, FR, 0.05);
            if (s === fr && !o.hall) {
              lat('tuile', 0, 2.74, 2.5, 0.12, 1.25, o.roof || '#e8604a', 0.5, 0, 0.45);
              for (const t of [-1, 1]) {
                lat('wood', t * 1.02, 2.42, 0.11, 0.11, 0.9, tim ? TC : '#8a5632', 0.42, 0, -0.55);
                bouquet(px + ox * 0.75 + LX[0] * t * 1.5, 0.62, pz + oz * 0.75 + LX[1] * t * 1.5, 0.3, t + 2, D);
                dc('stone', px + ox * 0.75 + LX[0] * t * 1.5, 0.2, pz + oz * 0.75 + LX[1] * t * 1.5, 0.44, 0.44, 0.44, '#d9774a', YAW[s]);
              }
              lat('steel', 1.32, 2.02, 0.16, 0.24, 0.16, '#ffdc7a', 0.14);
            }
          }
          if (!f && !door && !o.hall && hz_(px * 0.9, pz * 2.3, 7) < 0.34) {
            const u = (hz_(px, pz, 9) - 0.5) * 0.8,
              r = 0.42 + hz_(px, pz, 11) * 0.16;
            if (hz_(px, pz, 12) < 0.5) bouquet(px + ox * 0.72 + LX[0] * u, r * 0.55, pz + oz * 0.72 + LX[1] * u, r, 5, D);
            else {
              boule(px + ox * 0.72 + LX[0] * u, r * 0.55, pz + oz * 0.72 + LX[1] * u, r, r * 0.85, r * 0.9, VE[0], D);
              boule(px + ox * 0.62 + LX[0] * (u + 0.5), r * 0.4, pz + oz * 0.62 + LX[1] * (u + 0.5), r * 0.7, r * 0.62, r * 0.66, VE[1], D);
            }
          }
          if (win) {
            dc('stone', px + ox * 0.1, f * 3 + 1.05, pz + oz * 0.1, s % 2 ? 0.46 : 1.7, 0.12, s % 2 ? 1.7 : 0.46, '#d9ccb0');
            dc('wood', px, f * 3 + 2.24, pz, s % 2 ? 0.44 : 2, 0.13, s % 2 ? 2 : 0.44, '#6b4a2c');
            dc('wood', px, f * 3 + 1.62, pz, s % 2 ? 0.06 : 0.08, 1.15, s % 2 ? 0.08 : 0.06, FR);
            dc('wood', px, f * 3 + 1.7, pz, s % 2 ? 0.06 : 1.9, 0.07, s % 2 ? 1.9 : 0.06, FR);
            for (const t of [-1, 1])
              dc(
                'wood',
                px + ox * 0.25 + (s % 2 ? 0 : t * 1.42),
                f * 3 + 1.62,
                pz + oz * 0.25 + (s % 2 ? t * 1.42 : 0),
                s % 2 ? 0.06 : 0.82,
                1.2,
                s % 2 ? 0.82 : 0.06,
                vc
              );
          }
          if (door && !big) {
            deco('wood', px, 2.24, pz, s % 2 ? 0.46 : 2.1, 0.16, s % 2 ? 2.1 : 0.46, '#6b4a2c');
            for (const t of [-1, 1])
              deco(
                'stone',
                px + (s % 2 ? 0 : t * 0.98),
                1.1,
                pz + (s % 2 ? t * 0.98 : 0),
                s % 2 ? 0.48 : 0.16,
                2.2,
                s % 2 ? 0.16 : 0.48,
                '#d9ccb0'
              );
            deco(
              'wood',
              px - ox * 0.75 + (s % 2 ? 0 : 0.86),
              1.08,
              pz - oz * 0.75 + (s % 2 ? 0.86 : 0),
              s % 2 ? 1.1 : 0.07,
              2.1,
              s % 2 ? 0.07 : 1.1,
              vc
            );
            deco('stone', px + ox * 0.6, 0.04, pz + oz * 0.6, s % 2 ? 0.9 : 1.7, 0.12, s % 2 ? 1.7 : 0.9, '#a89c85');
          }
        }
      }
    const hasS = nz >= 4 && nx >= 3 && !o.nost,
      X0 = x - nx + 1.12,
      Z0 = z - nz + 2.3,
      fmax = b.attic ? F : F - 1;
    if (!o.dirt) deco(o.tile ? 'stone' : 'wood', x, 0.0, z, nx * 2 - 0.5, 0.12, nz * 2 - 0.5, o.tile || '#7d5c3c');
    for (let f = 1; f <= fmax; f++) {
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) {
          if ((hasS && i === 0 && (j === 1 || j === 2)) || (o.mezz && j > nz * 0.45)) continue;
          const cx = x + (i - (nx - 1) / 2) * 2,
            cz = z + (j - (nz - 1) / 2) * 2,
            xa = max(cx - 1, x - nx + 0.2),
            xb = min(cx + 1, x + nx - 0.2),
            za = max(cz - 1, z - nz + 0.2),
            zb = min(cz + 1, z + nz - 0.2);
          add('wood', (xa + xb) / 2, f * 3 + 0.09, (za + zb) / 2, xb - xa, 0.22, zb - za, '#86643f', {bld: b, br: 1});
        }
      if (hasS) {
        vstairs(b, X0, Z0, fl(f - 1), fl(f));
        add('wood', x - nx + 2, fl(f) + 0.5, z - nz + 4, 0.07, 0.95, 3.9, '#6b4a2c', {br: 1});
      }
      if (o.mezz) add('wood', x + 1, fl(f) + 0.45, z - nz + floor(nz * 0.45 + 1) * 2, nx * 2 - 3, 0.09, 0.08, '#6b4a2c', {br: 1});
      for (let k = 0; k < nx; k += 1)
        deco(
          'wood',
          x + (k - (nx - 1) / 2) * 2,
          f * 3 - 0.12,
          z + (o.mezz ? -nz * 0.5 : 0),
          0.18,
          0.22,
          o.mezz ? nz - 0.5 : nz * 2 - 0.5,
          '#5d3f24'
        );
    }
    // toiture
    const kn = 0.95,
      sl = o.sl || 0.82,
      pr = u => kn + (S - abs(u)) * sl,
      sL = hypot(S + 0.45, (S + 0.45) * sl),
      an = Math.atan(sl),
      rg = new T.Group();
    for (const s of [-1, 1]) {
      const g = new T.BoxGeometry(ax ? Lr * 2 + 1 : sL, 0.16, ax ? sL : Lr * 2 + 1),
        r = new T.Mesh(g, BM.tuile);
      const um = ((S + 0.45) / 2) * s,
        ym = yT + kn + (S - abs(um)) * sl + 0.1;
      r.position.set(ax ? x : x + um, ym, ax ? z + um : z);
      ax ? (r.rotation.x = s * an) : (r.rotation.z = -s * an);
      r.userData.c = 1;
      const cc = C(o.roof || pick(['#f0603c', '#e8503a', '#f5834a', '#d9484a']));
      r.material = BM.tuile.clone();
      r.material.onBeforeCompile = BM.tuile.onBeforeCompile;
      r.material.customProgramCacheKey = BM.tuile.customProgramCacheKey;
      r.material.color = cc;
      rg.add(r);
      for (let k = 0; k < 6; k++) {
        const u = (s * S * (k + 0.5)) / 6;
        b.all.push(
          box(
            'stone',
            ax ? x : x + u,
            yT + pr(u) - 0.02,
            ax ? z + u : z,
            ax ? Lr * 2 : S / 6 + 0.06,
            0.3,
            ax ? S / 6 + 0.06 : Lr * 2,
            o.roof || '#96492f',
            {ghost: 1, br: 1, bld: b}
          )
        );
      }
    }
    const rb_ = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, Lr * 2 + 1, 8), rg.children[0].material);
    rb_.rotation[ax ? 'z' : 'x'] = PI / 2;
    rb_.position.set(x, yT + pr(0) + 0.18, z);
    rg.add(rb_);
    // mur de comble sous les deux pentes
    for (const s of [-1, 1])
      for (let i = 0; i < Lr; i++) {
        const u = (i - (Lr - 1) / 2) * 2;
        b.all.push(
          box(m, ax ? x + u : x + s * (S - 0.2), yT + kn / 2, ax ? z + s * (S - 0.2) : z + u, ax ? 2 : 0.4, kn + 0.04, ax ? 0.4 : 2, col, {
            br: 1,
            bld: b
          })
        );
      }
    for (const s of [-1, 1]) {
      const sh = new T.Shape();
      sh.moveTo(-S, 0);
      sh.lineTo(S, 0);
      sh.lineTo(S, kn);
      sh.lineTo(0, pr(0));
      sh.lineTo(-S, kn);
      const hw = b.attic || o.eye,
        h0 = 0.95,
        h1 = 1.95;
      if (hw) {
        const q = new T.Path();
        q.moveTo(-0.55, h0);
        q.lineTo(-0.55, h1);
        q.lineTo(0.55, h1);
        q.lineTo(0.55, h0);
        sh.holes.push(q);
      }
      const g = new T.ExtrudeGeometry(sh, {depth: 0.4, bevelEnabled: false}),
        p = new T.Mesh(g, BM[m].clone());
      p.material.onBeforeCompile = BM[m].onBeforeCompile;
      p.material.customProgramCacheKey = BM[m].customProgramCacheKey;
      p.material.color = C(col);
      ax ? ((p.rotation.y = PI / 2), p.position.set(x + s * (Lr - 0.2) - 0.2, yT, z)) : p.position.set(x, yT, z + s * (Lr - 0.2) - 0.2);
      rg.add(p);
      const c = (u, w, y, h) =>
        h > 0.05 &&
        b.all.push(
          box(
            'stone',
            ax ? x + s * (Lr - 0.2) : x + u,
            yT + y + h / 2,
            ax ? z + u : z + s * (Lr - 0.2),
            ax ? 0.4 : w,
            h,
            ax ? w : 0.4,
            col,
            {ghost: 1, br: 1, bld: b}
          )
        );
      for (let k = 0; k < 4; k++)
        for (const t of [-1, 1]) {
          const w = (S - 0.55) / 4,
            u = t * (0.55 + w * (k + 0.5));
          c(u, w, 0, pr(u));
        }
      if (hw) {
        c(0, 1.1, 0, h0);
        c(0, 1.1, h1, pr(0) - h1);
      } else c(0, 1.1, 0, pr(0));
    }
    // planches de rive et charpente apparente sur les pignons
    {
      const k = new Mk(),
        cF = C(FR),
        cT = C(TC);
      for (const e of [-1, 1]) {
        const yw = ax ? (e > 0 ? PI / 2 : -PI / 2) : e > 0 ? 0 : PI,
          lz = ax ? -e : e,
          P = (u, y, w, h, d, c, out, rz = 0) =>
            k.add(new T.BoxGeometry(w, h, d), 'x', ax ? x + e * (Lr + out) : x + u, y, ax ? z + u : z + e * (Lr + out), 0, yw, rz, c);
        for (const t of [-1, 1]) {
          const u = (t * (S + 0.45)) / 2;
          P(u, yT + kn + (S - abs(u)) * sl + 0.06, sL + 0.14, 0.32, 0.1, cF, 0.52, -an * t * lz);
          if (tim) P(t * S * 0.5, yT + kn + S * 0.5 * sl - 0.42, hypot(S, S * sl) - 0.3, 0.17, 0.1, cT, 0.03, -an * t * lz);
        }
        if (tim) {
          P(0, yT + 0.06, S * 2 - 0.1, 0.22, 0.12, cT, 0.035);
          const yc = 2.12,
            wc = (S - (yc - kn) / sl) * 2 - 0.3;
          if (wc > 1.4) P(0, yT + yc, wc, 0.17, 0.11, cT, 0.033);
          const hr = pr(0) - yc - 0.35;
          if (hr > 0.3) P(0, yT + yc + hr / 2 + 0.05, 0.17, hr, 0.11, cT, 0.032);
          for (const t of [-1, 1]) {
            P(t * 0.72, yT + 1.05, 0.15, 2, 0.11, cT, 0.032);
            const u2 = S * 0.62,
              h2 = pr(u2) - 0.35;
            if (h2 > 0.5) P(t * u2, yT + h2 / 2, 0.15, h2, 0.11, cT, 0.032);
          }
        }
        if (b.attic || o.eye) {
          for (const t of [-1, 1]) P(t * 0.58, yT + 1.45, 0.14, 1.16, 0.14, cF, 0.05);
          P(0, yT + 2.0, 1.3, 0.14, 0.15, cF, 0.05);
          P(0, yT + 0.92, 1.4, 0.14, 0.22, cF, 0.08);
        }
      }
      rg.add(new T.Mesh(k.geo(k.m.get('x')), ornM));
    }
    rg.traverse(q => {
      if (q.isMesh) q.castShadow = q.receiveShadow = true;
    });
    G.add(rg);
    b.roofM = rg;
    if (!o.nochim) {
      const cx = ax ? x + (Lr - 1.1) : x + S * 0.3,
        cz = ax ? z + S * 0.25 : z + (Lr - 1.1);
      deco('pierre', cx, yT + pr(S * 0.28) + 0.7, cz, 0.85, 2.1, 0.85, '#a8916c');
      deco('stone', cx, yT + pr(S * 0.28) + 1.8, cz, 1, 0.14, 1, '#8c6a50');
      if (o.fume) smokes.push(V(cx, yT + pr(S * 0.28) + 2, cz));
    }
    // intérieur
    if (!o.hall) {
      const cut = nx >= 5 ? floor(nx * 0.55) : 0;
      for (let f = 0; f < F; f++) {
        if (cut)
          for (let j = 0; j < nz; j++) {
            if (j === (f % 2 ? 1 : nz - 2)) continue;
            add('mur', x - nx + cut * 2, fl(f) + 1.38, z + (j - (nz - 1) / 2) * 2, 0.16, 2.75, 2, '#e0d4bb', {br: 1});
          }
        const n = (nx * nz) / 4.2;
        for (let k = 0; k < n; k++) {
          const i = 1 + floor(R() * (nx - 1)),
            j = floor(R() * nz);
          if (
            ((j === 0 || j === nz - 1 || i === nx - 1) && !f && R() < 0.7) ||
            (cut && (i === cut || i === cut - 1) && j === (f % 2 ? 1 : nz - 2)) ||
            (i === 1 && j < 4) ||
            (!f && (fr % 2 ? j === di : i === di))
          )
            continue;
          const px = x + (i - (nx - 1) / 2) * 2 + (i % 2 ? 0.4 : -0.4),
            pz = z + (j - (nz - 1) / 2) * 2 + (j % 2 ? -0.4 : 0.4),
            t = R(),
            yw = R() < 0.5 ? 0 : PI / 2,
            bs = fl(f);
          if (t < 0.24) {
            add('wood', px, bs + 0.74, pz, 1.5, 0.08, 0.85, '#8a6238', {br: 1, yaw: yw});
            for (const q of [-0.62, 0.62]) deco('wood', px + (yw ? 0 : q), bs + 0.36, pz + (yw ? q : 0), 0.09, 0.72, 0.09, '#6b4a2c');
          } else if (t < 0.42) {
            add('wood', px, bs + 0.98, pz, 0.55, 1.96, 1.2, pick(['#6b4a2c', '#7d5634']), {br: 1, yaw: yw});
            deco('wood', px, bs + 1.98, pz, yw ? 1.3 : 0.64, 0.08, yw ? 0.64 : 1.3, '#54371f');
          } else if (t < 0.62) {
            add('wood', px, bs + 0.24, pz, 1.1, 0.44, 1.95, '#6b4a2c', {br: 1, yaw: yw});
            deco('bag', px, bs + 0.52, pz, yw ? 1.85 : 1, 0.2, yw ? 1 : 1.85, pick(['#c9c2b0', '#8a4a42', '#5d7488']));
          } else if (t < 0.8) crateV(px, pz, rr(0.6, 0.95), bs);
          else {
            add('wood', px, bs + 0.42, pz, 0.95, 0.84, 0.5, '#8b7a5c', {br: 1, yaw: yw});
            deco('stone', px, bs + 0.87, pz, yw ? 0.56 : 1, 0.06, yw ? 1 : 0.56, '#cfc8b8');
          }
        }
      }
    }
    if (b.attic)
      for (let k = 0; k < nx * 0.7; k++) crateV(x + rr(-nx * 0.5, nx - 1.4), z + rr(-0.6, 0.6) * (ax ? 1 : nz * 0.6), rr(0.5, 0.85), fl(F));
    b.F = F + (b.attic ? 1 : 0);
    b.n = b.w.length;
    return b;
  }
  const crateV = (x, z, s, y) => box('wood', x, y + s / 2, z, s, s, s, pick(['#a98a5c', '#94744a']), {br: 1, yaw: R()});
  /* tour carrée à escaliers : clocher et moulin */
  function tour(x, z, h, o = {}) {
    const I = 2.35,
      nf = Math.ceil(h / 2.4),
      T_ = {x, z, h: nf * 2.4, I, y: o.y || 0};
    MC.tours.push(T_);
    const y0 = T_.y;
    FP.push([x - 3, z - 3, x + 3, z + 3]);
    for (let k = 0; k < nf; k++) {
      const s = k % 4,
        yb = y0 + k * 2.4 + (k ? 0 : 0.02),
        n = 7,
        run = 0.36;
      const d = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0]
      ][s]; // côté longé
      const along = [
          [1, 0],
          [0, 1],
          [-1, 0],
          [0, -1]
        ][s],
        lx = x + d[0] * (I - 0.55),
        lz = z + d[1] * (I - 0.55);
      for (let i = 0; i < n; i++) {
        const u = -I + 1.25 + i * run + 0.1,
          t = yb + (2.4 * (i + 1)) / (n + 1);
        box(
          'wood',
          lx + along[0] * u,
          t - 0.12,
          lz + along[1] * u,
          along[0] ? run + 0.05 : 1.1,
          0.24,
          along[0] ? 1.1 : run + 0.05,
          '#76522f',
          {hard: 1}
        );
      }
      const cx = x + (d[0] + along[0]) * (I - 0.55),
        cz = z + (d[1] + along[1]) * (I - 0.55);
      box('wood', cx, yb + 2.4 - 0.1, cz, 1.12, 0.2, 1.12, '#86643f', {hard: 1});
    }
    const e = nf % 4,
      yt = y0 + nf * 2.4;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const w = (I * 2) / 3,
          px = i * w,
          pz = j * w,
          sd = (nf - 1) % 4,
          dd = [
            [0, -1],
            [1, 0],
            [0, 1],
            [-1, 0]
          ][sd],
          al = [
            [1, 0],
            [0, 1],
            [-1, 0],
            [0, -1]
          ][sd];
        const pos = px * dd[0] + pz * dd[1],
          q = px * al[0] + pz * al[1];
        if (pos > 0.5) continue;
        box('wood', x + px, yt - 0.1, z + pz, w, 0.2, w, '#86643f', {hard: 1});
      }
    T_.top = yt;
    return T_;
  }
  /* ---- le village ---- */
  maison(-23.3, -31.8, 6, 4, 1, {front: 0, ph: 1, fume: 1});
  maison(-29.7, -16.5, 5, 4, 2, {front: 1, m: 'mur', col: '#f7cf9a'});
  maison(-32.8, 3.5, 5, 4, 1, {front: 1});
  maison(-14.3, 13, 6, 4, 1, {front: 1, ph: 1, m: 'mur', col: '#f4b9a0'});
  maison(-20.3, 29.5, 5, 4, 2, {front: 1});
  maison(14.5, -34, 6, 4, 2, {front: 3, ph: 1});
  maison(37.3, -20, 5, 5, 1, {front: 0, m: 'mur', col: '#bfe3cf', fume: 1});
  maison(14.6, 28.5, 6, 4, 1, {front: 3});
  maison(44.7, 9.3, 6, 4, 2, {front: 2, ph: 1, m: 'mur', col: '#ffdf8c'});
  maison(28, 19.5, 5, 4, 1, {front: 2});
  maison(-12.5, -45.6, 5, 4, 1, {front: 1, m: 'mur', col: '#c3dcf2'});
  const gd = maison(24.5, -14.5, 5, 6, 2, {front: 0, m: 'mur', sobre: 1, col: '#fdf3dd', vol: '#2f6fc4', roof: '#5d7fa8', tile: '#8f8a80'});
  const ds = maison(15.5, 8.2, 6, 4, 1, {front: 2, m: 'mur', sobre: 1, col: '#f4fbf2', vol: '#35b07a', tile: '#b9b4a6', ph: 1});
  function panneau(t, bg, x, y, z, w, yaw, croix) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, w / 6),
      new T.MeshStandardMaterial({
        roughness: 0.7,
        map: (() => {
          const q = tex(8, () => {}),
            c = document.createElement('canvas');
          c.width = 768;
          c.height = 128;
          const g = c.getContext('2d');
          g.fillStyle = bg;
          g.fillRect(0, 0, 768, 128);
          g.strokeStyle = 'rgba(255,255,255,.5)';
          g.lineWidth = 5;
          g.strokeRect(9, 9, 750, 110);
          g.fillStyle = '#f4efdf';
          g.font = '700 66px "Arial Rounded MT Bold","Trebuchet MS",sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(t, 384, 68, 700);
          q.image = c;
          q.encoding = T.sRGBEncoding;
          q.needsUpdate = true;
          return q;
        })()
      })
    );
    m.position.set(x, y, z);
    m.rotation.y = yaw;
    G.add(m);
    if (croix)
      for (const [a, b] of [
        [0.75, 0.25],
        [0.25, 0.75]
      ])
        deco('steel', x + cos(yaw) * w * 0.62, y + 0.35, z - sin(yaw) * w * 0.62, a, b, 0.14, '#2a9a5c', yaw);
  }
  panneau('GENDARMERIE', '#1f3f73', 24.5, 2.72, -8.36, 4.4, 0);
  panneau('DISPENSAIRE', '#2c7a55', 15.5, 2.72, 4.06, 3.8, PI, 1);
  deco('steel', 29.9, 3.2, -7.6, 0.07, 6.4, 0.07, '#c9ccc6');
  [['#24408e'], ['#f1efe6'], ['#c23a2c']].forEach(([c], i) => deco('steel', 30.15 + i * 0.42, 5.8, -7.6, 0.42, 0.85, 0.03, c));
  /* église */
  {
    const ch = maison(-10, -20, 4, 8, 2, {
      front: 0,
      attic: false,
      nost: 1,
      hall: 1,
      nochim: 1,
      sl: 1.05,
      roof: '#5d7fa8',
      tile: '#b9ae98',
      col: '#f3e4c2',
      one: 1,
      vol: '#8a5632'
    });
    for (let i = 0; i < 5; i++)
      for (const s of [-1, 1]) {
        box('wood', -10 + s * 1.75, 0.28, -15.5 - i * 1.7, 2, 0.44, 0.42, '#6b4a2c', {br: 1});
        deco('wood', -10 + s * 1.75, 0.72, -15.3 - i * 1.7, 2, 0.5, 0.07, '#6b4a2c');
      }
    box('stone', -10, 0.55, -26.2, 2.2, 1.05, 0.9, '#cfc4ac');
    deco('wood', -10, 3.2, -27.4, 0.16, 2.4, 0.12, '#4b3320');
    deco('wood', -10, 3.7, -27.4, 1.3, 0.16, 0.12, '#4b3320');
    for (const s of [-1, 1])
      for (let k = 0; k < (s < 0 ? 3 : 4); k++) {
        box('pierre', -10 + s * 4.35, 1.6, -26.4 + k * 4.2, 0.7, 3.2, 0.8, '#bfae8c');
      }
    const t = tour(-10, -32, 12.2);
    const W = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0]
    ];
    for (let y = 0; y < 18; y += 1.5)
      for (const [a, b] of W)
        for (const k of [-1, 0, 1]) {
          const op = (k === 0 && ((y > 12.8 && y < 16.4) || y === 4.5 || y === 9)) || (b === 1 && k === 0 && y < 2);
          if (op) continue;
          box(
            'pierre',
            -10 + a * 2.65 + (b ? k * 1.87 : 0),
            y + 0.75,
            -32 + b * 2.65 + (a ? k * 1.87 : 0),
            a ? 0.55 : 1.87,
            1.5,
            a ? 1.87 : 0.55,
            '#f0dfba'
          );
        }
    deco('stone', -10, 12.6, -32, 6.3, 0.25, 6.3, '#ddd0b4');
    deco('stone', -10, 18.1, -32, 6.4, 0.3, 6.4, '#ddd0b4');
    const sp = new T.Mesh(new T.ConeGeometry(4.3, 8.5, 4), BM.tuile.clone());
    sp.material.onBeforeCompile = BM.tuile.onBeforeCompile;
    sp.material.customProgramCacheKey = BM.tuile.customProgramCacheKey;
    sp.material.color = C('#4f719c');
    add3(sp, -10, 22.4, -32, PI / 4);
    deco('steel', -10, 27.3, -32, 0.09, 1.6, 0.09, '#c9a44a');
    deco('steel', -10, 27.5, -32, 0.8, 0.09, 0.09, '#c9a44a');
    const bell = new Mk()
      .add(
        new T.LatheGeometry(
          [
            [0, 0.9],
            [0.28, 0.86],
            [0.36, 0.5],
            [0.5, 0.1],
            [0.66, 0]
          ].map(p => new T.Vector2(...p)),
          20
        ),
        S('#a57a35', 0.35, 0.85)
      )
      .out();
    add3(bell, -10, 15.7, -32);
    box('wood', -10, 16.75, -32, 4.8, 0.22, 0.22, '#5d3f24');
    // passage entre nef et clocher
    for (const e of bx) if (e.bld === ch && e.wall && e.key === '0_2_' + 2 && e.row < 2) e.kill = 1;
    for (let k = 0; k < 7; k++) {
      const s = k % 2 ? 1 : -1;
      box('stone', -18.5 + k * 0.2, 0.45, -24 - k * 2.1, 0.55, 0.9, 0.16, '#a7a08e', {yaw: 0.1 * s});
      deco('stone', -20.4, 0.4, -24.6 - k * 2, 0.5, 0.8, 0.15, '#9b9482');
    }
  }
  /* moulin */
  {
    const mx = -70,
      mz = -65,
      y = 5.35;
    const t = tour(mx, mz, 7.2, {y});
    const n = 10,
      r = 3.75;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI + PI / n,
        c = cos(a),
        s = sin(a);
      for (let k = 0; k < 7; k++) {
        const yy = k * 1.45,
          d = i === 2,
          w = ((i === 0 || i === 5 || i === 7) && (k === 2 || k === 5)) || (k === 5 && i % 2 === 0);
        if ((d && k < 2) || w) continue;
        const q = r * (1 - k * 0.018);
        box('pierre', mx + c * q, y + yy + 0.72, mz + s * q, 0.45, 1.46, 2.42 * (1 - k * 0.018), '#d8cbb0', {yaw: -a});
      }
    }
    const cap = new T.Mesh(new T.ConeGeometry(4.3, 3, 20), BM.wood.clone());
    cap.material.onBeforeCompile = BM.wood.onBeforeCompile;
    cap.material.customProgramCacheKey = BM.wood.customProgramCacheKey;
    cap.material.color = C('#5b4532');
    add3(cap, mx, y + 11.6, mz);
    const sails = new T.Group();
    for (let i = 0; i < 4; i++) {
      const k = new Mk().add(rb(0.16, 7.6, 0.14, 0.02), S('#6b4a2c', 0.9, 0), 0, 3.8, 0);
      for (let j = 0; j < 8; j++) k.add(rb(1.5, 0.06, 0.06, 0.01), S('#6b4a2c', 0.9, 0), 0.55, 1.5 + j * 0.82, 0);
      k.add(rb(1.25, 5.9, 0.025, 0.005), S('#d9cfb6', 0.95, 0), 0.62, 4.4, -0.04);
      const q = k.out();
      q.rotation.z = (i * PI) / 2;
      sails.add(q);
    }
    add3(sails, mx, y + 9.6, mz + 4.6);
    MC.sails = sails;
    const hub = new Mk().add(cy(0.22, 1.8), S('#4b3320', 0.9, 0)).out();
    add3(hub, mx, y + 9.6, mz + 3.9);
  }
  /* ferme */
  {
    maison(51, -75, 10, 6, 1, {
      front: 0,
      m: 'wood',
      col: '#c8442f',
      hall: 1,
      gate: 1,
      mezz: 1,
      blind: 1,
      dirt: 1,
      nochim: 1,
      sl: 0.7,
      roof: '#7b6a62'
    });
    maison(75, -71, 6, 10, 1, {front: 3, col: '#f1dcae', hall: 1, gate: 1, dirt: 1, nochim: 1, attic: false, nost: 1, sl: 0.6});
    maison(50, -52.3, 7, 4, 1, {front: 2, fume: 1, ph: 1});
    for (const z of [-54, -46.4]) {
      const k = new Mk()
        .add(new T.CylinderGeometry(2.6, 2.6, 9, 28), S('#b8bcb8', 0.45, 0.6), 0, 4.5, 0)
        .add(new T.SphereGeometry(2.6, 28, 10, 0, PI * 2, 0, PI / 2), S('#a9adaa', 0.4, 0.65), 0, 9, 0);
      for (let i = 0; i < 9; i++) k.add(new T.TorusGeometry(2.62, 0.04, 6, 36), S('#8d918f', 0.5, 0.6), 0, 0.6 + i, 0, PI / 2);
      add3(k.out(), 86, 0, z);
      box('steel', 86, 5, z, 4.6, 10, 3, '#000', {ghost: 1});
      box('steel', 86, 5, z, 3, 10, 4.6, '#000', {ghost: 1});
      FP.push([83, z - 3, 89, z + 3]);
    }
    const bale = new T.CylinderGeometry(0.75, 0.75, 1.2, 22);
    bale.rotateZ(PI / 2);
    const bl = [];
    for (const [x, z, y] of [
      [44, -72, 0],
      [45.3, -72, 0],
      [44.6, -72, 1.35],
      [58, -79, 0],
      [58, -77.4, 0],
      [56, -60, 0],
      [38, -58, 0],
      [63, -58, 0.0],
      [-52, -32, 0],
      [-44, -58, 0],
      [-86, -28, 0],
      [24, -60, 0],
      [-30, -70, 0],
      [88, 34, 0],
      [-58, 30, 0],
      [30, 58, 0]
    ])
      bl.push([x, z, y]);
    const bi = new T.InstancedMesh(bale, mat({color: C('#ffcf4a')}, 'paille'), bl.length);
    bl.forEach(([x, z, y], i) => {
      const h = H(x, z) + y + 0.74;
      _o.position.set(x, h, z);
      _o.rotation.set(0, y ? 0 : R() * 3, 0);
      _o.scale.setScalar(1);
      _o.updateMatrix();
      bi.setMatrixAt(i, _o.matrix);
      box('bag', x, h, z, 1.25, 1.45, 1.25, '#000', {ghost: 1, yaw: _o.rotation.y});
      FP.push([x - 1, z - 1, x + 1, z + 1]);
    });
    bi.castShadow = bi.receiveShadow = true;
    bi.frustumCulled = false;
    G.add(bi);
    // tracteur et remorque
    const rd = S('#a5341f', 0.45, 0.25),
      bk = S('#17181a', 0.9, 0),
      gy = S('#5a5f60', 0.5, 0.5),
      k = new Mk()
        .add(rb(2, 0.75, 0.8, 0.1), rd, 0.95, 1.25, 0)
        .add(rb(0.12, 0.6, 0.62, 0.04), gy, 1.98, 1.22, 0)
        .add(rb(1.5, 0.35, 1.1, 0.06), gy, -0.4, 0.95, 0)
        .add(rb(0.55, 0.14, 0.5, 0.05), bk, -0.75, 1.45, 0)
        .add(rb(0.12, 0.5, 0.5, 0.04), bk, -1.02, 1.72, 0)
        .add(cy(0.045, 0.95), gy, 1.35, 2, 0.2, PI / 2)
        .add(new T.TorusGeometry(0.2, 0.025, 8, 20), bk, -0.12, 1.72, 0, 0, PI / 2, 0.5);
    for (const s of [-1, 1]) {
      k.add(cy(0.8, 0.42, 0.8, 26), bk, -0.75, 0.8, s * 0.82)
        .add(cy(0.44, 0.44, 0.44, 18), S('#c9a22c', 0.6, 0.2), -0.75, 0.8, s * 0.82)
        .add(cy(0.42, 0.26, 0.42, 22), bk, 1.45, 0.42, s * 0.68)
        .add(cy(0.22, 0.28, 0.22, 16), S('#c9a22c', 0.6, 0.2), 1.45, 0.42, s * 0.68)
        .add(rb(1.25, 0.07, 0.5, 0.03), rd, -0.75, 1.68, s * 0.82)
        .add(rb(0.05, 1.15, 0.05, 0.01), gy, -1.3, 2.1, s * 0.6)
        .add(rb(0.05, 1.15, 0.05, 0.01), gy, 0.1, 2.1, s * 0.6);
    }
    k.add(rb(1.7, 0.07, 1.45, 0.03), rd, -0.6, 2.7, 0);
    add3(k.out(), 62, 0, -56.5, 0.5);
    box('steel', 62, 0.95, -56.5, 3.6, 1.5, 2, '#000', {ghost: 1, yaw: 0.5});
    box('steel', 61.5, 2.7, -56.2, 1.6, 0.1, 1.4, '#000', {ghost: 1, yaw: 0.5});
    box('wood', 36.5, 0.95, -78, 4.2, 0.8, 2, '#7d5a3a', {yaw: 1.4});
    for (const s of [-1, 1]) deco('steel', 36.5 + s * 0.95, 0.4, -78, 0.25, 0.8, 0.8, '#1a1a1a');
  }
  /* garage */
  {
    const b = maison(76, -17, 8, 5, 1, {
      front: 0,
      m: 'mur',
      col: '#e9f1f4',
      hall: 1,
      gate: 1,
      attic: false,
      nost: 1,
      nochim: 1,
      sl: 0.42,
      roof: '#e2553f',
      tile: '#8d8f90',
      vol: '#e2553f'
    });
    panneau('GARAGE DU LAC', '#8c2f1f', 76, 3.05, -11.86, 6, 0);
    box('stone', 78, 3.7, 2.6, 9, 0.32, 6, '#dcd5c2');
    deco('steel', 78, 3.7, 2.6, 9.1, 0.16, 6.1, '#a8321f');
    for (const s of [-1, 1]) for (const t of [-1, 1]) box('steel', 78 + s * 3.9, 1.8, 2.6 + t * 2.4, 0.22, 3.6, 0.22, '#d8d6cf');
    box('stone', 78, 0.1, 2.6, 4.6, 0.2, 1.2, '#a5a196');
    for (const s of [-1, 1]) {
      box('steel', 78 + s * 1.1, 1, 2.6, 0.75, 1.6, 0.6, '#b8402c');
      deco('steel', 78 + s * 1.1, 1.45, 2.6, 0.5, 0.4, 0.64, '#e8e2cc');
    }
    barrel(70.4, -10.6, 1);
    barrel(71.1, -10.4, 0);
    barrel(82.6, -10.8, 1);
    for (const [x, z] of [
      [72, -19],
      [73, -20.4],
      [80.6, -21]
    ])
      crateV(x, z, 0.9, 0.06);
    box('steel', 80, 0.55, -16, 2.6, 1.1, 0.9, '#7d3a26');
    FP.push([73, -1, 83, 6]);
  }
  /* cabane, ponton, barque */
  maison(-37.5, 58.6, 3, 3, 1, {
    front: 3,
    m: 'wood',
    col: '#4f9fb8',
    attic: false,
    nost: 1,
    nochim: 1,
    one: 1,
    sl: 0.7,
    hall: 1,
    roof: '#5d5348'
  });
  {
    for (let i = 0; i < 9; i++) box('wood', -45 - i * 1.32, 0.12, 60, 1.26, 0.14, 1.9, i % 2 ? '#8d7049' : '#7d6340');
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) deco('wood', -46 - i * 2.4, -0.5, 60 + s * 0.95, 0.16, 2, 0.16, '#5d452b');
    const sh = new T.Shape();
    sh.moveTo(-1.7, -0.55);
    sh.quadraticCurveTo(0.9, -0.75, 1.95, 0);
    sh.quadraticCurveTo(0.9, 0.75, -1.7, 0.55);
    const hu = new T.ExtrudeGeometry(sh, {depth: 0.42, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.05, bevelSegments: 2});
    hu.rotateX(-PI / 2);
    const k = new Mk().add(hu, S('#2f5d5a', 0.7, 0), 0, 0, 0);
    const si = new T.ExtrudeGeometry(sh, {depth: 0.03, bevelEnabled: false});
    si.rotateX(-PI / 2);
    si.scale(0.9, 1, 0.86);
    k.add(si, S('#8a6a44', 0.9, 0), 0, 0.48, 0)
      .add(rb(0.28, 0.05, 1.05, 0.01), S('#a5824f', 0.9, 0), -0.6, 0.55, 0)
      .add(rb(0.28, 0.05, 1.1, 0.01), S('#a5824f', 0.9, 0), 0.5, 0.55, 0)
      .add(cp(0.03, 2.2), S('#a5824f', 0.9, 0), 0, 0.62, 0.35, 0, 0.25, PI / 2);
    MC.boat = add3(k.out(), -55.4, WATER - 0.12, 62.6, 0.35);
    box('wood', -55.4, -0.15, 62.6, 3.6, 0.6, 1.2, '#000', {ghost: 1, yaw: 0.35});
  }
  /* souterrain : murs, plafond, éclairage */
  {
    const d = MC.dep,
      q = 0.5,
      on = (i, j) => d(-34 + (i + 0.5) * q, -18 + (j + 0.5) * q) > 0,
      NI = 42,
      NJ = 136,
      wl = (x, z, w, l) => {
        const dd = d(x + (w < l ? 0.4 : 0), z + (w < l ? 0 : 0.4)) || d(x - (w < l ? 0.4 : 0), z - (w < l ? 0 : 0.4)),
          cov = dd > 2.85,
          top = cov ? -0.02 : 0.95;
        box('pierre', x, (top - 3.3) / 2, z, w, top + 3.3, l, '#9c8a6c');
      };
    for (let j = 0; j < NJ; j++)
      for (let i = 0; i < NI; i++) {
        if (!on(i, j)) continue;
        const x = -34 + (i + 0.5) * q,
          z = -18 + (j + 0.5) * q,
          e = (a, b) => !on(i + a, j + b);
        const open = d(x, z) < 0.35;
        if (e(1, 0) && !(open && x > -16.2)) wl(x + q / 2 - 0.02, z, 0.36, q + 0.02);
        if (e(-1, 0)) wl(x - q / 2 + 0.02, z, 0.36, q + 0.02);
        if (e(0, 1) && !(open && z > 47)) wl(x, z + q / 2 - 0.02, q + 0.02, 0.36);
        if (e(0, -1)) wl(x, z - q / 2 + 0.02, q + 0.02, 0.36);
      }
    for (const [a, b, c, e, f] of MC.TR) {
      const nx = max(1, Math.round((c - a + 3) / 2)),
        nz = max(1, Math.round((e - b + 3) / 2));
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) {
          const w = (c - a + 3) / nx,
            l = (e - b + 3) / nz,
            x = a - 1.5 + w * (i + 0.5),
            z = b - 1.5 + l * (j + 0.5),
            cx = clamp(x, a + 0.1, c - 0.1),
            cz = clamp(z, b + 0.1, e - 0.1);
          if (
            min(
              ...[
                [-1, -1],
                [1, -1],
                [-1, 1],
                [1, 1]
              ].map(([p, q]) => d(clamp(x + (p * w) / 2, a + 0.1, c - 0.1), clamp(z + (q * l) / 2, b + 0.1, e - 0.1)))
            ) < 2.5
          )
            continue;
          let bad = 0;
          for (let p = -1; p <= 1; p += 0.25)
            for (let q = -1; q <= 1; q += 0.25) {
              const v = d(x + (p * w) / 2, z + (q * l) / 2);
              if (v > 0 && v < 2.5) bad = 1;
            }
          if (bad) continue;
          box('stone', x, -0.18, z, w, 0.32, l, '#7f7a5c', {hard: 1});
        }
      if (!f) deco('stone', (a + c) / 2, -3.02, (b + e) / 2, c - a, 0.1, e - b, '#6b6252');
    }
    for (const [x, z] of [
      [-23, -8],
      [-23, 2],
      [-23.4, 9],
      [-23, 15],
      [-29.5, 24],
      [-29.5, 34]
    ]) {
      deco('steel', x, -0.55, z, 0.26, 0.12, 0.26, '#ffe2a8');
      const l = new T.PointLight(C('#ffb060'), 1.5, 7, 2);
      l.position.set(x, -1, z);
      l.visible = false;
      G.add(l);
      (MC.lamps || (MC.lamps = [])).push(l);
    }
    for (const [x, z] of [
      [-25.4, 7],
      [-25.4, 11.6],
      [-21.3, 11.5]
    ])
      crateV(x, z, 0.8, -3);
    for (let k = 0; k < 4; k++) box('wood', -25.7, -2.5, 8.2 + k * 0.8, 0.8, 0.8, 0.7, '#6d4628');
    for (let k = 0; k < 9; k++) deco('stone', -15.9 - k * 0.7, -0.08 - k * 0.335, -14, 0.72, 0.16, 2.4, '#8f846e');
    for (let k = 0; k < 9; k++) deco('stone', -29.5, -0.08 - k * 0.335, 47.6 - k * 0.7, 2.4, 0.16, 0.72, '#8f846e');
  }
  /* murets, haies, puits, potagers, linge, voitures */
  const muret = (x0, z0, x1, z1, h = 1, m = 'pierre', c = '#d8c8a6', w = 0.45) => {
    const L = hypot(x1 - x0, z1 - z0),
      n = max(1, Math.round(L / 2)),
      y = atan2(-(z1 - z0), x1 - x0);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        x = lerp(x0, x1, t),
        z = lerp(z0, z1, t);
      if (vroad(x, z) < 0.6 || MC.dep(x, z)) continue;
      const hh = h * (0.88 + R() * 0.2);
      box(m, x, H(x, z) + hh / 2 - 0.05, z, L / n + 0.04, hh, w, c, {yaw: y, br: 1});
      if (m === 'pierre') deco('stone', x, H(x, z) + hh - 0.03, z, L / n + 0.06, 0.09, w + 0.1, '#cbbd9d', y);
    }
  };
  const haies = [];
  const haie = (x0, z0, x1, z1, h = 1.5) => {
    const L = hypot(x1 - x0, z1 - z0),
      n = max(1, Math.round(L / 1.1));
    for (let i = 0; i <= n; i++) {
      const x = lerp(x0, x1, i / n),
        z = lerp(z0, z1, i / n);
      if (vroad(x, z) < 1.2 || FP.some(([a, b, c, d]) => x > a - 0.6 && x < c + 0.6 && z > b - 0.6 && z < d + 0.6)) continue;
      haies.push([x, z, h]);
    }
  };
  muret(-19, -37, -5, -37);
  muret(-19.4, -36, -19.4, -22);
  muret(-4.6, -37, -4.6, -26);
  muret(5, -8, 18, -8.6);
  muret(8, -41, 8, -28);
  muret(8, -41, 22, -42);
  muret(-38, -10, -38, 8);
  muret(-7, 8.2, -7, 18, 0.9);
  muret(-20, 20, -8, 20, 0.9);
  muret(7, 14, 7, 23, 1);
  muret(7, 34, 22, 35, 1);
  muret(33, 14, 37, 14, 1);
  muret(37.5, 15, 52, 15, 1);
  muret(33, -26.5, 44, -26.5, 1);
  muret(-13, 35.5, -26, 35.5, 1);
  muret(-36, -23.5, -24, -23.5, 1);
  muret(39, -45, 60, -45, 1);
  muret(30.5, -65, 38.5, -86, 1.1);
  muret(-84, -56, -78, -49, 0.9);
  muret(-60, -50, -55, -58, 0.9);
  haie(-45, -40, -34, -44);
  haie(20, -46, 40, -38);
  haie(52, -10, 54, -30);
  haie(56, 14, 56, 34);
  haie(-42, 16, -40, 34);
  haie(-10, 48, -26, 44, 1.2);
  haie(24, 42, 46, 38);
  haie(-60, 2, -92, 10, 1.8);
  haie(38, 62, 58, 50, 1.8);
  haie(-100, -30, -60, -34, 1.6);
  haie(20, -100, 22, -72, 1.7);
  {
    const k = new Mk()
      .add(new T.CylinderGeometry(1.05, 1.12, 0.95, 20, 1, true), S('#a8987a', 0.95, 0), 0, 0.47, 0)
      .add(new T.CylinderGeometry(0.8, 0.8, 0.95, 20, 1, true), S('#6d6350', 0.95, 0), 0, 0.47, 0)
      .add(new T.RingGeometry(0.8, 1.07, 20), S('#c4b594', 0.95, 0), 0, 0.95, 0, -PI / 2)
      .add(new T.CircleGeometry(0.8, 20), S('#1b2a2e', 0.1, 0.2), 0, 0.25, 0, -PI / 2);
    for (const s of [-1, 1]) k.add(rb(0.13, 2.2, 0.13, 0.02), S('#6b4a2c', 0.9, 0), s * 0.95, 1.5, 0);
    k.add(cp(0.09, 1.7), S('#6b4a2c', 0.9, 0), 0, 2.1, 0, 0, 0, PI / 2)
      .add(rb(2.5, 0.08, 1, 0.02), S('#96492f', 0.9, 0), 0, 2.75, 0.42, 0.6)
      .add(rb(2.5, 0.08, 1, 0.02), S('#96492f', 0.9, 0), 0, 2.75, -0.42, -0.6)
      .add(cy(0.16, 0.3, 0.19), S('#7d8486', 0.5, 0.6), 0.1, 1.3, 0, PI / 2);
    k.m.forEach((v, m) => (m.side = T.DoubleSide));
    add3(k.out(), 5.5, 0, -16);
    box('stone', 5.5, 0.48, -16, 1.9, 0.96, 1.9, '#000', {ghost: 1});
    FP.push([4, -17.5, 7, -14.5]);
  }
  {
    box('stone', 4.6, 0.3, -24, 2.6, 0.6, 2.6, '#b5ab96');
    box('stone', 4.6, 1.7, -24, 1, 2.4, 1, '#c4bba6');
    deco('stone', 4.6, 3.4, -24, 0.6, 1.4, 0.6, '#cfc6b2');
    FP.push([3, -26, 6, -22]);
  }
  for (const [x, z, n] of [
    [-29, 14.8, 0],
    [20, -27, 1],
    [36.5, 26.5, 2],
    [-6, 28, 3]
  ]) {
    for (let i = 0; i < 4; i++) {
      deco('paille', x, 0.05, z + i * 1.05, 5, 0.2, 0.55, '#5b4028');
      for (let k = 0; k < 9; k++)
        deco('bag', x - 2.2 + k * 0.55, 0.26, z + i * 1.05, 0.34, 0.3, 0.34, pick(['#5f8a3a', '#7a9a44', '#4d7a3f']));
    }
    FP.push([x - 2.8, z - 0.6, x + 2.8, z + 3.8]);
  }
  for (const [x, z] of [
    [-33.5, -27],
    [20.5, -42.6]
  ]) {
    for (const s of [-1, 1]) deco('wood', x + s * 2.4, 1, z, 0.1, 2, 0.1, '#6b4a2c');
    deco('steel', x, 1.92, z, 4.8, 0.02, 0.02, '#ddd');
    for (let k = 0; k < 5; k++)
      deco('wood', x - 1.7 + k * 0.85, 1.5, z, 0.62, 0.8, 0.02, pick(['#e8e2d2', '#b8c4cc', '#c98a7a', '#e8e2d2']));
  }
  const cars = [];
  const vcar = (x, z, yaw, c) => {
    const y = H(x, z);
    cars.push([x, y, z, yaw, c]);
    const s = sin(yaw),
      k = cos(yaw);
    box('steel', x, y + 0.52, z, 4.3, 0.86, 1.76, '#000', {yaw, ghost: 1});
    box('steel', x - k * 0.25, y + 1.2, z + s * 0.25, 2.1, 0.6, 1.5, '#000', {yaw, ghost: 1});
    FP.push([x - 1.8, z - 1.8, x + 1.8, z + 1.8]);
  };
  vcar(6.4, -4.6, 0.12, '#a8503f');
  vcar(31, -5.9, -0.1, '#557a99');
  vcar(-5.3, 24, 1.5, '#d3c7a9');
  vcar(68.5, -4, 0.9, '#b8924c');
  vcar(83.5, -8, 1.7, '#6d9088');
  vcar(1.2, -88, 1.2, '#4a4038');
  vcar(-1.8, -91.5, 0.4, '#6a6f70');
  vcar(56, -64, -0.6, '#74835a');
  for (let i = 0; i < 4; i++)
    box('stone', -4.5 + i * 2.5, 0.45 + H(-4 + i * 2.5, -94), -94 + (i % 2) * 0.4, 2.2, 0.9, 0.6, '#b0aa9a', {yaw: rr(-0.2, 0.2)});
  bags(-2, -86, 0.1, 5);
  bags(6, 2.5, PI / 2, 4);
  bags(-12, -3.5, 0, 4);
  bags(34, 3.4, 0.2, 4);
  for (const [x, z, s] of [
    [7, -11.5, 1],
    [8.1, -11.2, 0.8],
    [-26.4, 24, 1],
    [33.6, -12.5, 1.1],
    [40.5, -46.8, 1],
    [8, 3, 1]
  ])
    crateV(x, z, s, H(x, z));
  for (const [x, z] of [
    [3.6, -28],
    [-8, -3.5],
    [7.4, 16],
    [34, -7.6],
    [-22.5, -4]
  ]) {
    box('steel', x, 2.1, z, 0.12, 4.2, 0.12, '#2f3634');
    deco('steel', x, 4.3, z, 0.34, 0.42, 0.34, '#e9dcb4');
    deco('steel', x, 4.58, z, 0.46, 0.1, 0.46, '#2f3634');
  }
  /* sol */
  {
    const n = MC.N - 1,
      g = new T.PlaneGeometry(n, n, n, n);
    g.rotateX(-PI / 2);
    const p = g.attributes.position,
      c = new Float32Array(p.count * 3),
      k = new T.Color(),
      cG = C('#74b94e'),
      cG2 = C('#9cc455'),
      cD = C('#e0b478'),
      cS = C('#d9a540'),
      cM = C('#c9a468'),
      cP = C('#dcc9a4');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i);
      p.setY(i, MC.G[i]);
      const w = ble(x, z);
      k.copy(cG).lerp(cG2, smooth(0.3, 0.7, vn(x * 0.07, z * 0.07)));
      k.lerp(cS, w);
      if (MC.lac(x, z) < 1.02) k.copy(cM);
      if (x > 31 && x < 92 && z > -86 && z < -44) k.lerp(cD, 0.55 * smooth(0.3, 0.6, vn(x * 0.12, z * 0.12)));
      c.set([k.r, k.g, k.b], i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    g.computeVertexNormals();
    const ix = g.index.array,
      o = [];
    for (let i = 0; i < ix.length; i += 3) {
      let h = 0;
      for (let t = 0; t < 3; t++) {
        const x = p.getX(ix[i + t]),
          z = p.getZ(ix[i + t]);
        for (const [a, b, e, f] of MC.TR) if (x > a - 0.2 && x < e + 0.2 && z > b - 0.2 && z < f + 0.2) h = 1;
      }
      if (!h) o.push(ix[i], ix[i + 1], ix[i + 2]);
    }
    g.setIndex(o); // carte de distances : route, place, lac, blé
    const n2 = 480,
      d = new Uint8Array(n2 * n2 * 4),
      e8 = (v, a, b) => Math.round(clamp((v - a) / (b - a), 0, 1) * 255);
    for (let j = 0; j < n2; j++)
      for (let i = 0; i < n2; i++) {
        const x = ((i + 0.5) / n2) * 240 - 120,
          z = ((j + 0.5) / n2) * 240 - 120,
          o = (j * n2 + i) * 4;
        d[o] = e8(vroad(x, z), -2, 2);
        d[o + 1] = e8(hypot((x + 1) * 0.8, z + 15) - 10.5, -2, 2);
        d[o + 2] = e8(MC.lac(x, z), 0.8, 1.2);
        d[o + 3] = e8(ble(x, z), 0, 1);
      }
    const st_ = new T.DataTexture(d, n2, n2, T.RGBAFormat);
    st_.magFilter = st_.minFilter = T.LinearFilter;
    st_.needsUpdate = true;
    MC.sm = {value: st_};
    const m = new T.Mesh(g, mat({vertexColors: true, sol: MC.sm}, 'sol'));
    m.receiveShadow = true;
    G.add(m);
    // galets au bord des chemins
    for (let i = 0; i < 2600; i++) {
      const x = hz_(i, 1) * 200 - 100,
        z = hz_(i, 2) * 200 - 100,
        v = vroad(x, z);
      if (
        v < 0.15 ||
        v > 1 ||
        ble(x, z) > 0.1 ||
        MC.dep(x, z) ||
        FP.some(([a, b, c, f]) => x > a - 0.3 && x < c + 0.3 && z > b - 0.3 && z < f + 0.3)
      )
        continue;
      const s = 0.09 + hz_(i, 3) * 0.13;
      boule(x, H(x, z) + s * 0.2, z, s * 1.3, s * 0.75, s, ['#e9dcc0', '#d2c3a3', '#c4b8a6'][i % 3]);
    }
  }
  function ble(x, z) {
    // 1 dans le champ, 0 ailleurs
    let m = smooth(1, 1.07, hypot((x - 8) / 61, (z + 2) / 45) + (vn(x * 0.06 + 2, z * 0.06) - 0.5) * 0.14);
    if (!m) return 0;
    m *= smooth(0.9, 2.2, vroad(x, z));
    m *= smooth(0, 2, max(30 - x, x - 93, -89 - z, z + 41));
    m *= smooth(0, 2, max(59 - x, x - 94, -31 - z, z - 13));
    m *= smooth(19, 22, hypot(x + 70, z + 65));
    m *= smooth(1.16, 1.24, MC.lac(x, z));
    m *= smooth(0, 3, max(43 - x, 52 - z) + (vn(x * 0.1, z * 0.1) - 0.5) * 8);
    m *= smooth(0, 1.5, max(-47 - x, x + 27, 38 - z, z - 65));
    for (const [a, b, c, d] of FP) if (x > a - 1 && x < c + 1 && z > b - 1 && z < d + 1) return 0;
    const e = max(abs(x), abs(z));
    if (e > 106) m *= smooth(0.44, 0.47, lerp(0.6, vn(x * 0.031 + 7, z * 0.031 + 2), smooth(106, 114, e)));
    return m;
  }
  /* arbres à feuillage découpé */
  {
    const lt = tex(256, (g, n) => {
      g.clearRect(0, 0, n, n);
      for (let i = 0; i < 150; i++) {
        const a = R() * 6.28,
          r = sqrt(R()) * 104,
          x = 128 + cos(a) * r,
          y = 128 + sin(a) * r,
          s = 8 + R() * 11,
          t = R() * 6.28;
        g.save();
        g.translate(x, y);
        g.rotate(t);
        const v = 185 + R() * 60;
        g.fillStyle = `rgb(${(v * 0.93) | 0},${v | 0},${(v * 0.72) | 0})`;
        g.beginPath();
        g.moveTo(-s, 0);
        g.quadraticCurveTo(0, -s * 0.62, s, 0);
        g.quadraticCurveTo(0, s * 0.62, -s, 0);
        g.fill();
        g.restore();
      }
    });
    const card = (n, f) => {
      const P = [],
        N = [],
        U = [];
      for (let i = 0; i < n; i++) {
        const [c, s] = f(i),
          d = c
            .clone()
            .sub(V(0, f.cy, 0))
            .normalize(),
          q = new T.Quaternion().setFromEuler(new T.Euler(R() * 6, R() * 6, R() * 6)),
          a = V(s, 0, 0).applyQuaternion(q),
          b = V(0, s, 0).applyQuaternion(q);
        const v = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, -1],
          [1, 1],
          [-1, 1]
        ];
        for (const [u, w] of v) {
          const p = c.clone().addScaledVector(a, u).addScaledVector(b, w);
          P.push(p.x, p.y, p.z);
          const nn = d
            .clone()
            .multiplyScalar(1.2)
            .add(V(0, 0.45, 0))
            .normalize();
          N.push(nn.x, nn.y, nn.z);
          U.push((u + 1) / 2, (w + 1) / 2);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
      return g;
    };
    const lm = new T.MeshLambertMaterial({map: lt, alphaTest: 0.42, side: T.DoubleSide});
    lm.onBeforeCompile = s => {
      s.uniforms.tt = gU;
      s.vertexShader =
        'uniform float tt;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          'vec3 transformed=position;float w_=sin(tt*1.3+position.x*1.7+position.y+instanceMatrix[3].x)*.045*max(position.y-1.,0.)*.5;transformed.x+=w_;transformed.z+=w_*.6;'
        );
      s.fragmentShader = s.fragmentShader
        .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;')
        .replace('#include <dithering_fragment>', 'gl_FragColor.a=0.;');
    };
    const fo = i => {
      const a = R() * 6.28,
        t = R(),
        r = sqrt(R()) * 2.15 * sin(PI * clamp(t * 0.9 + 0.08, 0, 1)) + 0.2;
      return [V(cos(a) * r, 2.5 + t * 4.1, sin(a) * r), rr(0.55, 0.95)];
    };
    fo.cy = 3.9;
    const fp = i => {
      const a = R() * 6.28,
        t = R(),
        r = R() * 0.85 * sin(PI * (t * 0.86 + 0.1)) + 0.06;
      return [V(cos(a) * r, 1.1 + t * 8.2, sin(a) * r), rr(0.4, 0.68)];
    };
    fp.cy = 5;
    const fh = i => [V(rr(-0.7, 0.7), rr(0.15, 0.95), rr(-0.42, 0.42)), rr(0.34, 0.55)];
    fh.cy = 0.3;
    const tk = (h, a, b) => {
      const g = new Mk().add(new T.CylinderGeometry(a, b, h, 9), 'x', 0, h / 2, 0);
      if (h < 5)
        for (let i = 0; i < 5; i++) {
          const t = i * 1.35;
          g.add(
            new T.CylinderGeometry(0.03, 0.09, 1.9, 6),
            'x',
            cos(t) * 0.6,
            2.7 + i * 0.22,
            sin(t) * 0.6,
            sin(t) * 0.75,
            0,
            -cos(t) * 0.75
          );
        }
      return g.geo(g.m.get('x'));
    };
    const L = [[], []],
      put = (k, x, z, s) => {
        if (
          vroad(x, z) < 1.4 ||
          MC.lac(x, z) < 1.08 ||
          MC.dep(x, z) ||
          FP.some(([a, b, c, d]) => x > a - 1.6 && x < c + 1.6 && z > b - 1.6 && z < d + 1.6) ||
          L.some(l => l.some(t => hypot(t[0] - x, t[1] - z) < 2.4))
        )
          return;
        L[k].push([x, z, s]);
        if (max(abs(x), abs(z)) < 106) box('wood', x, H(x, z) + 1.7, z, 0.4 * s, 3.6, 0.4 * s, '#6d5a44', {ghost: 1});
      };
    for (let i = 0; i < 190; i++) put(0, rr(42, 108), rr(54, 108), rr(0.85, 1.35));
    for (const [x, z] of [
      [-42, -26],
      [8, -50],
      [30, -32],
      [47, -34],
      [50, 26],
      [8, 42],
      [-33, 30],
      [-40, -2],
      [21, 15],
      [-3, 34],
      [-17, -52],
      [36, 2.5],
      [-22, 12],
      [60, -40],
      [92, -60],
      [-6, 6.4],
      [9.5, -19],
      [-15, -3.8]
    ])
      put(0, x, z, rr(0.8, 1.2));
    for (let i = 0; i < 34; i++) {
      const a = R() * 6.28;
      put(R() < 0.6 ? 1 : 0, -72 + cos(a) * rr(35, 41), 66 + sin(a) * rr(27, 33), rr(0.8, 1.15));
    }
    for (let i = 0; i < 16; i++) put(1, 3.2 + (i % 2 ? 5.4 : -6.6), -104 + i * 2.9 + (i % 2), 1);
    for (let i = 0; i < 150; i++) {
      const a = R() * 6.28,
        r = rr(112, 158);
      put(R() < 0.3 ? 1 : 0, cos(a) * r, sin(a) * r, rr(1, 1.6));
    }
    for (let i = 0; i < 9; i++) put(0, -84 + rr(-8, 34), -82 + rr(-6, 10), rr(0.8, 1.1));
    const bark = mat({color: C('#6b5743')}, 'wood');
    [
      [fo, 95, tk(4.4, 0.13, 0.27), ['#6fce48', '#93d64a', '#4fb84e', '#f7b83a']],
      [fp, 64, tk(7, 0.05, 0.2), ['#4fb050', '#6cc24c', '#3f9f52']]
    ].forEach(([f, n, tg, cs], k) => {
      const l = L[k],
        a = new T.InstancedMesh(tg, bark, l.length),
        b = new T.InstancedMesh(card(n, f), lm, l.length);
      l.forEach(([x, z, s], i) => {
        _o.position.set(x, H(x, z) - 0.1, z);
        _o.rotation.set(0, R() * 6.28, 0);
        _o.scale.set(s, s * rr(0.9, 1.12), s);
        _o.updateMatrix();
        a.setMatrixAt(i, _o.matrix);
        b.setMatrixAt(i, _o.matrix);
        b.setColorAt(i, C(pick(cs)).multiplyScalar(rr(0.95, 1.35)));
      });
      for (const m of [a, b]) {
        m.castShadow = m.receiveShadow = true;
        m.frustumCulled = false;
        if (m === a) {
          G.add(m);
          STV.push([m, [1, 0, 0]]);
        }
      }
    });
    const hb = new T.InstancedMesh(card(20, fh), lm, haies.length);
    haies.forEach(([x, z, h], i) => {
      const y = H(x, z);
      _o.position.set(x, y - 0.08, z);
      _o.rotation.set(0, R() * 6.28, 0);
      _o.scale.set(1, h / 1.15, 1.25);
      _o.updateMatrix();
      hb.setMatrixAt(i, _o.matrix);
      hb.setColorAt(i, C(pick(['#58b84a', '#78c84e', '#48a84c'])).multiplyScalar(rr(1, 1.3)));
      box('bag', x, y + h * 0.42, z, 1.05, h * 0.84, 1.05, '#000', {ghost: 1, feuille: 1});
    });
    hb.castShadow = hb.receiveShadow = true;
    hb.frustumCulled = false;
    MC.haies = haies;
    MC.tr = L;
  }
  finish();
  finishBarrels();
  for (const b of blds)
    for (const e of b.all)
      if (e.kill) {
        e.on = false;
        e.never = 1;
        place(e);
      }
  for (const k in vis) {
    const l = vis[k],
      im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), BM[k], l.length);
    l.forEach((a, i) => {
      a.im = im;
      a.i = i;
      poseDeco(a, 1);
      im.setColorAt(i, a[6]);
    });
    im.castShadow = im.receiveShadow = true;
    im.frustumCulled = false;
    G.add(im);
  }
  {
    const g = new T.SphereGeometry(1, 8, 5),
      im = new T.InstancedMesh(g, mat({}, 'uni'), BO.length);
    BO.forEach((a, i) => {
      a.im = im;
      a.i = i;
      poseDeco(a, 1);
      im.setColorAt(i, a[6]);
    });
    im.castShadow = im.receiveShadow = true;
    im.frustumCulled = false;
    G.add(im);
    STG.push([im, [g, g, new T.BoxGeometry(1.7, 1.7, 1.7)]]);
  }
  {
    const im = new T.InstancedMesh(
      carGeo,
      brut(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.5, metalness: 0.2, envMapIntensity: 0.8}), 8),
      cars.length
    );
    cars.forEach(([x, y, z, yaw, c], i) => {
      _o.position.set(x, y, z);
      _o.rotation.set(0, yaw, 0);
      _o.scale.setScalar(1);
      _o.updateMatrix();
      im.setMatrixAt(i, _o.matrix);
      im.setColorAt(i, C(c));
    });
    im.castShadow = im.receiveShadow = true;
    im.frustumCulled = false;
    G.add(im);
  }
  /* eau */
  {
    const m = new T.MeshStandardMaterial({
      color: C('#28b8d8'),
      roughness: 0.2,
      metalness: 0.15,
      transparent: true,
      opacity: 0.86,
      envMapIntensity: 1.6
    });
    m.onBeforeCompile = s => {
      s.uniforms.tt = gU;
      s.uniforms.gr = {value: grain};
      s.uniforms.sm = MC.sm;
      s.vertexShader =
        'varying vec3 wP;\n' +
        s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nwP=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader =
        'uniform float tt;uniform sampler2D gr,sm;varying vec3 wP;\nfloat wv(vec2 p){return texture2D(gr,p*.05+tt*.009).r+texture2D(gr,p*.13-tt*vec2(.013,.007)).r*.5+texture2D(gr,p*.31+tt*vec2(-.02,.017)).r*.22;}\n' +
        s.fragmentShader
          .replace(
            '#include <map_fragment>',
            '{float l=texture2D(sm,(wP.xz+120.)/240.).b*.4+.8,n=texture2D(gr,wP.xz*.06+tt*.004).r-.5,m=l+n*.03+sin(tt*.8+wP.x*.25+wP.z*.2)*.006,a=max(fwidth(m),.001);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.78,.8),smoothstep(.8,.95,l)*.75);float ec=(1.-smoothstep(-a,a,abs(m-.952)-.009))+(1.-smoothstep(-a,a,abs(m-.915)-.0035))*.7;float r_=texture2D(gr,wP.xz*.035-tt*.006).r;ec+=(1.-smoothstep(0.,.012,abs(r_-.6)-.006))*.3*(1.-smoothstep(20.,55.,length(vViewPosition)));diffuseColor=mix(diffuseColor,vec4(1.,1.,1.,.95),clamp(ec,0.,1.)*.85);}'
          )
          .replace(
            '#include <normal_fragment_maps>',
            'float e_=.12,a0=wv(wP.xz);vec3 wn=normalize(vec3((a0-wv(wP.xz+vec2(e_,0.)))*1.1,1.,(a0-wv(wP.xz+vec2(0.,e_)))*1.1));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);'
          );
    };
    const w = new T.Mesh(new T.CircleGeometry(1, 64), m);
    w.rotation.x = -PI / 2;
    w.scale.set(36, 27, 1);
    w.position.set(-72, WATER, 66);
    w.receiveShadow = true;
    G.add(w);
    const rs = [];
    for (let i = 0; i < 2600 && rs.length < 620; i++) {
      const a = R() * 6.28,
        x = -72 + cos(a) * rr(24, 36),
        z = 66 + sin(a) * rr(17, 28),
        l = MC.lac(x, z);
      if (l < 0.93 || l > 1.07 || (abs(z - 60) < 2 && x > -58)) continue;
      rs.push([x, z]);
    }
    const g = new T.BufferGeometry(),
      P = [],
      Cc = [];
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3,
        x = cos(a) * 0.16,
        z = sin(a) * 0.16,
        h = 1.1 + (i % 3) * 0.3,
        b = 0.022;
      P.push(x - b, 0, z, x + b, 0, z, x + cos(a) * 0.16, h, z + sin(a) * 0.12);
      Cc.push(0.35, 0.42, 0.2, 0.35, 0.42, 0.2, 0.62, 0.66, 0.32);
    }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3));
    g.computeVertexNormals();
    const im = new T.InstancedMesh(
      g,
      (() => {
        const m = new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide});
        m.onBeforeCompile = s => {
          s.vertexShader = s.vertexShader.replace(
            '#include <begin_vertex>',
            'vec3 transformed=position;float dc_=distance(instanceMatrix[3].xz,cm.xz);transformed.y*=mix(.35,1.,smoothstep(.8,2.4,dc_));transformed.xz*=smoothstep(.5,2.,dc_);'
          );
          s.vertexShader = 'uniform vec3 cm;\n' + s.vertexShader;
          s.uniforms.cm = MC.U.cm;
          s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor.a=0.;');
        };
        m.customProgramCacheKey = () => 'roseau' + STY;
        return m;
      })(),
      rs.length
    );
    {
      const k = new Mk(),
        v = C('#5fae4a'),
        v2 = C('#8fce5a'),
        br_ = C('#8a5230');
      for (let i = 0; i < 4; i++) {
        const a = i * 1.7,
          x = cos(a) * 0.17,
          z = sin(a) * 0.17,
          h = 1.05 + (i % 3) * 0.27,
          t = 0.07 * (i % 2 ? 1 : -1);
        k.add(new T.CylinderGeometry(0.009, 0.016, h, 4, 1, true), 'x', x, h / 2, z, t, 0, t, v);
        if (i < 3)
          k.add(
            new T.LatheGeometry(
              [
                [0, -0.108],
                [0.026, -0.094],
                [0.034, -0.06],
                [0.034, 0.06],
                [0.026, 0.094],
                [0, 0.108]
              ].map(q => new T.Vector2(...q)),
              7
            ),
            'x',
            x - sin(t) * h * 0.5,
            h + 0.04,
            z + sin(t) * h * 0.5,
            t,
            0,
            t,
            br_
          );
        const lf = new T.ConeGeometry(0.036, 0.85 + i * 0.1, 3, 1, true);
        lf.scale(1, 1, 0.25);
        k.add(lf, 'x', x + cos(a) * 0.14, 0.42, z + sin(a) * 0.14, sin(a) * 0.3, a, -cos(a) * 0.3, v2);
      }
      const g2 = k.geo(k.m.get('x'));
      STG.push([im, [g2, g2, g]]);
    }
    rs.forEach(([x, z], i) => {
      _o.position.set(x, H(x, z), z);
      _o.rotation.set(0, R() * 6, 0);
      _o.scale.setScalar(rr(0.8, 1.4));
      _o.updateMatrix();
      im.setMatrixAt(i, _o.matrix);
    });
    im.frustumCulled = false;
    G.add(im);
  }
  /* champ : tiges autour de la caméra, nappe au loin */
  {
    const N = MC.N,
      D = new Float32Array(N * N * 4);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const x = i + MC.O,
          z = j + MC.O,
          o = (j * N + i) * 4,
          w = ble(x, z);
        D[o] = w;
        D[o + 1] = MC.G[j * N + i];
        let g = w > 0 || vroad(x, z) < 0.5 || MC.lac(x, z) < 1.03 || MC.dep(x, z) > 0 ? 0 : smooth(0.25, 0.55, vn(x * 0.13 + 5, z * 0.13));
        if (g) for (const [a, b, c, d] of FP) if (x > a - 0.6 && x < c + 0.6 && z > b - 0.6 && z < d + 0.6) g = 0;
        if (hypot((x + 1) * 0.8, z + 15) < 11) g = 0;
        for (const [a, b, c, d] of MC.TR) if (x > a - 1.6 && x < c + 1.6 && z > b - 1.6 && z < d + 1.6) g = 0;
        D[o + 2] = g;
      }
    const tx = new T.DataTexture(D, N, N, T.RGBAFormat, T.FloatType);
    tx.magFilter = tx.minFilter = T.NearestFilter;
    tx.needsUpdate = true;
    MC.ble = (x, z) => {
      const i = clamp(Math.round(x - MC.O), 0, N - 1),
        j = clamp(Math.round(z - MC.O), 0, N - 1);
      return D[(j * N + i) * 4];
    };
    const U = (MC.U = {
      mp: {value: tx},
      tt: gU,
      cm: {value: new T.Vector3()},
      ps: {value: Array.from({length: 8}, () => new T.Vector3(0, -99, 0))},
      gr: {value: grain}
    });
    const HD = `uniform sampler2D mp,gr;uniform float tt;uniform vec3 cm;uniform vec3 ps[8];vec4 tx_(vec2 p){return texelFetch(mp,ivec2(clamp(p-vec2(${MC.O}.),vec2(0.),vec2(${N - 1}.))),0);}vec4 bl_(vec2 p){vec2 f=fract(p),i=floor(p);return mix(mix(tx_(i),tx_(i+vec2(1,0)),f.x),mix(tx_(i+vec2(0,1)),tx_(i+1.),f.x),f.y);}float wi_(vec2 p){return texture2D(gr,p*.011+tt*vec2(.021,.013)).r*2.-1.;}`;
    const R_seed = () => {
        let s = 77;
        return () => (s = (s * 16807) % 2147483647) / 2147483647;
      },
      patch = (R_, n, geo, ch, m, amp, R = R0) => {
        const rr = (a, b) => a + R() * (b - a);
        const im = new T.InstancedMesh(geo, m, n);
        for (let i = 0; i < n; i++) {
          _o.position.set((R() - 0.5) * 2 * R_, 0, (R() - 0.5) * 2 * R_);
          _o.rotation.set(0, R() * 6.28, 0);
          const s = rr(0.86, 1.14);
          _o.scale.set(1, s, 1);
          _o.updateMatrix();
          im.setMatrixAt(i, _o.matrix);
        }
        im.frustumCulled = false;
        im.receiveShadow = true;
        m.customProgramCacheKey = () => 'champ' + ch + STY;
        m.onBeforeCompile = s => {
          Object.assign(s.uniforms, U);
          s.vertexShader =
            HD +
            'varying float hh_;\n' +
            s.vertexShader
              .replace('#include <begin_vertex>', 'vec3 transformed=position;hh_=position.y;')
              .replace(
                '#include <project_vertex>',
                `vec4 ip=instanceMatrix*vec4(transformed,1.);vec2 c_=instanceMatrix[3].xz;vec2 ce=c_+floor((cm.xz-c_)/${(R_ * 2).toFixed(1)}+.5)*${(R_ * 2).toFixed(1)};vec4 q_=bl_(ce);float k_=${ch === 0 ? 'step(.5,q_.r)' : 'q_.b*step(q_.r,.02)'};float d_=distance(ce,cm.xz);k_*=1.-smoothstep(${(R_ * 0.8).toFixed(1)},${(R_ * 0.98).toFixed(1)},d_)${ch === 0 ? '*.35' : ''};
   ip.xz=c_+(ip.xz-c_)*smoothstep(.15,1.5,d_);k_*=smoothstep(.1,.8,d_)*.5+.5;vec3 wp=vec3(ip.xyz);wp.xz+=ce-c_;wp.y=q_.g+ip.y*k_;float b_=wi_(ce)*${amp}+sin(tt*2.3+ce.x*1.3+ce.y*.7)*${(amp * 0.18).toFixed(3)};wp.xz+=vec2(.85,.5)*b_*pow(max(ip.y,0.),1.6);for(int i=0;i<8;i++){vec2 e=wp.xz-ps[i].xz;float l=length(e);if(abs(ps[i].y-q_.g)<1.5&&l<.8)wp.xz+=e/max(l,.05)*(.8-l)*min(ip.y,1.)*.9;}if(k_<.02)wp=vec3(0.,-999.,0.);
   vec4 mvPosition=viewMatrix*vec4(wp,1.);gl_Position=projectionMatrix*mvPosition;`
              )
              .replace('#include <worldpos_vertex>', 'vec4 worldPosition=vec4(wp,1.);')
              .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);');
          s.fragmentShader =
            'varying float hh_;\n' +
            s.fragmentShader
              .replace(
                '#include <normal_fragment_begin>',
                'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;'
              )
              .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.5+.6*smoothstep(0.,.9,hh_);')
              .replace('#include <dithering_fragment>', 'gl_FragColor.a=0.;');
        };
        G.add(im);
        return im;
      };
    const P = [],
      K = [],
      q = (a, b, c, d, k) => {
        P.push(...a, ...b, ...c, ...a, ...c, ...d);
        for (let i = 0; i < 6; i++) K.push(...k);
      };
    for (let s = 0; s < 4; s++) {
      const a = s * 1.9 + 0.4,
        x = cos(a) * 0.11,
        z = sin(a) * 0.11,
        h = 0.92 + 0.14 * (s % 3),
        t = a * 1.7,
        w = 0.0055,
        ux = cos(t),
        uz = sin(t),
        lx = x + cos(a) * 0.06,
        lz = z + sin(a) * 0.06;
      q(
        [x - ux * w, 0, z - uz * w],
        [x + ux * w, 0, z + uz * w],
        [lx + ux * w, h, lz + uz * w],
        [lx - ux * w, h, lz - uz * w],
        [0.78, 0.55, 0.1]
      );
      const e = 0.021;
      for (const r of [0, 1.57]) {
        const vx = cos(t + r) * e,
          vz = sin(t + r) * e,
          m = h + 0.09,
          o = [lx + cos(a) * 0.015, lz + sin(a) * 0.015];
        q(
          [lx, h - 0.03, lz],
          [o[0] + vx, m - 0.02, o[1] + vz],
          [o[0] + cos(a) * 0.03, h + 0.23, o[1] + sin(a) * 0.03],
          [o[0] - vx, m - 0.02, o[1] - vz],
          [1, 0.68, 0.12]
        );
      }
      q(
        [x, 0.28, z],
        [x + ux * 0.1, 0.5, z + uz * 0.1],
        [x + ux * 0.2, 0.36, z + uz * 0.2],
        [x + ux * 0.1, 0.46, z + uz * 0.1],
        [0.38, 0.33, 0.11]
      );
    }
    const bg = new T.BufferGeometry();
    bg.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    bg.setAttribute(
      'normal',
      new T.Float32BufferAttribute(
        P.map((_, i) => (i % 3 === 1 ? 1 : 0)),
        3
      )
    );
    bg.setAttribute('color', new T.Float32BufferAttribute(K, 3));
    MC.pb = patch(23, 17000, bg, 0, new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}), 0.22);
    // le même blé en épis dodus, puis en plaquettes carrées
    {
      const autre = (w, e, eh, sq, c1, c2) => {
        const P = [],
          K = [],
          q = (x, z, ux, uz, y0, y1, a, b, k) => {
            const v = [
              [x - ux * a, y0, z - uz * a],
              [x + ux * a, y0, z + uz * a],
              [x + ux * b, y1, z + uz * b],
              [x - ux * b, y1, z - uz * b]
            ];
            for (const i of [0, 1, 2, 0, 2, 3]) {
              P.push(...v[i]);
              K.push(...k);
            }
          };
        for (let s = 0; s < 4; s++) {
          const a = s * 1.75 + 0.4,
            x = cos(a) * 0.13,
            z = sin(a) * 0.13,
            h = 0.86 + 0.13 * (s % 3),
            t = sq ? 0 : a * 1.7;
          for (const r of [0, PI / 2]) {
            const ux = cos(t + r),
              uz = sin(t + r);
            if (!r || sq) q(x, z, ux, uz, 0, h, w, w, c1);
            if (sq) q(x, z, ux, uz, h - 0.02, h + eh, e, e, c2);
            else {
              const m = h + eh * 0.36,
                v = [
                  [x, h - 0.05, z],
                  [x + ux * e, m, z + uz * e],
                  [x, h + eh, z],
                  [x - ux * e, m, z - uz * e]
                ];
              for (const i of [0, 1, 2, 0, 2, 3]) {
                P.push(...v[i]);
                K.push(...c2);
              }
            }
          }
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
        g.setAttribute(
          'normal',
          new T.Float32BufferAttribute(
            P.map((_, i) => (i % 3 === 1 ? 1 : 0)),
            3
          )
        );
        g.setAttribute('color', new T.Float32BufferAttribute(K, 3));
        return g;
      };
      STG.push([
        MC.pb,
        [
          autre(0.009, 0.031, 0.25, 0, [0.8, 0.55, 0.13], [1, 0.7, 0.16]),
          autre(0.008, 0.029, 0.24, 0, [0.84, 0.6, 0.17], [1, 0.73, 0.22]),
          autre(0.012, 0.027, 0.2, 1, [0.72, 0.52, 0.12], [1, 0.69, 0.14])
        ]
      ]);
    }
    const P2 = [],
      K2 = [];
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9,
        x = cos(a) * 0.12,
        z = sin(a) * 0.12,
        h = 0.16 + 0.1 * (i % 3);
      P2.push(x - sin(a) * 0.012, 0, z + cos(a) * 0.012, x + sin(a) * 0.012, 0, z - cos(a) * 0.012, x + cos(a) * 0.1, h, z + sin(a) * 0.1);
      const c = i === 6 ? [1, 0.85, 0.35] : [0.34, 0.72, 0.2];
      K2.push(...c, ...c, ...c.map(v => v * 1.35));
    }
    const gg = new T.BufferGeometry();
    gg.setAttribute('position', new T.Float32BufferAttribute(P2, 3));
    gg.setAttribute(
      'normal',
      new T.Float32BufferAttribute(
        P2.map((_, i) => (i % 3 === 1 ? 1 : 0)),
        3
      )
    );
    gg.setAttribute('color', new T.Float32BufferAttribute(K2, 3));
    MC.pg = patch(20, 13000, gg, 1, new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}), 0.3);
    {
      const P = [],
        K = [],
        q = (...v) => {
          for (const i of [0, 1, 2, 0, 2, 3]) {
            P.push(...v[i]);
            K.push(...v[i + 4]);
          }
        },
        tri = (a, b, c, k) => {
          P.push(...a, ...b, ...c);
          K.push(...k, ...k, ...k);
        };
      for (let i = 0; i < 7; i++) {
        const a = i * 0.94,
          r = i ? 0.1 : 0,
          x = cos(a) * r,
          z = sin(a) * r,
          h = 0.2 + (0.09 * ((i * 3) % 4)) / 3 + (i ? 0 : 0.08),
          w = 0.026,
          ux = -sin(a),
          uz = cos(a),
          dx = cos(a),
          dz = sin(a),
          y1 = h * 0.55,
          l1 = 0.045,
          l2 = 0.13,
          k0 = [0.16, 0.5, 0.1],
          k1 = [0.3, 0.74, 0.17],
          k2 = [0.52, 0.95, 0.3];
        const A = [x - ux * w, 0, z - uz * w],
          B = [x + ux * w, 0, z + uz * w],
          Cc = [x + dx * l1 + ux * w * 0.9, y1, z + dz * l1 + uz * w * 0.9],
          D = [x + dx * l1 - ux * w * 0.9, y1, z + dz * l1 - uz * w * 0.9],
          E = [x + dx * l2, h, z + dz * l2];
        q(A, B, Cc, D, k0, k0, k1, k1);
        P.push(...D, ...Cc, ...E);
        K.push(...k1, ...k1, ...k2);
      }
      const g = (P, K) => {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
        g.setAttribute(
          'normal',
          new T.Float32BufferAttribute(
            P.map((_, i) => (i % 3 === 1 ? 1 : 0)),
            3
          )
        );
        g.setAttribute('color', new T.Float32BufferAttribute(K, 3));
        return g;
      };
      {
        const t = g(P, K);
        STG.push([MC.pg, [t, t, gg]]);
      }
      // fleurs des champs : tige, cinq pétales, cœur
      const fleur = (c, h, r) => {
        const P = [],
          K = [],
          t = (a, b, d, k) => {
            P.push(...a, ...b, ...d);
            K.push(...k, ...k, ...k);
          };
        for (const e of [0, PI / 2]) {
          const u = cos(e) * 0.008,
            v = sin(e) * 0.008;
          t([-u, 0, -v], [u, 0, v], [0, h, 0], [0.25, 0.6, 0.15]);
        }
        for (let i = 0; i < 5; i++) {
          const a = (i * 2 * PI) / 5,
            b = a + 0.52,
            d = a - 0.52,
            y = h + 0.012;
          t([0, h, 0], [cos(d) * r * 0.72, y, sin(d) * r * 0.72], [cos(a) * r, y + 0.006, sin(a) * r], c);
          t([0, h, 0], [cos(a) * r, y + 0.006, sin(a) * r], [cos(b) * r * 0.72, y, sin(b) * r * 0.72], c);
        }
        for (let i = 0; i < 5; i++) {
          const a = (i * 2 * PI) / 5,
            b = a + (2 * PI) / 5;
          t(
            [0, h + 0.03, 0],
            [cos(a) * r * 0.3, h + 0.016, sin(a) * r * 0.3],
            [cos(b) * r * 0.3, h + 0.016, sin(b) * r * 0.3],
            [1, 0.72, 0.08]
          );
        }
        return g(P, K);
      };
      const r0 = R_seed();
      MC.fl = [
        [[1, 1, 1], 0.2, 0.062],
        [[1, 0.22, 0.25], 0.26, 0.066],
        [[0.62, 0.35, 1], 0.17, 0.05]
      ].map(([c, h, r]) =>
        patch(20, 420, fleur(c, h, r), 1, new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}), 0.25, r0)
      );
      for (const f of MC.fl) STV.push([f, [1, 1, 0]]);
    }
    const cg = new T.PlaneGeometry(N - 1, N - 1, 226, 226);
    cg.rotateX(-PI / 2);
    const cmtl = new T.MeshStandardMaterial({color: C('#ffc83c'), roughness: 1, envMapIntensity: 0.4});
    cmtl.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader =
        HD +
        'varying vec3 wP;varying float mk;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          'vec3 transformed=position;vec4 q_=bl_(position.xz);mk=q_.r;float d_=distance(position.xz,cm.xz);wP=position;transformed.y=q_.g+smoothstep(.35,.75,mk)*(.2+.82*smoothstep(9.,21.,d_))-.12*(1.-mk)-.05;'
        );
      s.fragmentShader =
        'uniform sampler2D gr;uniform float tt;uniform vec3 cm;varying vec3 wP;varying float mk;\n' +
        s.fragmentShader.replace(
          '#include <map_fragment>',
          'float dd_=distance(wP.xz,cm.xz);if(mk<.42||dd_<8.5)discard;float g1=texture2D(gr,wP.xz*.9).r,g2=texture2D(gr,wP.xz*.07).r,w_=texture2D(gr,wP.xz*.011+tt*vec2(.021,.013)).r;float rw=.5+.5*sin((wP.x*.95+wP.z*.31)*4.2);diffuseColor.rgb*=(.88+.14*g1)*(.95+.08*g2)*(.94+.08*rw)*(.86+.26*w_);'
        );
    };
    const cn = new T.Mesh(cg, cmtl);
    cn.receiveShadow = true;
    cn.frustumCulled = false;
    G.add(cn);
  }
  /* carte vue de dessus */
  {
    const cm = (MC.map = document.createElement('canvas'));
    cm.width = cm.height = 960;
    const g = cm.getContext('2d'),
      k = 4,
      u = v => (v + 120) * k;
    for (let y = 0; y < 960; y += 6)
      for (let x = 0; x < 960; x += 6) {
        const a = x / k - 120,
          b = y / k - 120,
          w = ble(a, b);
        g.fillStyle =
          MC.lac(a, b) < 1
            ? '#6fa3b3'
            : vroad(a, b) < 0.4
              ? '#d9c39a'
              : w > 0.5
                ? (((a * 0.95 + b * 0.31) % 5) + 5) % 5 < 2.5
                  ? '#d3b368'
                  : '#c8a75c'
                : '#8fa870';
        g.fillRect(x, y, 6, 6);
      }
    for (const l of MC.tr)
      for (const [x, z, s] of l) {
        g.fillStyle = '#677f50';
        g.beginPath();
        g.arc(u(x), u(z), 7 * s, 0, 7);
        g.fill();
      }
    for (const b of blds) {
      g.fillStyle = b.col === '#c8442f' ? '#7b6a62' : '#a65f4a';
      g.fillRect(u(b.x - b.nx), u(b.z - b.nz), b.nx * 2 * k, b.nz * 2 * k);
      g.strokeStyle = '#5f3a2e';
      g.strokeRect(u(b.x - b.nx), u(b.z - b.nz), b.nx * 2 * k, b.nz * 2 * k);
    }
    for (const t of MC.tours) {
      g.fillStyle = '#ddd0b4';
      g.fillRect(u(t.x - 3), u(t.z - 3), 24, 24);
    }
    for (const [x, , z] of cars) {
      g.fillStyle = '#d8d2c4';
      g.fillRect(u(x) - 5, u(z) - 5, 10, 10);
    }
  }
  for (const b of blds) MC.poi.push({x: b.x, z: b.z});
  MC.poi.push({x: -70, z: -54}, {x: -50, z: 44}, {x: 70, z: 70}, {x: 0, z: -86}, {x: 4, z: -12}, {x: -23, z: 9});
}
/* vie de la carte, à chaque image */
function villageTick(dt) {
  if (cur !== MC) return;
  MC.U.cm.value.copy(cam.position);
  MC.sails.rotation.z -= dt * 0.42;
  MC.boat.position.y = WATER - 0.12 + sin(tm * 1.1) * 0.035;
  MC.boat.rotation.z = sin(tm * 0.8) * 0.03;
  const P = MC.U.ps.value;
  P[0].set(me.p.x, state === 'play' ? me.p.y : -99, me.p.z);
  let i = 1;
  for (const b of bots) if (i < 8 && !b.off && hypot(b.p.x - cam.position.x, b.p.z - cam.position.z) < 26) P[i++].copy(b.p);
  for (; i < 8; i++) P[i].y = -99;
  const n = cam.position.x < -14 && cam.position.x > -34 && cam.position.z < 52 && cam.position.z > -20 && cam.position.y < 1.5;
  for (const l of MC.lamps) l.visible = n && hypot(l.position.x - cam.position.x, l.position.z - cam.position.z) < 16;
}
// accroupi dans le blé, on n'est vu que de près ou juste après un tir
const cache = e => cur === MC && e.cr && MC.ble(e.p.x, e.p.z) > 0.5 && !(e === me && (me.since < 1.6 || (me.ads > 0.5 && me.h > 1.4)));
