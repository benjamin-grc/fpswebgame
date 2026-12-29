/* ---------- le clocher et le moulin : murs percés, escaliers qui tournent, planchers ---------- */
// Un fût a n côtés. Le côté i regarde vers l'angle i · 2π/n (0 : est, un quart de tour plus loin : sud).
// Sur un côté, u va dans le sens des angles croissants, y part du sol du fût ; tout est en mètres.
class Fut {
  // o : {x, z, y, n, ri, re(y), h, col} ; ri et re, du centre au milieu d'un côté, dedans et dehors
  constructor(A, o) {
    Object.assign(this, o, {A, t: Math.tan(PI / o.n), p: [], q: []});
    this.b = {x: o.x, z: o.z, L: 0, D: 0, all: [], toits: []};
    this.I = new Interieur(this.b);
    const r = o.re(0) + 0.3;
    A.FP.push([o.x - r, o.z - r, o.x + r, o.z + r]);
  }
  angle(i) {
    return (i * 2 * PI) / this.n;
  }
  // point du monde : r du centre, u le long du côté
  pt(i, r, u, y) {
    const a = this.angle(i),
      c = cos(a),
      s = sin(a);
    return V(this.x + c * r - s * u, this.y + y, this.z + s * r + c * u);
  }
  // le même, sur la peau du dehors (d = 0) ou du dedans (d = 1), arrêté à l'angle du fût
  peau(i, u, y, d) {
    const r = d ? this.ri : this.re(y),
      m = r * this.t;
    return this.pt(i, r, clamp(u, -m, m), y);
  }
  // un morceau de mur plein ; l : ses coins [u, y] en faisant le tour
  bloc(i, l) {
    const F = [0, 1].map(d => l.map(([u, y]) => this.peau(i, u, y, d))),
      m = V();
    for (const p of F.flat()) m.addScaledVector(p, 0.5 / l.length);
    const face = (...P) => {
      const n = V().crossVectors(V().subVectors(P[1], P[0]), V().subVectors(P[2], P[0]));
      if (n.lengthSq() < 1e-9) return;
      n.normalize();
      if (n.dot(V().subVectors(P[0], m)) < 0) {
        n.negate();
        P.reverse();
      }
      for (let k = 2; k < P.length; k++)
        for (const p of [P[0], P[k - 1], P[k]]) {
          this.p.push(p.x, p.y, p.z);
          this.q.push(n.x, n.y, n.z);
        }
    };
    F.forEach(f => face(...f));
    l.forEach((_, k) => {
      const e = (k + 1) % l.length;
      face(F[0][k], F[0][e], F[1][e], F[1][k]);
    });
  }
  // un côté entier, moins ses ouvertures {u, l, y0, y1, arc} : milieu, largeur, bas, naissance de l'arc, hauteur de l'arc
  mur(i, trous = []) {
    const haut = o => o.y1 + (o.arc || 0),
      ys = [...new Set([0, this.h, ...trous.flatMap(o => [o.y0, haut(o)])])].sort((a, b) => a - b),
      M = 9;
    for (let k = 1; k < ys.length; k++) {
      const [y0, y1] = [ys[k - 1], ys[k]];
      let a = -M;
      const pleins = [];
      for (const o of trous.filter(o => o.y0 < y1 - 0.01 && haut(o) > y0 + 0.01).sort((a, b) => a.u - b.u)) {
        pleins.push([a, o.u - o.l / 2]);
        a = o.u + o.l / 2;
      }
      pleins.push([a, M]);
      for (const [u0, u1] of pleins) {
        this.bloc(i, [
          [u0, y0],
          [u1, y0],
          [u1, y1],
          [u0, y1]
        ]);
        const ym = (y0 + y1) / 2,
          re = this.re(ym),
          m = re * this.t,
          v0 = max(u0, -m),
          v1 = min(u1, m),
          p = this.pt(i, (re + this.ri) / 2, (v0 + v1) / 2, ym);
        box('pierre', p.x, p.y, p.z, re - this.ri, y1 - y0, v1 - v0, this.col, {ghost: 1, hard: 1, yaw: -this.angle(i)});
      }
    }
    for (const o of trous) {
      if (o.arc) {
        const N = 10,
          c = k => {
            const e = -1 + (2 * k) / N;
            return [o.u + (e * o.l) / 2, o.y1 + o.arc * sqrt(max(0, 1 - e * e))];
          };
        for (let k = 0; k < N; k++) {
          const a = c(k),
            b = c(k + 1);
          this.bloc(i, [a, b, [b[0], haut(o)], [a[0], haut(o)]]);
        }
      }
      if (o.nu) continue;
      // encadrement de pierre claire : montants, appui, et linteau ou claveaux
      const C1 = '#f7ecd2',
        C2 = '#e9dabb';
      for (const s of [-1, 1]) this.plaque('stone', i, o.u + s * (o.l / 2 + 0.09), (o.y0 + o.y1) / 2, 0.2, o.y1 - o.y0, 0.12, C2, 0.05);
      if (o.y0 > 0.3) this.plaque('stone', i, o.u, o.y0 - 0.06, o.l + 0.5, 0.14, 0.34, C1, 0.08);
      if (!o.arc) this.plaque('stone', i, o.u, o.y1 + 0.1, o.l + 0.42, 0.24, 0.14, C1, 0.06);
      else
        for (let k = 0; k < 7; k++) {
          const e = ((k + 0.5) / 7) * PI,
            w = o.l / 2 + 0.1,
            h = o.arc + 0.1,
            // un claveau suit la courbe, plate ou ronde
            du = w * sin(e),
            dy = h * cos(e);
          this.plaque(
            'stone',
            i,
            o.u + cos(e) * w,
            o.y1 + sin(e) * h,
            (PI * hypot(du, dy)) / 7 + 0.05,
            0.22,
            0.14,
            k === 3 ? C1 : C2,
            0.06,
            Math.atan2(dy, du)
          );
        }
    }
  }
  // plaque posée contre le mur, dehors ; rz la penche dans le plan du mur
  plaque(m, i, u, y, w, h, d, c, out = 0.05, rz = 0) {
    const p = this.pt(i, this.re(y) + out, u, y);
    // vue de dehors, u va vers la gauche
    return this.A.deco(m, p.x, p.y, p.z, w, h, d, c, PI / 2 - this.angle(i), 0, rz);
  }
  // ce qui se dessine dans les couleurs unies : barre ronde ou carrée entre deux points [x, y, z] comptés du centre du fût
  barre(p, q, w, col, h = w) {
    const [x, y, z] = [0, 1, 2].map(k => q[k] - p[k]),
      l = hypot(x, y, z);
    this.I.poser(0, 0, 0, this.y);
    this.I.bo(
      (p[0] + q[0]) / 2,
      (p[1] + q[1]) / 2 - h / 2,
      (p[2] + q[2]) / 2,
      w,
      h,
      l,
      col,
      0,
      -Math.atan2(y, hypot(x, z)),
      Math.atan2(x, z)
    );
  }
  // garde-corps de p à q, au ras du sol des deux côtés ; muet : sans poteaux au bout
  garde(p, q, n = 0) {
    const d = [0, 1, 2].map(k => q[k] - p[k]),
      l = hypot(d[0], d[2]),
      en = (t, y) => [p[0] + d[0] * t, p[1] + d[1] * t + y, p[2] + d[2] * t],
      N = n || max(1, Math.round(l / 0.62)),
      B = '#7a5434',
      yaw = Math.atan2(d[0], d[2]);
    this.barre(en(0, 0.9), en(1, 0.9), 0.1, '#5a3a24', 0.07);
    this.barre(en(0, 0.5), en(1, 0.5), 0.04, B, 0.06);
    for (let k = 0; k <= N; k++) this.barre(en(k / N, -0.06), en(k / N, 0.88), 0.055, B);
    for (let k = 0; k < N; k++) {
      const [x, y, z] = en((k + 0.5) / N, 0),
        e = abs(d[1]) / N;
      box('wood', this.x + x, this.y + y + 0.42, this.z + z, 0.08, 0.98 + e, l / N, '#000', {ghost: 1, hard: 1, yaw});
    }
  }
  // meuble posé à la hauteur y au-dessus du sol du fût
  meuble(nom, x, z, q, y, ...o) {
    this.I.meubleA(this.y + y, nom, x, z, q, ...o);
  }
  // surfaces à plat ou en pente : l, coins [x, y, z] comptés du centre ; vers : un point du côté qu'on ne voit pas
  face(sorte, col, l, vers) {
    const k = sorte + col,
      Q = (this.F ||= new Map());
    if (!Q.has(k)) Q.set(k, {sorte, col, p: [], n: []});
    const {p, n: N} = Q.get(k);
    let P = l.map(a => V(...a));
    const n = V().crossVectors(V().subVectors(P[1], P[0]), V().subVectors(P[2], P[0])).normalize();
    if (n.dot(V().subVectors(P[0], V(...vers))) < 0) {
      n.negate();
      P = P.reverse();
    }
    for (let k = 2; k < P.length; k++)
      for (const a of [P[0], P[k - 1], P[k]]) {
        p.push(this.x + a.x, this.y + a.y, this.z + a.z);
        N.push(n.x, n.y, n.z);
      }
  }
  // dalle à plat, dessinée par son contour [x, z] ; ses triangles viennent d'un éventail ou de la découpe de three.js
  dalle(sorte, col, l, y, ep) {
    const S = new T.Shape(l.map(([x, z]) => new T.Vector2(x, z))),
      g = new T.ShapeGeometry(S),
      A = g.attributes.position,
      ix = g.index.array;
    for (let k = 0; k < ix.length; k += 3) {
      const t = [0, 1, 2].map(j => [A.getX(ix[k + j]), 0, A.getY(ix[k + j])]);
      this.face(
        sorte,
        col,
        t.map(([x, , z]) => [x, y, z]),
        [t[0][0], y - 1, t[0][2]]
      );
      this.face(
        sorte,
        col,
        t.map(([x, , z]) => [x, y - ep, z]),
        [t[0][0], y + 1, t[0][2]]
      );
    }
    l.forEach(([x, z], k) => {
      const [X, Z] = l[(k + 1) % l.length],
        // vers le dedans du contour, tourné dans le sens des angles croissants
        e = [z - Z, X - x];
      this.face(
        sorte,
        col,
        [
          [x, y, z],
          [X, y, Z],
          [X, y - ep, Z],
          [x, y - ep, z]
        ],
        [x + e[0], y, z + e[1]]
      );
    });
  }
  fini() {
    const {A, b} = this,
      mk = (p, n) => ({m: new Map([['x', {p, n, c: []}]])});
    A.toit('pierre', b, mk(this.p, this.q), this.col);
    for (const {sorte, col, p, n} of (this.F || new Map()).values()) A.toit(sorte, b, mk(p, n), col);
    this.I.fin(A.G);
    b.toujours = 1;
    A.dehors.push(b);
  }
}
const PIERRE = '#f0dfba',
  CHENE = ['#a5764a', '#9a6c43'];

