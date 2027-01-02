/* ---------- mobilier de la station : skis, dameuse, canons à neige, remontée, rochers, igloo, patinoire ---------- */
// mêmes règles que les autres meubles (464-interieurs.js) : x à droite, z vers l'avant, y depuis le sol ; centrés sur leur origine
const BLANC = '#e6edf6',
  ACIER_ = '#8d979d',
  ROUGE = '#a83a30',
  ROCHE = ['#6d6c70', '#77757a', '#625f63'];
// une boule à facettes, cabossée, toujours la même pour un même k
function caillou(k, rx, ry, rz, det = 1, creux = 0.36) {
  const g = new T.IcosahedronGeometry(1, det),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i),
      q = 1 - creux * hz(Math.round(x * 50) + k * 7, Math.round(y * 50), Math.round(z * 50));
    P.setXYZ(i, x * q * rx, y * q * ry, z * q * rz);
  }
  g.deleteAttribute('uv');
  g.setIndex([...Array(P.count).keys()]);
  g.computeVertexNormals();
  return g;
}
Object.assign(MEUBLES, {
  // rocher, à moitié enfoui : r de large, h de haut ; k choisit sa forme
  rocher(m, r = 1.5, h = 1.6, k = 0) {
    m.geo(caillou(k, r, h * 1.15, r * 0.84), 0, h * 0.12, 0, ROCHE[k % 3]);
    m.geo(caillou(k + 3, r * 0.6, h * 0.6, r * 0.56), r * 0.6, h * 0.08, r * 0.42, ROCHE[(k + 1) % 3]);
    m.so(0, 0, 0, r * 1.45, h * 0.94, r * 1.15, 'stone', 1, 0.3);
  },
  // tas de neige ; talus : le bourrelet que laisse le chasse-neige, le long de x
  congere(m, r = 1.1, h = 0.8) {
    m.bl(0, 0, 0, r, BLANC, h / r, 12);
    m.bl(r * 0.65, 0, r * 0.3, r * 0.62, BLANC, (h * 0.8) / r, 10);
    m.so(0, 0, 0, r * 1.5, h * 0.8, r * 1.35, 'bag', 1);
  },
  talus(m, l = 4, h = 0.95, k = 0) {
    const n = Math.round(l / 0.45),
      P = [],
      X = [];
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * 2 - 1,
        // arrondi aux deux bouts, cabossé entre les deux
        b = sqrt(max(0, 1 - abs(t) ** 5)),
        q = vn(i * 0.55 + k * 1.7, k * 3.1 + 2),
        y = b * h * (0.78 + q * 0.42),
        e = (0.3 + 0.7 * b) * (0.66 + 0.16 * vn(i * 0.5 + 9, k));
      for (let j = 0; j <= 8; j++) {
        const a = (j / 8) * PI;
        P.push((t * l) / 2, y * sin(a) ** 0.8, e * cos(a) + (q - 0.5) * 0.25);
        if (i < n && j < 8) X.push(i * 9 + j, i * 9 + j + 9, i * 9 + j + 1, i * 9 + j + 1, i * 9 + j + 9, i * 9 + j + 10);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setIndex(X);
    g.computeVertexNormals();
    m.geo(g, 0, 0, 0, BLANC);
    m.so(0, 0, 0, l, h * 0.86, 0.9, 'bag', 1);
  },
  bonhomme(m, col = ROUGE) {
    m.bl(0, 0.42, 0, 0.52, BLANC, 0.92, 12);
    m.bl(0, 1.08, 0, 0.38, BLANC, 0.95, 11);
    m.bl(0, 1.62, 0, 0.27, BLANC, 1, 10);
    m.cy(0, 1.34, 0, 0.27, 0.11, col, 0.24, 10);
    m.bo(0.16, 1.02, 0.34, 0.1, 0.4, 0.05, col, 0.12, -0.2);
    m.cy(0, 1.82, 0, 0.32, 0.04, '#2b2c30', 0.32, 12);
    m.cy(0, 1.86, 0, 0.2, 0.28, '#2b2c30', 0.19, 12);
    m.geo(new T.ConeGeometry(0.045, 0.3, 7), 0, 1.62, 0.36, '#d9772e', PI / 2);
    for (const s of [-1, 1]) {
      m.bl(s * 0.1, 1.7, 0.24, 0.032, '#1d1f22', 1, 6);
      m.bo(s * 0.62, 1.14, 0, 0.62, 0.035, 0.035, '#4d3a2b', s * 0.45);
    }
    for (const y of [0.95, 1.12]) m.bl(0, y, 0.36, 0.03, '#1d1f22', 1, 6);
    m.so(0, 0, 0, 0.85, 1.8, 0.85, 'bag');
  },
  // râtelier et paires de skis ; n : paires
  skis(m, n = 7, tout = 1) {
    const l = n * 0.3 + 0.3,
      K = ['#a83a30', '#2f6f86', '#d8a23c', '#3f6b4c', '#e6e2d6', '#5b4a7a', '#26292d'];
    if (tout) {
      for (const s of [-1, 1]) m.bo(s * (l / 2), 0, 0, 0.08, 1.15, 0.5, BOISF);
      for (const [y, z] of [
        [0.32, 0.1],
        [1.02, -0.08]
      ])
        m.bo(0, y, z, l, 0.08, 0.08, BOISC);
    }
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.3,
        c = K[floor(hz(i, n, 2) * K.length)],
        h = 1.55 + hz(i, n, 5) * 0.28;
      if (hz(i, n, 7) < 0.14) continue;
      for (const s of [-1, 1]) {
        m.bo(x + s * 0.05, 0.02, 0.06, 0.082, h, 0.025, c, s * 0.012, -0.11);
        m.bo(x + s * 0.05, h * 0.47, 0.06, 0.07, 0.26, 0.09, '#2b3036', 0, -0.11);
      }
      m.bo(x + 0.13, 0, 0.16, 0.02, 1.2, 0.02, '#9aa2a6', 0.03, -0.16);
    }
    m.so(0, 0, 0, l + 0.1, 1.2, 0.5);
  },
  luge(m, col = ROUGE, debout = 0) {
    if (debout) {
      for (const s of [-1, 1]) m.bo(s * 0.17, 0, 0, 0.04, 1.05, 0.05, BOISC, 0, -0.16);
      for (let i = 0; i < 4; i++) m.bo(0, 0.2 + i * 0.2, -0.02 - i * 0.03, 0.42, 0.13, 0.025, col, 0, -0.16);
      return;
    }
    for (const s of [-1, 1]) {
      m.bo(s * 0.2, 0.02, 0, 0.04, 0.05, 1.05, BOISC);
      for (const z of [-0.35, 0.3]) m.bo(s * 0.2, 0.06, z, 0.04, 0.16, 0.05, BOISC);
    }
    for (let i = 0; i < 3; i++) m.bo((i - 1) * 0.15, 0.21, -0.02, 0.13, 0.025, 0.92, col);
  },
  motoneige(m, col = '#2f6f86') {
    m.bo(-0.35, 0.02, 0, 1.5, 0.34, 0.42, '#1e2024');
    m.rond(0.38, 0.2, 0, 0.18, 0.4, '#1e2024', 1, 10);
    m.rond(-1.08, 0.2, 0, 0.18, 0.4, '#1e2024', 1, 10);
    m.bo(0.35, 0.36, 0, 1.15, 0.36, 0.66, col);
    m.bo(0.55, 0.66, 0, 0.62, 0.18, 0.5, col, -0.35);
    m.bo(-0.58, 0.42, 0, 1.05, 0.24, 0.4, '#2b2c30');
    m.bo(0.34, 0.86, 0, 0.05, 0.42, 0.5, '#7d93a0', 0.55);
    m.bo(0.12, 0.96, 0, 0.05, 0.05, 0.74, '#1e2024');
    m.bo(0.98, 0.52, 0, 0.08, 0.16, 0.34, '#fff0c4', -0.3);
    for (const s of [-1, 1]) {
      m.bo(1.0, 0.03, s * 0.42, 1.05, 0.05, 0.15, '#26292d');
      m.bo(1.5, 0.09, s * 0.42, 0.2, 0.04, 0.15, '#26292d', 0.6);
      m.bo(0.86, 0.1, s * 0.4, 0.06, 0.4, 0.06, ACIER_, 0, s * 0.3);
    }
    m.so(0.05, 0, 0, 2.3, 0.85, 0.8, 'steel');
  },
  // l'engin qui dame les pistes, le long de x
  dameuse(m, col = '#a83a30') {
    for (const t of [-1, 1]) {
      m.bo(0, 0.1, t * 1.3, 4.4, 0.72, 1.05, '#1e2024');
      for (const x of [-2.15, 2.15]) m.rond(x, 0.46, t * 1.3, 0.36, 1.05, '#1e2024', 1, 12);
      for (let i = 0; i < 6; i++) m.rond(-1.75 + i * 0.7, 0.44, t * 1.84, 0.26, 0.06, ACIER_, 1, 10);
      for (let i = 0; i < 13; i++) m.bo(-2.2 + i * 0.37, 0.8, t * 1.3, 0.07, 0.06, 1.1, '#4a5157');
    }
    m.bo(0, 0.6, 0, 4.3, 0.55, 1.7, '#2b3036');
    m.bo(-0.9, 1.1, 0, 2.4, 0.62, 2.1, col);
    m.bo(-1.1, 1.7, 0, 1.9, 0.5, 1.7, clair(col, 0.9));
    for (let i = 0; i < 5; i++) m.bo(-1.9 + i * 0.3, 1.72, 0.86, 0.18, 0.4, 0.03, '#26292d');
    // la cabine, toute en vitres
    m.bo(1.05, 1.1, 0, 1.5, 0.5, 2, col);
    m.bo(1.05, 1.6, 0, 1.4, 0.95, 1.9, VERRE_, -0.05);
    for (const t of [-1, 1]) for (const x of [0.4, 1.68]) m.bo(x, 1.6, t * 0.95, 0.09, 0.95, 0.09, col);
    m.bo(1.0, 2.54, 0, 1.6, 0.13, 2.05, col);
    for (const t of [-0.7, -0.25, 0.25, 0.7]) m.bo(1.72, 2.66, t, 0.16, 0.16, 0.22, '#fff0c4');
    m.cy(0.55, 2.67, 0, 0.1, 0.18, '#e8983a', 0.07, 8);
    // la lame devant, la fraise derrière
    m.bo(3.25, 0.16, 0, 0.1, 1.1, 4.5, '#3f4a52', -0.12);
    for (let i = 0; i < 9; i++) m.bo(3.33, 0.16, -2.1 + i * 0.52, 0.05, 1.05, 0.06, ACIER_, -0.12);
    for (const t of [-1, 1]) {
      m.bo(3.05, 0.2, t * 2.3, 0.55, 0.95, 0.08, '#3f4a52');
      m.bo(2.6, 0.45, t * 0.7, 1.2, 0.14, 0.14, ACIER_);
      m.bo(-2.6, 0.42, t * 0.7, 1.1, 0.12, 0.12, ACIER_);
    }
    m.bo(-3.1, 0.08, 0, 0.75, 0.44, 4.3, '#3f4a52');
    m.so(0, 0, 0, 4.8, 1.15, 3.7, 'steel', 1);
    m.so(-0.1, 1.1, 0, 3.7, 1.5, 2, 'steel', 1);
    m.so(3.2, 0, 0, 0.35, 1.2, 4.5, 'steel', 1);
    m.so(-3.1, 0, 0, 0.75, 0.52, 4.3, 'steel', 1);
  },
  // canon à neige : un gros ventilateur sur pied, qui souffle vers l'avant
  canon(m, col = '#d8a23c') {
    for (const [x, z] of [
      [-0.55, -0.5],
      [0.55, -0.5],
      [0, 0.72]
    ])
      m.bo(x / 2, 0.1, z / 2, 0.08, 0.1, 0.9, '#3a4248', 0, 0.16, atan2(x, z));
    m.cy(0, 0.1, 0, 0.11, 1.2, '#3a4248', 0.09, 8);
    m.bo(0, 1.2, 0, 1.0, 0.1, 0.2, '#3a4248');
    for (const s of [-1, 1]) m.bo(s * 0.5, 1.2, 0, 0.07, 0.6, 0.2, '#3a4248');
    m.geo(new T.CylinderGeometry(0.46, 0.38, 0.95, 16, 1, true), 0, 1.78, 0.06, col, PI / 2 - 0.3);
    m.geo(new T.CylinderGeometry(0.5, 0.5, 0.12, 16, 1, true), 0, 1.91, 0.47, '#2b3036', PI / 2 - 0.3);
    m.geo(new T.CylinderGeometry(0.36, 0.36, 0.04, 14), 0, 1.72, -0.1, '#26292d', PI / 2 - 0.3);
    m.bo(0.66, 0.9, -0.1, 0.24, 0.5, 0.36, '#e6e2d6');
    m.so(0, 0, 0, 1, 2.2, 0.8, 'steel');
  },
  // jalon de bord de piste ; porte de slalom
  jalon(m, col = '#2f6f86') {
    m.cy(0, -0.2, 0, 0.035, 1.9, col, 0.035, 6);
    m.cy(0, 1.4, 0, 0.037, 0.24, '#e8983a', 0.037, 6);
    m.cy(0, 1.5, 0, 0.17, 0.02, col, 0.17, 12);
  },
  porteSlalom(m, col = ROUGE, l = 3) {
    for (const s of [-1, 1]) {
      m.cy(s * (l / 2), -0.2, 0, 0.022, 2, col, 0.02, 6);
      m.cy(s * (l / 2 + 0.62), -0.2, 0, 0.022, 2, col, 0.02, 6);
      m.bo(s * (l / 2 + 0.31), 1.05, 0, 0.6, 0.52, 0.015, col);
      m.bo(s * (l / 2 + 0.31), 1.24, 0.01, 0.6, 0.1, 0.015, BLANC);
    }
  },
  // filet orange de sécurité, le long de x
  filetNeige(m, l = 6) {
    const n = Math.round(l / 2);
    for (let i = 0; i <= n; i++) m.bo((i / n - 0.5) * l, -0.1, 0, 0.05, 1.5, 0.05, '#3a4248');
    for (let i = 0; i < 6; i++) m.bo(0, 0.1 + i * 0.22, 0.01, l, 0.045, 0.012, '#d9682e');
    for (let i = 0, k = Math.round(l / 0.24); i < k; i++) m.bo((i + 0.5) * (l / k) - l / 2, 0.1, 0.012, 0.03, 1.14, 0.01, '#d9682e');
    m.so(0, 0, 0, l, 1.2, 0.06);
  },
  // plan des pistes sous un petit toit ; flèches de direction
  planDesPistes(m) {
    for (const s of [-1, 1]) m.bo(s * 1.45, 0, 0, 0.15, 2.5, 0.15, BOISF);
    m.bo(0, 0.85, 0, 2.8, 1.5, 0.08, '#dfe8ef');
    m.bo(0, 0.85, -0.05, 2.8, 1.5, 0.04, BOIS);
    m.bo(0, 0.78, 0.01, 2.9, 0.1, 0.12, BOISC);
    for (const s of [-1, 1]) m.bo(0, 2.5, s * 0.22, 3.4, 0.07, 0.62, BOIS, 0, s * 0.5);
    const M = [
      [-0.9, 0.7, 0.5],
      [-0.15, 1, 0.62],
      [0.75, 0.8, 0.55]
    ];
    for (const [x, h, l] of M) {
      m.geo(new T.ConeGeometry(l, h, 3).scale(1, 1, 0.04), x, 1.05 + h / 2, 0.05, '#9fb6c8');
      m.geo(new T.ConeGeometry(l * 0.4, h * 0.4, 3).scale(1, 1, 0.05), x, 1.05 + h * 0.8, 0.06, '#ffffff');
    }
    for (const [x, y, c, a] of [
      [-0.55, 1.2, '#2f6f86', 0.5],
      [0.1, 1.25, ROUGE, -0.7],
      [0.6, 1.18, '#26292d', 0.9]
    ])
      m.bo(x, y, 0.085, 0.045, 0.66, 0.02, c, a);
    m.so(0, 0, 0, 3, 2.6, 0.3);
  },
  fleche(m, ...K) {
    m.bo(0, 0, 0, 0.1, 1.3 + K.length * 0.36, 0.1, BOISF);
    K.forEach((c, i) => {
      const s = i % 2 ? -1 : 1;
      m.bo(s * 0.34, 1.25 + i * 0.36, 0.06, 0.95, 0.24, 0.05, c);
      m.bo(s * 0.86, 1.285 + i * 0.36, 0.06, 0.17, 0.17, 0.05, c, PI / 4);
    });
    m.so(0, 0, 0, 0.14, 2, 0.14);
  },
  // igloo : on y entre accroupi, par l'avant
  igloo(m, r = 2) {
    const n = 14,
      e = 6;
    for (let j = 0; j < e; j++) {
      const a0 = (j / e) * (PI / 2) * 0.94,
        a1 = ((j + 1) / e) * (PI / 2) * 0.94,
        k = j < 4 ? n : 8;
      for (let i = 0; i < k; i++) {
        const t = ((i + (j % 2) / 2) / k) * 2 * PI,
          d = abs(atan2(sin(t), cos(t)));
        if (j < 2 && d < 0.42) continue;
        const am = (a0 + a1) / 2,
          h = (a1 - a0) * r * 0.97;
        m.geo(
          new T.BoxGeometry((2 * PI * r * cos(am)) / k - 0.03, h, 0.3),
          sin(t) * r * cos(am),
          r * sin(am) * 1.02,
          cos(t) * r * cos(am),
          hz(i, j, 1) < 0.5 ? BLANC : '#d3dfec',
          -am,
          t
        );
      }
    }
    // l'entrée, une petite voûte
    for (const s of [-1, 1]) m.bo(s * 0.72, 0, r + 0.25, 0.3, 1.0, 1.1, BLANC);
    for (const [x, a] of [
      [-0.46, 0.7],
      [0.46, -0.7]
    ])
      m.bo(x, 1.02, r + 0.25, 0.72, 0.26, 1.1, '#d3dfec', a);
    m.bo(0, 1.24, r + 0.25, 0.5, 0.26, 1.12, BLANC);
    for (let i = 0; i < 12; i++) {
      const t = ((i + 0.5) / 12) * 2 * PI,
        d = abs(atan2(sin(t), cos(t)));
      if (d < 0.5) continue;
      m.so(sin(t) * r * 0.97, 0, cos(t) * r * 0.97, r * 0.54, 1.25, 0.34, 'bag', 1, t);
    }
    for (const s of [-1, 1]) m.so(s * 0.74, 0, r + 0.25, 0.34, 1.2, 1.1, 'bag', 1);
    m.so(0, 1.5, 0, r * 1.15, 0.45, r * 1.15, 'bag', 1);
  },
  // un panier de fer où l'on brûle du bois
  brasero(m) {
    for (const s of [-1, 1]) for (const t of [-1, 1]) m.bo(s * 0.22, 0, t * 0.22, 0.05, 0.42, 0.05, '#26292d', -s * 0.12, t * 0.12);
    m.cy(0, 0.38, 0, 0.3, 0.06, '#26292d', 0.33, 10);
    for (let i = 0; i < 10; i++) m.bo(sin(i * 0.628) * 0.37, 0.4, cos(i * 0.628) * 0.37, 0.04, 0.44, 0.04, '#26292d');
    m.cy(0, 0.82, 0, 0.4, 0.05, '#26292d', 0.4, 10);
    for (let i = 0; i < 4; i++) m.bo(0, 0.52 + (i % 2) * 0.1, 0, 0.1, 0.1, 0.6, '#5a3a24', 0, 0, i * 0.8);
    m.bl(0, 0.62, 0, 0.24, '#ff7a2a', 0.8, 7);
    m.bl(0.06, 0.76, 0.04, 0.13, '#ffc04a', 1.3, 6);
    m.feu(0, 1, 0, 'forge');
    m.so(0, 0, 0, 0.7, 0.86, 0.7, 'steel');
  },
  // bande de la patinoire, le long de x ; cage
  bande(m, l = 4) {
    m.bo(0, 0, 0, l, 1.02, 0.1, '#e9edf0');
    m.bo(0, 0, 0.055, l, 0.2, 0.02, '#d8b03c');
    m.bo(0, 0, -0.055, l, 0.2, 0.02, '#d8b03c');
    m.bo(0, 1.02, 0, l, 0.08, 0.16, ROUGE);
    for (const s of [-1, 1]) m.bo(s * (l / 2 - 0.04), 0, 0.09, 0.08, 1.02, 0.1, ACIER_);
    m.so(0, 0, 0, l, 1.1, 0.14, 'wood', 1);
  },
  cage(m) {
    for (const s of [-1, 1]) {
      m.cy(s * 0.92, 0, 0, 0.035, 1.2, ROUGE, 0.035, 7);
      m.bo(s * 0.92, 0.02, -0.45, 0.04, 0.04, 0.9, '#e6e2d6');
      for (let i = 0; i < 5; i++) m.bo(s * 0.92, 0.2 + i * 0.22, -0.42, 0.02, 0.02, 0.84, '#dfe3e6');
    }
    m.bo(0, 1.18, 0, 1.9, 0.07, 0.07, ROUGE);
    for (let i = 0; i < 9; i++) m.bo(-0.84 + i * 0.21, 0, -0.84, 0.02, 1.1, 0.02, '#dfe3e6');
    for (let i = 0; i < 5; i++) m.bo(0, 0.2 + i * 0.22, -0.84, 1.84, 0.02, 0.02, '#dfe3e6');
    m.so(0, 0, -0.84, 1.9, 1.15, 0.06);
  },
  // trou de pêche dans la glace : le seau, le tabouret, la canne
  trouGlace(m) {
    m.cy(0, 0.005, 0, 0.36, 0.012, '#16303f', 0.36, 14);
    for (let i = 0; i < 7; i++) m.bl(sin(i * 0.9) * 0.46, 0, cos(i * 0.9) * 0.46, 0.1 + hz(i, 2) * 0.06, BLANC, 0.6, 6);
    m.cy(0.9, 0, 0.1, 0.13, 0.28, ACIER_, 0.16, 10);
    m.cy(0.2, 0, 1, 0.16, 0.36, BOIS, 0.18, 8);
    m.bo(0.1, 0.5, 0.5, 0.025, 0.025, 1.3, BOISC, 0, 0.5);
  },
  // pylône de la télécabine ; h : hauteur du câble ; les deux câbles passent à 1,9 m de part et d'autre
  pylone(m, h = 9) {
    m.cy(0, -0.6, 0, 0.85, 1.2, '#a8a69c', 0.75, 12);
    m.cy(0, 0.5, 0, 0.42, h - 0.9, '#5f6f78', 0.27, 12);
    for (let i = 0, n = floor(h / 0.45) - 2; i < n; i++) m.bo(0, 1.2 + i * 0.45, -0.42, 0.34, 0.04, 0.05, ACIER_);
    m.bo(0, h - 0.5, 0, 4.6, 0.3, 0.36, '#5f6f78');
    for (const s of [-1, 1]) {
      m.bo(s * 1.9, h - 0.34, 0, 0.14, 0.26, 2.5, '#3a4248');
      for (let i = 0; i < 6; i++)
        m.geo(new T.CylinderGeometry(0.17, 0.17, 0.1, 10), s * 1.9, h - 0.1, -1.1 + i * 0.44, '#26292d', 0, 0, PI / 2);
      m.bo(s * 2.25, h - 0.16, 0, 0.5, 0.05, 2.3, ACIER_);
    }
    m.so(0, 0, 0, 0.9, h, 0.9, 'steel', 1);
  },
  // la grande roue où tourne le câble, et sa charpente ; y : hauteur du câble
  poulie(m, y = 5.3) {
    m.geo(new T.CylinderGeometry(1.95, 1.95, 0.16, 26), 0, y, 0, '#5f6f78');
    m.geo(new T.CylinderGeometry(1.6, 1.6, 0.18, 26), 0, y, 0, '#2b3036');
    for (let i = 0; i < 4; i++) m.geo(new T.BoxGeometry(3.4, 0.2, 0.16), 0, y, 0, '#5f6f78', 0, (i * PI) / 4);
    m.cy(0, y - 0.35, 0, 0.3, 1, ACIER_, 0.3, 12);
    m.bo(0, y + 0.55, 0, 0.5, 0.26, 4.6, '#a83a30');
    for (const s of [-1, 1]) m.bo(0, 0, s * 2.35, 0.34, y + 0.8, 0.34, '#a83a30');
    for (const s of [-1, 1]) m.so(0, 0, s * 2.35, 0.4, y, 0.4, 'steel', 1);
  },
  // moteur et pupitre de la gare ; barrières d'attente ; quai d'embarquement
  machinerie(m) {
    m.bo(0, 0, 0, 2.4, 0.3, 1.3, '#8b8d8a');
    m.rond(-0.4, 0.85, 0, 0.5, 1.2, '#3f5f6a', 0, 14);
    m.bo(0.75, 0.3, 0, 0.7, 1.05, 0.8, '#a83a30');
    m.rond(0.28, 0.85, 0, 0.62, 0.12, ACIER_, 0, 16);
    m.bo(-0.4, 0.3, 0, 0.9, 0.2, 0.9, '#2b3036');
    m.so(0, 0, 0, 2.4, 1.4, 1.3, 'steel', 1);
  },
  tourniquet(m, n = 3) {
    for (let i = 0; i <= n; i++) {
      const x = (i - n / 2) * 1.25;
      m.bo(x, 0, 0, 0.22, 1, 1, ACIER_);
      m.bo(x, 1, 0, 0.26, 0.06, 1.05, '#2b3036');
      m.so(x, 0, 0, 0.26, 1.05, 1, 'steel');
      if (i < n) for (const a of [0.4, -0.5]) m.bo(x + 0.34, 0.78 + a * 0.25, 0.1, 0.46, 0.04, 0.04, '#c8ced1', a);
    }
  },
  // cabine posée au sol, portes ouvertes ou non ; la même passe sur le câble
  cabine1(m, col = ROUGE) {
    dessinerCabine(m, col, 0);
    m.so(0, 0, 0, 1.6, 2.1, 1.9, 'steel');
  },
  // petit chalet du marché d'hiver, comptoir vers l'avant
  chaletMarche(m, col = ROUGE) {
    const l = 2.7;
    m.bo(0, 0, 0, l, 0.1, 1.9, BOISF);
    m.bo(0, 0.1, 0.9, l, 0.92, 0.1, BOIS);
    m.bo(0, 1.02, 0.98, l + 0.1, 0.07, 0.5, BOISC);
    m.bo(0, 0.1, -0.9, l, 2.1, 0.08, BOIS);
    for (const s of [-1, 1]) {
      m.bo(s * (l / 2 - 0.04), 0.1, 0, 0.08, 2.1, 1.8, clair(BOIS, 0.9));
      m.bo(s * (l / 2 - 0.05), 0.1, 0.92, 0.12, 2.1, 0.12, BOISF);
      m.bo(s * 0.78, 2.48, 0, 1.78, 0.08, 2.7, '#5b6068', -s * 0.52);
      m.geo(new T.CylinderGeometry(0.95, 0.95, 0.07, 3).scale(0.94, 1, 0.55), 0, 2.48, s * 0.94, BOIS, PI / 2, PI);
    }
    for (let i = 0; i < 9; i++) m.bo((i - 4) * 0.3, 1.98, 1.16, 0.3, 0.2, 0.02, i % 2 ? '#ece2c8' : col);
    for (let i = 0; i < 6; i++) {
      const x = -1.05 + i * 0.42,
        h = hz(i, l, 3);
      if (h < 0.4) m.cy(x, 1.09, 0.95, 0.075, 0.2, ['#a83a30', '#d8a23c', '#3f6b4c'][i % 3], 0.06, 8);
      else m.bo(x, 1.09, 0.95, 0.24, 0.12 + h * 0.1, 0.24, ['#c98b4f', '#e6d3a8', '#8c4a36'][i % 3]);
    }
    m.bo(-0.6, 1.5, -0.82, 1.1, 0.05, 0.22, BOISC);
    for (let i = 0; i < 4; i++) m.cy(-1 + i * 0.27, 1.55, -0.82, 0.05, 0.22, ['#7a2f2a', '#3f6b4c', '#c98b2f'][i % 3], 0.03, 7);
    m.feu(0, 2.05, 0.5, 'lanterne');
    m.so(0, 0, 0.95, l, 1.08, 0.3, 'wood', 1);
    m.so(0, 0, -0.9, l, 2.3, 0.14, 'wood', 1);
    for (const s of [-1, 1]) m.so(s * (l / 2 - 0.05), 0, 0, 0.14, 2.3, 1.8, 'wood', 1);
  },
  // grand sapin décoré, au milieu de la place
  // l'arbre lui-même est posé à part, avec la matière des sapins (laPlaceMS)
  sapinNoel(m, k = 1.55) {
    const K = ['#c8402f', '#e0ac3c', '#d9dde2', '#3f7f9a'];
    for (let i = 0; i < 74; i++) {
      const t = (i + 0.5) / 74,
        a = i * 2.4,
        r = (1 - t) * 2.08 * k * 0.98 + 0.1;
      m.bl(cos(a) * r, 1.35 * k + t * 6 * k, sin(a) * r, 0.11 + 0.04 * hz(i, 1), K[i % 4], 1, 7);
    }
    m.geo(caillou(1, 0.3, 0.42, 0.12, 0, 0.1), 0, 8.15 * k + 0.35, 0, '#f0c04a');
    m.cy(0, 0, 0, 1.35, 0.5, BOIS, 1.5, 12);
    m.cy(0, 0.5, 0, 1.46, 0.06, BLANC, 1.4, 12);
    for (let i = 0; i < 6; i++) m.feu(cos(i * 1.05) * 1.9, 1.4 + i * 1.25, sin(i * 1.05) * 1.9, 'fanion');
    m.so(0, 0, 0, 2.5, 0.6, 2.5, 'wood', 1);
    m.so(0, 0.5, 0, 0.5, 4, 0.5, 'wood', 1);
  }
});
// du dessous du plancher au câble
const BRAS = 2.65;
// la cabine de la télécabine, son bras et sa pince ; y : dessous du plancher. Sert aux meubles et à celles qui roulent
function dessinerCabine(m, col, bras) {
  m.bo(0, 0.1, 0, 1.5, 0.8, 1.8, col);
  m.bo(0, 0.04, 0, 1.3, 0.1, 1.6, '#2b3036');
  m.bo(0, 0.9, 0, 1.46, 0.95, 1.76, '#54677a');
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) m.bo(s * 0.72, 0.88, t * 0.86, 0.09, 1, 0.09, clair(col, 0.86));
    m.bo(s * 0.765, 0.16, 0, 0.03, 1.66, 0.05, '#26292d');
    m.bo(0, 0.42, s * 0.91, 1.1, 0.16, 0.03, '#e6e2d6');
  }
  m.bo(0, 1.85, 0, 1.62, 0.12, 1.92, clair(col, 0.8));
  m.bo(0, 1.97, 0, 1.3, 0.08, 1.6, BLANC);
  if (!bras) return;
  m.bo(0, 2, 0, 0.1, 0.6, 0.1, '#3a4248');
  m.bo(0, BRAS - 0.1, 0, 0.16, 0.16, 0.6, '#26292d');
}