/* le clocher, collé au chevet de l'église : trois volées, la chambre de l'horloge, trois volées, les cloches */
function clocher(A) {
  const [x, z] = [-10, -31.5],
    RI = 2.9,
    RE = 3.5,
    W = 1.35, // largeur de l'escalier
    J = RI - W, // le jour, au milieu
    M = RI - W / 2,
    E = 2.4, // d'un palier à l'autre
    N = 11,
    f = new Fut(A, {x, z, y: 0, n: 4, ri: RI, re: () => RE, h: 18.6, col: PIERRE});
  const baies = [-1.3, 1.3].map(u => ({u, l: 1.45, y0: 15.35, y1: 16.95, arc: 0.72})),
    vue = (y0, u = 0) => ({u, l: 0.95, y0, y1: y0 + 1.05, arc: 0.3});
  // est : la porte sur la rue ; sud : le passage vers l'église
  f.mur(0, [{u: 0, l: 1.7, y0: 0, y1: 1.85, arc: 0.5}, vue(7.05), ...baies]);
  f.mur(1, [{u: 0, l: 2, y0: 0, y1: 2.2, nu: 1}, ...baies]);
  f.mur(2, [vue(2.25), vue(8.2), vue(11.85), ...baies]);
  f.mur(3, [vue(4.65), vue(8.2), ...baies]);
  for (let i = 0; i < 4; i++) {
    for (const [y, h, d] of [
      [0.25, 0.5, 0.16],
      [7.1, 0.24, 0.16],
      [14.3, 0.3, 0.22],
      [18.45, 0.34, 0.36]
    ])
      for (const [u0, u1] of !i && y < 1
        ? [
            [-RE, -1.05],
            [1.05, RE]
          ]
        : [[-RE, RE]])
        f.plaque('stone', i, (u0 + u1) / 2, y, u1 - u0 + (u0 === -RE ? d : 0) + (u1 === RE ? d : 0), h, d, '#e9dabb', d / 2 - 0.02);
    // chaînes d'angle, une pierre longue et une courte
    for (let k = 0; k < 30; k++) {
      const y = 0.78 + k * 0.6,
        l = k % 2 ? 0.95 : 0.6;
      if (y > 18.1 || abs(y - 14.3) < 0.35 || abs(y - 7.1) < 0.32) continue;
      for (const s of [-1, 1])
        f.plaque(
          'stone',
          i,
          s * (RE - (k % 2 === (s > 0 ? 1 : 0) ? 0.95 : 0.6) / 2 + 0.03),
          y,
          k % 2 === (s > 0 ? 1 : 0) ? 0.95 : 0.6,
          0.52,
          0.08,
          l > 0.7 ? '#f7ecd2' : '#e9dabb',
          0.02
        );
    }
  }
  A.deco('stone', x, 0, z, RI * 2 + 0.1, 0.12, RI * 2 + 0.1, '#b9ae98');
  A.deco('stone', x, 0.0, z + RI + 0.3, 2, 0.12, 0.7, '#b9ae98');
  A.deco('stone', x + RE - 0.2, 0.0, z, 1.4, 0.13, 1.7, '#b9ae98');
  box('stone', x + RE + 0.75, 0.02, z, 0.9, 0.1, 2.3, '#cfc3a6');
  /* escalier : une volée par côté, un palier à chaque angle ; la première part du pied du mur ouest */
  const pts = [],
    dir = i => [cos(f.angle(i)), sin(f.angle(i))],
    en = (i, r, u, y) => {
      const [c, s] = dir(i);
      return [c * r - s * u, y, s * r + c * u];
    };
  pts.push(en(2, M, -M, 0));
  for (let k = 0; k < 6; k++) {
    const i = (2 + k) % 4,
      y = k * E,
      sol = k === 0 || k === 3,
      nx = i % 2 === 0;
    for (let j = 0; j < N - 1; j++) {
      const t = ((j + 1) * E) / N,
        g = (J * 2) / (N - 1),
        [X, , Z] = en(i, M, -J + (j + 0.5) * g, 0),
        // la première volée est pleine : un réduit sous l'escalier, pas un coin où l'on se coince
        ep = sol ? min(t, 1.5) : 0.34;
      box('wood', x + X, y + t - ep / 2, z + Z, nx ? W : g + 0.04, ep, nx ? g + 0.04 : W, CHENE[j % 2], {hard: 1});
      f.I.poser(0, 0, 0, 0);
      f.I.bo(X, y + t, Z, nx ? W : 0.06, 0.012, nx ? 0.06 : W, '#c39a68');
    }
    // limon le long du jour, garde-corps au-dessus
    f.barre(en(i, J + 0.03, -J, y + 0.02), en(i, J + 0.03, J, y + E - 0.2), 0.07, '#6b4527', 0.4);
    f.garde(en(i, J + 0.05, -J + 0.12, y + 0.2), en(i, J + 0.05, J - 0.1, y + E - 0.02));
    const c = en(i, M, M, y + E);
    pts.push(c);
    if (k % 3 !== 2) {
      box('wood', x + c[0], y + E - 0.11, z + c[2], W, 0.22, W, '#86643f', {hard: 1});
      // deux poutres sous le palier et une jambe de force
      f.barre(en(i, J, J - 0.1, y + E - 0.32), en(i, RI, J - 0.1, y + E - 0.32), 0.16, '#5d3f24', 0.2);
      f.barre(en(i, J + 0.05, J, y + E - 0.32), en(i, J + 0.05, RI, y + E - 0.32), 0.16, '#5d3f24', 0.2);
      f.barre(en(i, J + 0.1, J + 0.08, y + E - 1.15), en(i, J + 0.1, J + 0.8, y + E - 0.35), 0.1, '#5d3f24');
    }
  }
  // quatre poteaux montent d'un étage à l'autre
  for (const [a, b] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1]
  ])
    for (const [y, h] of [
      [0, 7],
      [7.2, 7]
    ])
      box('wood', x + a * J, y + h / 2, z + b * J, 0.17, h, 0.17, '#6b4527', {hard: 1});
  // planchers : pleins, sauf au-dessus de la volée qui arrive
  const plancher = (y, l) => {
    for (const [x0, z0, x1, z1] of l)
      box('wood', x + (x0 + x1) / 2, y - 0.1, z + (z0 + z1) / 2, x1 - x0, 0.2, z1 - z0, '#86643f', {hard: 1});
    for (const [x0, z0, x1, z1] of l) {
      const n = Math.round((x1 - x0) / 0.95);
      for (let k = 0; k < n; k++)
        A.deco('wood', x + x0 + ((k + 0.5) * (x1 - x0)) / n, y - 0.31, z + (z0 + z1) / 2, 0.15, 0.22, z1 - z0, '#5d3f24');
    }
  };
  // la trémie dépasse un peu le pied de la volée, pour que la tête passe
  const TR = J + 0.55;
  plancher(3 * E, [
    [-RI, -RI, J, RI],
    [J, J, RI, RI],
    [J, -RI, RI, -TR]
  ]);
  f.garde([J, 3 * E, -TR], [J, 3 * E, J - 0.1]);
  f.garde([J + 0.05, 3 * E, -TR], [RI, 3 * E, -TR]);
  plancher(6 * E, [
    [-RI, -J, RI, RI],
    [-RI, -RI, -TR, -J],
    [J, -RI, RI, -J]
  ]);
  f.garde([-TR, 6 * E, -J], [J - 0.1, 6 * E, -J]);
  f.garde([-TR, 6 * E, -RI], [-TR, 6 * E, -J - 0.05]);
  /* flèche : un pied évasé, puis quatre pans raides */
  const ANG = [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1]
    ],
    rang = [
      [4.05, 18.55],
      [3.15, 19.75],
      [0.06, 28]
    ];
  for (let k = 0; k < 4; k++) {
    const [a, b] = ANG[k],
      [c, d] = ANG[(k + 1) % 4];
    for (let r = 0; r < 2; r++) {
      const [p, y] = rang[r],
        [q, v] = rang[r + 1];
      f.face(
        'tuile',
        '#5d7fa8',
        [
          [a * p, y, b * p],
          [c * p, y, d * p],
          [c * q, v, d * q],
          [a * q, v, b * q]
        ],
        [0, 20, 0]
      );
      f.barre([a * p, y, b * p], [a * q, v, b * q], 0.14, '#4a678c');
    }
  }
  A.deco('wood', x, 18.6, z, 8, 0.1, 8, '#7d5c3c');
  for (const s of [-2, 0, 2]) A.deco('wood', x + s, 18.42, z, 0.2, 0.26, RI * 2, '#5d3f24');
  A.deco('steel', x, 28.7, z, 0.08, 1.7, 0.08, '#c9a44a');
  A.deco('steel', x, 28.9, z, 0.75, 0.08, 0.08, '#c9a44a');
  A.deco('steel', x, 28.05, z, 0.24, 0.24, 0.24, '#c9a44a', PI / 4);
  /* la cloche, sur sa poutre, et la corde qui descend jusqu'en bas */
  {
    const g = new T.LatheGeometry(
      [
        [0.02, 0.92],
        [0.2, 0.92],
        [0.3, 0.84],
        [0.37, 0.5],
        [0.46, 0.2],
        [0.62, 0.02],
        [0.66, 0],
        [0.6, 0.02],
        [0.36, 0.5],
        [0.05, 0.8]
      ].map(p => new T.Vector2(...p)),
      22
    );
    g.scale(1.3, 1.3, 1.3);
    A.add3(new Mk().add(g, S('#a57a35', 0.35, 0.85)).out(), x, 16.4, z);
    f.barre([-RI, 17.8, 0], [RI, 17.8, 0], 0.26, '#5d3f24', 0.3);
    for (const s of [-1, 1]) f.barre([s * 2.8, 17.1, 0], [s * 2.1, 17.7, 0], 0.16, '#5d3f24');
    f.I.poser(0, 0, 0, 0);
    f.I.cy(0, 17.5, 0, 0.16, 0.2, '#3a3d3c');
    f.I.rond(0, 16.52, 0, 0.09, 0.3, '#3a3d3c', 1);
    f.I.cy(0.95, 1.1, 0.5, 0.022, 16.7, '#c9b487', 0.022, 5);
    f.I.cy(0.95, 1.05, 0.5, 0.045, 0.5, '#a4412f', 0.045, 6);
    box('steel', x, 16.95, z, 1.3, 1.1, 1.3, '#000', {ghost: 1, hard: 1});
  }
  /* les cadrans : un sur la rue, un au-dessus du toit de l'église */
  for (const i of [0, 1]) {
    const y = 12.85,
      [c, s] = dir(i),
      R = RE + 0.05,
      e = f.angle(i),
      sur = (u, h, w, l, col, rz, out) => {
        const [X, , Z] = en(i, R + out, u, 0);
        f.I.poser(0, 0, 0, 0);
        f.I.bo(X, y + h - l / 2, Z, w, l, 0.05, col, rz, 0, PI / 2 - e);
      },
      disque = (r, col, out) => {
        const g = new T.CylinderGeometry(r, r, 0.1, 28);
        g.rotateX(PI / 2);
        g.rotateY(PI / 2 - e);
        f.I.poser(0, 0, 0, 0);
        f.I.geo(g, c * (R + out), y, s * (R + out), col);
      };
    disque(1.02, '#8a6a3a', 0);
    disque(0.9, '#f4ead0', 0.03);
    for (let k = 0; k < 12; k++) {
      const a = (k * PI) / 6;
      sur(sin(a) * 0.74, cos(a) * 0.74, k % 3 ? 0.05 : 0.08, k % 3 ? 0.12 : 0.2, '#2f2a26', a, 0.08);
    }
    // dix heures dix, vu de dehors
    for (const [a, l, w] of [
      [-PI / 3 + 0.09, 0.44, 0.08],
      [PI / 3, 0.64, 0.055]
    ])
      sur(-sin(a) * l * 0.42, cos(a) * l * 0.42, w, l, '#2f2a26', -a, 0.1);
    disque(0.07, '#2f2a26', 0.1);
  }
  /* mécanisme de l'horloge, dans la chambre du milieu */
  {
    const y = 3 * E,
      I = f.I,
      [X, Z] = [-0.55, -1.9],
      fer = '#57504a',
      or_ = '#b98a3a';
    I.poser(0, 0, 0, y);
    for (const a of [-1, 1]) for (const b of [-1, 1]) I.bo(X + a * 0.62, 0, Z + b * 0.3, 0.08, 1.25, 0.08, fer);
    for (const h of [0.3, 1.2]) for (const b of [-1, 1]) I.bo(X, h, Z + b * 0.3, 1.32, 0.07, 0.07, fer);
    for (const [dx, h, r, dz] of [
      [-0.28, 0.72, 0.34, 0.06],
      [0.2, 0.92, 0.22, 0.12],
      [0.34, 0.6, 0.16, 0.02]
    ]) {
      I.rond(X + dx, h, Z + dz, r, 0.05, or_, 1, 14);
      I.rond(X + dx, h, Z + dz, 0.05, 0.6, fer, 1, 6);
      for (let k = 0; k < 10; k++) {
        const a = (k * PI) / 5;
        I.bo(X + dx + cos(a) * r, h + sin(a) * r - 0.03, Z + dz, 0.06, 0.06, 0.05, or_, a);
      }
    }
    I.rond(X - 0.28, 0.32, Z - 0.1, 0.12, 0.5, '#7a5434', 0, 8);
    box('steel', x + X, y + 0.63, z + Z, 1.4, 1.26, 0.72, '#000', {ghost: 1, hard: 1});
    f.meuble('caisse', -2.45, 0.95, 1, y, 0.7, 1);
    f.meuble('tonneau', -2.5, 1.7, 0, y);
    f.meuble('lanterne', -2.45, 1.65, 0, y, 0.86);
    f.meuble('etagere', -2.88, -1.55, 1, y, 1.1, 'boites', 1.7);
  }
  f.meuble('bancEglise', 0.2, -2.55, 0, 0.06, 1.9);
  f.meuble('caisse', 2.35, -2.35, 0, 0.06, 0.75, 1);
  f.meuble('tonneau', 2.35, 2.35, 0, 0.06);
  f.meuble('lanterne', 2.3, 2.3, 0, 0.06, 0.86);
  f.meuble('caisse', 2.35, 1.7, 1, 0.06, 0.55);
  f.fini();
  pts.push([-1.2, 6 * E, 1.2]);
  return {x, z, y: 0, r: RE, top: 6 * E, pts, etages: [[-0.9, 3 * E, 0.6]]};
}

/* le moulin : douze côtés, un escalier contre le mur, les meules au premier, la chambre du grand rouet sous la calotte */
function moulin(A) {
  const [x, z, y] = [-70, -64.5, MC.butte],
    RI = 3.45,
    H1 = 9.6,
    ET = 3.4,
    RC = 2.12, // bord de l'escalier, côté vide
    N = 15,
    DEG = PI / 180,
    PAS = 7.1 * DEG,
    A0 = 216 * DEG, // départ de chaque volée, près de la porte ouest
    A1 = A0 + (N - 1) * PAS,
    AT = A0 + 3.6 * PAS, // la trémie s'ouvre là où la tête toucherait le plafond
    f = new Fut(A, {x, z, y, n: 12, ri: RI, re: v => lerp(4.3, 3.72, clamp(v / H1, 0, 1)), h: H1, col: '#ecdcb8'}),
    pol = (r, a, h) => [cos(a) * r, h, sin(a) * r];
  const vue = (y0, h = 1) => ({u: 0, l: 0.92, y0, y1: y0 + h - 0.25, arc: 0.25}),
    porte_ = {u: 0, l: 1.55, y0: 0, y1: 1.8, arc: 0.45},
    haut = vue(2 * ET + 0.95, 1.15);
  const T_ = {
    0: [porte_, haut],
    1: [vue(ET + 0.95)],
    2: [vue(1), haut],
    4: [vue(1), haut],
    5: [vue(ET + 0.95)],
    6: [porte_, haut],
    8: [vue(2.3), haut],
    9: [vue(6)],
    10: [vue(ET + 0.6), haut]
  };
  for (let i = 0; i < 12; i++) {
    f.mur(i, T_[i]);
    const m = v => 2 * f.re(v) * f.t;
    if (i % 6) f.plaque('stone', i, 0, 0.3, m(0.3) + 0.12, 0.6, 0.24, '#cbbd9c', 0.07);
    f.plaque('wood', i, 0, H1 - 0.12, m(H1) + 0.16, 0.26, 0.3, '#5d3f24', 0.08);
    f.plaque('stone', i, 0, 2 * ET - 0.1, m(6.7) + 0.06, 0.16, 0.12, '#dccdab', 0.03);
  }
  // sol de pierre, seuils
  const rond = (r, n = 12) => Array.from({length: n}, (_, k) => [cos(((k + 0.5) * 2 * PI) / n) * r, sin(((k + 0.5) * 2 * PI) / n) * r]);
  f.dalle('stone', '#b9ae98', rond(RI / cos(PI / 12) + 0.02), 0.06, 0.2);
  for (const s of [-1, 1]) {
    A.deco('stone', x + s * 3.95, y + 0.0, z, 1.2, 0.13, 1.55, '#b9ae98');
    box('stone', x + s * 4.75, y + 0.02, z, 0.8, 0.12, 2.1, '#cfc3a6');
  }
  /* planchers, percés au-dessus de l'escalier */
  const trou = (X, Z) => {
      const r = hypot(X, Z),
        a = (Math.atan2(Z, X) + 2 * PI) % (2 * PI);
      return r > RC && a > AT && a < A1;
    },
    pts = [pol(2.8, A0 - 0.14, 0)];
  for (const e of [1, 2]) {
    const h = e * ET,
      l = [],
      n = 9;
    // le contour : le tour du mur, puis le bord de la trémie
    for (let k = 0; k < 12; k++) {
      const a = (k + 0.5) * 30 * DEG;
      l.push([a, RI / cos(PI / 12) + 0.03]);
    }
    const mur = a => {
      const d = (((a + 15 * DEG) % (30 * DEG)) + 30 * DEG) % (30 * DEG);
      return (RI + 0.03) / cos(d - 15 * DEG);
    };
    const C_ = [
      ...l.filter(([a]) => a > A1),
      ...l.filter(([a]) => a < AT).map(([a, r]) => [a + 2 * PI, r]),
      [AT + 2 * PI, mur(AT)],
      ...Array.from({length: n + 1}, (_, k) => [AT + 2 * PI + ((A1 - AT) * k) / n, RC])
    ].map(([a, r]) => [cos(a) * r, sin(a) * r]);
    C_.unshift([cos(A1) * mur(A1), sin(A1) * mur(A1)]);
    f.dalle('wood', '#9a7348', C_, h, 0.2);
    for (let Z = -3.45; Z < 3.45; Z += 0.3) {
      let d = null;
      for (let X = -3.6; X <= 3.65; X += 0.1) {
        const plein = X < 3.55 && hypot(X, Z + 0.15) < 3.55 && !trou(X, Z + 0.15);
        if (plein && d === null) d = X;
        if (!plein && d !== null) {
          box('wood', x + (d + X - 0.1) / 2, y + h - 0.1, z + Z + 0.15, X - 0.1 - d + 0.1, 0.2, 0.3, '#000', {ghost: 1, hard: 1});
          d = null;
        }
      }
    }
    for (const Z of [-0.95, 0.55, 2.05]) A.deco('wood', x, y + h - 0.32, z + Z, 2 * sqrt(RI * RI - Z * Z) - 0.1, 0.24, 0.2, '#5d3f24');
    // garde-corps de la trémie
    const m = 5;
    for (let k = 0; k < m; k++) f.garde(pol(RC - 0.03, lerp(AT, A1, k / m), h), pol(RC - 0.03, lerp(AT, A1, (k + 1) / m), h), 1);
    f.garde(pol(RC, AT, h), pol(RI - 0.05, AT, h));
    /* la volée qui y monte */
    const y0 = h - ET;
    for (let j = 0; j < N - 1; j++) {
      const t = ((j + 1) * ET) / N,
        a = A0 + (j + 0.5) * PAS,
        // les premières marches sont pleines, là où il y a un sol dessous
        ep = j < (e > 1 ? 3 : 6) ? t : 0.36,
        L = RI + 0.12 - RC,
        r = RC + L / 2;
      box('wood', x + cos(a) * r, y + y0 + t - ep / 2, z + sin(a) * r, L, ep, 0.47, CHENE[j % 2], {hard: 1, yaw: -a});
      // nez de marche
      f.barre(pol(RC + 0.02, a - PAS / 2, y0 + t + 0.006), pol(RI, a - PAS / 2, y0 + t + 0.006), 0.06, '#c39a68', 0.012);
      const b = a + PAS / 2,
        c = a - PAS / 2;
      f.barre(pol(RC, c, y0 + t - 0.3), pol(RC, b, y0 + t - 0.3 + ET / N), 0.07, '#6b4527', 0.42);
    }
    for (let k = 0; k < 7; k++)
      f.garde(
        pol(RC + 0.02, A0 + 2 * k * PAS, y0 + ((2 * k + 0.6) * ET) / N),
        pol(RC + 0.02, A0 + (2 * k + 2) * PAS, y0 + ((2 * k + 2.6) * ET) / N),
        1
      );
    for (let k = 1; k <= 7; k++) pts.push(pol(2.78, A0 + 2 * k * PAS, y0 + (min(2 * k + 0.5, N) * ET) / N));
    pts.push(pol(2.7, A1 + 0.2, h), [1.2, h, 0.2]);
    if (e < 2) pts.push([-1.6, h, 0.1], pol(2.8, A0 - 0.16, h));
  }
  /* la calotte de bardeaux, doublée dedans */
  {
    const P = [
        [4.5, H1 - 0.12],
        [4.3, H1 + 0.25],
        [3.75, H1 + 1.15],
        [2.7, H1 + 2.3],
        [1.35, H1 + 3.2],
        [0.02, H1 + 3.65]
      ],
      n = 16,
      an = k => (k * 2 * PI) / n;
    for (let k = 0; k < n; k++)
      for (let j = 0; j < P.length - 1; j++) {
        const [r0, h0] = P[j],
          [r1, h1] = P[j + 1],
          c = (r, h) => [pol(r, an(k), h), pol(r, an(k + 1), h)],
          [a, b] = c(r0, h0),
          [d, e] = c(r1, h1).reverse();
        f.face('wood', (j + k) % 2 ? '#7a5c40' : '#70543a', [a, b, d, e], [0, H1 - 1, 0]);
        const g = (r, h) => c(r - 0.14, h - 0.1);
        if (j) f.face('wood', '#4b3524', [...g(r0, h0), ...g(max(r1, 0.16), h1).reverse()], pol(9, an(k + 0.5), H1 + 5));
      }
    // la sablière, et deux poutres qui portent l'arbre
    for (const X of [-0.95, 0.95]) f.barre([X, H1 + 0.3, -3.4], [X, H1 + 0.3, 3.5], 0.22, '#5d3f24', 0.26);
    f.barre([-3.5, H1 + 0.05, -0.9], [3.5, H1 + 0.05, -0.9], 0.2, '#5d3f24', 0.24);
    f.barre([-3, H1 + 0.05, 2.9], [3, H1 + 0.05, 2.9], 0.2, '#5d3f24', 0.24);
    // la lucarne d'où sort l'arbre
    f.I.poser(0, 0, 0, y);
    f.I.bo(0, H1 + 0.1, 3.3, 1.7, 1.6, 1.7, '#7a5c40');
    f.I.bo(0, H1 + 0.45, 4.16, 1.2, 0.95, 0.04, '#3a2a1c');
    for (const s of [-1, 1]) f.barre([s * 1.12, H1 + 1.45, 3.1], [0, H1 + 2.25, 3.1], 2.3, '#5a412c', 0.1);
    f.I.poser(0, 0, 0, y);
    f.I.cy(0, H1 + 3.55, 0, 0.09, 0.5, '#c9a44a', 0.03, 8);
  }
  /* les ailes, l'arbre et le grand rouet : tout tourne ensemble */
  {
    const bo = S('#6b4a2c', 0.9, 0),
      to = S('#e4d8ba', 0.95, 0),
      fe = S('#3c4143', 0.6, 0.5),
      k = new Mk(),
      piece = (g, m, a, ...p) => {
        g = g.index ? g.toNonIndexed() : g;
        g.translate(...p);
        g.rotateZ(a);
        k.add(g, m);
      };
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2;
      piece(rb(0.2, 7.7, 0.18, 0.03), bo, a, 0, 3.85, 0);
      for (let j = 0; j < 9; j++) piece(rb(1.95, 0.07, 0.06, 0.01), bo, a, 0.62, 1.65 + j * 0.72, 0.06);
      for (const u of [-0.32, 0.72, 1.56]) piece(rb(0.06, 5.9, 0.06, 0.01), bo, a, u, 4.55, 0.1);
      // la toile, en deux laizes un peu creusées par le vent ; elle s'arrête avant le moyeu
      for (const [u, w, r] of [
        [0.42, 0.62, 0.1],
        [1.14, 0.84, -0.14]
      ]) {
        const g = rb(w, 5.62, 0.02, 0.004);
        g.rotateY(r);
        piece(g, to, a, u, 4.52, 0);
      }
      piece(rb(0.62, 5.62, 0.02, 0.004), to, a, -0.04, 4.52, -0.02);
    }
    const ax = (r, l, m, zz, n = 12) => {
      const g = new T.CylinderGeometry(r, r, l, n);
      g.rotateX(PI / 2);
      k.add(g, m, 0, 0, zz);
    };
    ax(0.2, 6.6, bo, -3);
    ax(0.34, 0.5, bo, 0);
    ax(0.12, 0.3, fe, 0.36);
    k.add(new T.TorusGeometry(1.12, 0.11, 6, 22), bo, 0, 0, -3.35);
    for (let i = 0; i < 2; i++) piece(rb(2.2, 0.16, 0.1, 0.02), bo, (i * PI) / 2 + 0.3, 0, 0, -3.35);
    for (let i = 0; i < 24; i++) piece(rb(0.08, 0.1, 0.2, 0.01), bo, (i * PI) / 12, 0, 1.12, -3.5);
    const pivot = new T.Group(),
      s = k.out();
    s.traverse(m => {
      if (m.isMesh) m.castShadow = m.receiveShadow = true;
    });
    pivot.position.set(x, y + H1 + 1.05, z + 5.5);
    pivot.rotation.x = -6 * DEG;
    pivot.add(s);
    A.G.add(pivot);
    MC.sails = s;
  }
  /* dedans : l'arbre debout, les meules, la trémie, le blutoir et les sacs */
  {
    const I = f.I,
      ZM = 1.8,
      ch = '#8a6240';
    I.poser(0, 0, 0, y);
    I.cy(0, ET, ZM, 0.11, H1 - ET + 0.1, '#6b4527', 0.11, 8);
    // la lanterne, sous le rouet
    for (const h of [8.65, 9.2]) I.cy(0, h, ZM, 0.36, 0.08, ch, 0.36, 12);
    for (let k = 0; k < 8; k++) I.cy(cos((k * PI) / 4) * 0.29, 8.7, ZM + sin((k * PI) / 4) * 0.29, 0.035, 0.52, '#c39a68', 0.035, 5);
    // premier : le coffre rond des meules, la meule du dessus, la trémie sur ses pieds
    I.cy(0, ET, ZM, 0.98, 0.5, ch, 0.98, 14);
    I.cy(0, ET + 0.5, ZM, 0.86, 0.22, '#b7b0a0', 0.86, 16);
    I.cy(0, ET + 0.72, ZM, 0.22, 0.05, '#6d675a', 0.22, 10);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) f.barre([a * 0.62, ET + 0.5, ZM + b * 0.62], [a * 0.46, ET + 1.55, ZM + b * 0.46], 0.07, '#6b4527');
    I.poser(0, 0, 0, y);
    I.cy(0, ET + 0.95, ZM, 0.16, 0.65, ch, 0.62, 4);
    box('wood', x, y + ET + 0.36, z + ZM, 1.7, 0.72, 1.7, '#000', {ghost: 1, hard: 1});
    box('wood', x, y + ET + 1.2, z + ZM, 0.9, 0.9, 0.9, '#000', {ghost: 1, hard: 1});
    box('wood', x, y + 2 * ET + 1.4, z + ZM, 0.24, 2.8, 0.24, '#000', {ghost: 1, hard: 1});
    // la farine descend dans le bac du rez-de-chaussée
    f.barre([0.22, ET - 0.42, ZM + 0.25], [0.1, 1, ZM + 0.75], 0.3, ch, 0.26);
    f.meuble('petrin', 0, 2.75, 2, 0.06);
    box('wood', x, y + ET / 2, z + 0.55, 0.2, ET, 0.2, '#6b4527', {hard: 1});
    // le palan : une chaîne, un sac au bout
    f.barre([1.55, ET + 0.05, 1.3], [1.55, 1.95, 1.3], 0.03, '#4a5052');
    I.poser(0, 0, 0, y);
    I.bl(1.55, 1.6, 1.3, 0.26, '#cdb98c', 1.25, 8);
    f.meuble('sacs', -2.1, 1.9, 1, 0.06, 3);
    f.meuble('sacs', 2.15, 1.95, 3, 0.06, 2);
    f.meuble('tonneau', 2.55, -1.55, 0, 0.06);
    f.meuble('lanterne', 2.5, -1.5, 0, 0.06, 0.86);
    f.meuble('balai', -2.95, 0.95, 1, 0.06);
    f.meuble('sacs', -2.5, 1.45, 1, ET, 2);
    f.meuble('caisse', 2.5, 1.55, 3, ET, 0.7, 1);
    f.meuble('lanterne', 1.9, 2.1, 0, ET);
    f.meuble('caisse', -2.3, 1.9, 0, 2 * ET, 0.7);
    f.meuble('tonneau', 2.55, 1.35, 0, 2 * ET);
    f.meuble('lanterne', 2.5, 1.3, 0, 2 * ET, 0.86);
    // dehors : des sacs près de la porte, une vieille meule contre le mur, un banc
    f.meuble('sacs', 4.65, 1.75, 1, 0, 3);
    f.meuble('caisse', 4.6, -1.75, 0, 0, 0.7);
    f.meuble('banc', -2.6, 4.2, 0, 0, 1.6);
    const g = new T.CylinderGeometry(0.78, 0.78, 0.24, 18);
    g.rotateX(PI / 2 - 0.22);
    I.poser(0, 0, 0, y);
    I.geo(g, 2.5, 0.74, 4.25, '#a9a190');
    I.cy(2.5, 0.72, 4.36, 0.1, 0.1, '#4a4438', 0.1, 8);
    box('stone', x + 2.5, y + 0.72, z + 4.25, 1.4, 1.44, 0.34, '#000', {ghost: 1, hard: 1});
  }
  /* la queue : de quoi tourner la calotte face au vent */
  {
    const bas = H(x, z - 9.2) - y;
    f.barre([0, H1 + 0.35, -3.9], [0, bas + 0.75, -9.2], 0.2, '#6b4a2c');
    for (const s of [-1, 1]) f.barre([s * 1.9, H1 + 0.1, -3.7], [s * 0.1, bas + 2.6, -8], 0.13, '#6b4a2c');
    f.barre([-0.9, bas + 1, -9], [0.9, bas + 1, -9], 0.09, '#5d3f24');
    f.barre([0, bas - 0.2, -9.6], [0, bas + 0.95, -9.6], 0.16, '#5d3f24');
    box('wood', x, y + bas + 0.6, z - 9.3, 0.3, 1.4, 0.8, '#000', {ghost: 1, hard: 1});
  }
  f.fini();
  return {x, z, y, r: 4.3, rond: 1, top: y + 2 * ET, pts: pts.map(([a, b, c]) => [a, b, c]), etages: [[-1.1, ET, -0.4]]};
}

/* vitraux de l'église, visibles des deux côtés du mur. l : [forme, x, y, z, a], a l'angle vers lequel la façade regarde */
function vitraux(A, b, l) {
  const P = [],
    N = [],
    K = [],
    COUL = ['#a4382c', '#d8a23a', '#3f6f9c', '#5f8a4a', '#7d4f86', '#e3c98a', '#2f5d86'],
    EP = 0.2; // demi-épaisseur du mur
  for (const [forme, x, y, z, a] of l) {
    const c = cos(a),
      s = sin(a);
    for (const d of [1, -1]) {
      // un aplat de coins [u, h], à e du mur, vu de face
      const plat = (q, e, col) => {
        const k = C(col),
          p = q.map(([u, h]) => [x + c * d * (EP + e) - s * u, y + h, z + s * d * (EP + e) + c * u]);
        // sens des triangles selon le côté d'où l'on regarde
        const aire = q.reduce((t, [u, h], i) => (([v, w]) => t + u * w - h * v)(q[(i + 1) % q.length]), 0);
        if (aire * d > 0) p.reverse();
        for (let i = 2; i < p.length; i++)
          for (const v of [p[0], p[i - 1], p[i]]) {
            P.push(...v);
            N.push(c * d, 0, s * d);
            K.push(k.r, k.g, k.b);
          }
      };
      if (forme === 'rose') {
        const R0 = 1.05,
          pt = (r, t) => [cos(t) * r, sin(t) * r],
          part = (r0, r1, t0, t1, e, col) => plat([pt(r0, t0), pt(r1, t0), pt(r1, (t0 + t1) / 2), pt(r1, t1), pt(r0, t1)], e, col);
        for (let k = 0; k < 12; k++) {
          const t = (k * PI) / 6;
          part(0.02, R0 + 0.2, t, t + PI / 6, 0.03, '#e9dabb');
          part(0.02, R0, t, t + PI / 6, 0.035, '#2b2622');
          part(0.3, 0.68, t + 0.05, t + PI / 6 - 0.05, 0.045, COUL[k % 2 ? 2 : 0]);
          part(0.73, 0.98, t + 0.035, t + PI / 6 - 0.035, 0.045, COUL[k % 3 === 0 ? 1 : k % 3 === 1 ? 6 : 5]);
          part(0.02, 0.25, t, t + PI / 6, 0.045, '#d8a23a');
        }
        continue;
      }
      // lancette : droite jusqu'à la naissance, puis en ogive
      const demi = (h, w, H0) => (h < H0 ? w : max(0, -w + sqrt(max(0, 4 * w * w - (h - H0) ** 2)))),
        bande = (h0, h1, w, H0, e, col, u0 = -1, u1 = 1) => {
          const a0 = demi(h0, w, H0),
            a1 = demi(h1, w, H0);
          plat(
            [
              [u0 * a0, h0],
              [u1 * a0, h0],
              [u1 * a1, h1],
              [u0 * a1, h1]
            ],
            e,
            col
          );
        },
        HN = 2.7, // de l'appui à la naissance de l'ogive
        W = 0.46,
        cadre = (w, e, col, bas) => {
          const fin = HN + w * 1.72;
          bande(bas, HN, w, HN, e, col);
          for (let k = 0; k < 6; k++) bande(lerp(HN, fin, k / 6), lerp(HN, fin, (k + 1) / 6), w, HN, e, col);
        };
      cadre(W + 0.17, 0.03, '#e9dabb', -0.16);
      cadre(W, 0.035, '#2b2622', 0);
      const n = 11,
        fin = HN + W * 1.6;
      for (let j = 0; j < n; j++)
        for (let i = 0; i < 4; i++) {
          const h0 = (j * fin) / n + 0.03,
            h1 = ((j + 1) * fin) / n - 0.015,
            r = i % 3 === 0 ? (j % 2 ? 2 : 6) : [0, 1, 5, 3, 4][floor(hz(j + Math.round(x), i + Math.round(z), 3) * 5)];
          bande(h0, h1, W - 0.03, HN, 0.045, COUL[r], -1 + i / 2 + 0.035, -1 + (i + 1) / 2 - 0.035);
        }
    }
  }
  A.toit('verre', b, {m: new Map([['x', {p: P, n: N, c: K}]])});
}
