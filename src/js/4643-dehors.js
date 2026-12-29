/* ---------- meubles de dehors : jardins, cours, ferme, forge ---------- */
// mêmes règles que les autres meubles (464-interieurs.js) ; ceux-ci sont centrés sur leur origine, sauf ceux qui s'adossent
const TERRE = '#5b4028',
  FEUIL = ['#5f8a3a', '#7a9a44', '#4d7a3f', '#6f9440'];
Object.assign(MEUBLES, {
  // clôture de jardin, le long de x ; h : hauteur des lattes
  cloture(m, l = 4, col = '#e6dcc4', h = 0.92) {
    const n = Math.round(l / 0.24),
      p = max(1, Math.round(l / 1.9));
    for (let i = 0; i <= p; i++) m.bo(-l / 2 + (i * l) / p, 0, 0, 0.1, h + 0.12, 0.1, clair(col, 0.8));
    for (const y of [0.26, 0.66]) m.bo(0, y, 0.02, l, 0.07, 0.04, clair(col, 0.86));
    for (let i = 0; i < n; i++) {
      const x = -l / 2 + ((i + 0.5) * l) / n;
      m.bo(x, 0.07, 0.055, 0.12, h - 0.12 + (i % 2) * 0.05, 0.025, i % 3 ? col : clair(col, 0.93));
      m.bo(x, h - 0.1 + (i % 2) * 0.05, 0.055, 0.085, 0.085, 0.024, col, PI / 4);
    }
    m.so(0, 0, 0.02, l, h, 0.1);
  },
  // portillon ouvert, avec ses deux poteaux
  portillon(m, l = 1.5, col = '#e6dcc4') {
    for (const s of [-1, 1]) {
      m.bo((s * l) / 2, 0, 0, 0.16, 1.25, 0.16, clair(col, 0.8));
      m.bo((s * l) / 2, 1.25, 0, 0.21, 0.07, 0.21, col);
      m.so((s * l) / 2, 0, 0, 0.16, 1.25, 0.16);
    }
    for (let i = 0; i < 5; i++) m.bo(-l / 2 + 0.1, 0.1, 0.18 + i * 0.24, 0.03, 0.82, 0.13, col);
    for (const y of [0.24, 0.66]) m.bo(-l / 2 + 0.07, y, 0.66, 0.035, 0.07, 1.2, clair(col, 0.86));
  },
  // planches surélevées ; l'ordre des cultures dépend de l'endroit
  potager(m, n = 3, l = 4.4) {
    const pas = 1.45;
    for (let k = 0; k < n; k++) {
      const z = (k - (n - 1) / 2) * pas,
        sorte = floor(hz(m.b.x + m.o.u + k, m.b.z + m.o.v, 5) * 5);
      for (const s of [-1, 1]) {
        m.bo(0, 0, z + s * 0.43, l, 0.3, 0.06, '#8a6240');
        m.bo((s * l) / 2, 0, z, 0.06, 0.3, 0.92, '#7a5434');
      }
      m.bo(0, 0, z, l - 0.06, 0.25, 0.8, TERRE);
      const N = Math.round(l / (sorte === 2 ? 0.55 : 0.48));
      for (let i = 0; i < N; i++)
        for (const s of sorte === 2 ? [0] : [-0.2, 0.2]) {
          const x = -l / 2 + ((i + 0.5) * l) / N,
            v = FEUIL[(i * 2 + k + (s > 0 ? 1 : 0)) % 4];
          if (sorte === 0) m.bl(x, 0.33, z + s, 0.16, v, 0.75, 6);
          else if (sorte === 1) {
            // poireaux et carottes : un bouquet de feuilles
            for (const t of [-0.35, 0, 0.35]) m.bo(x + t * 0.1, 0.24, z + s, 0.035, 0.34, 0.05, v, -t);
          } else if (sorte === 2) {
            // tomates sur tuteur
            m.bo(x, 0.2, z, 0.03, 1.15, 0.03, '#a5824f');
            m.bl(x, 0.62, z, 0.19, v, 1.5, 6);
            for (const [a, b, c] of [
              [0.14, 0.55, 0.1],
              [-0.13, 0.75, 0.08],
              [0.05, 0.95, 0.13]
            ])
              m.bl(x + a, b, z + c, 0.05, '#c8402e', 1, 5);
          } else if (sorte === 3) {
            m.bl(x, 0.29, z + s, 0.17, v, 0.55, 6);
            if (i % 3 === 0) m.bl(x + 0.08, 0.32, z + s + 0.05, 0.12, '#d9822b', 0.8, 7);
          } else m.bl(x, 0.31, z + s, 0.14, i % 2 ? '#8a4a6a' : v, 0.85, 6);
        }
    }
  },
  tournesols(m, n = 5) {
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.42,
        h = 1.5 + hz(m.b.x + m.o.u + i, m.b.z + m.o.v) * 0.5;
      m.bo(x, 0, 0, 0.035, h, 0.035, '#5f8a3a');
      for (const [y, s] of [
        [0.6, 1],
        [0.95, -1]
      ])
        m.bo(x + s * 0.12, y, 0.02, 0.24, 0.03, 0.14, FEUIL[i % 4], s * 0.4);
      m.rond(x, h, 0.05, 0.19, 0.03, '#ffc42e', 1, 11);
      m.rond(x, h, 0.07, 0.09, 0.04, '#6b4527', 1, 8);
    }
  },
  // cabane à outils : porte en z avant
  cabanon(m, col = '#8a6a48', toit = '#7b6a62') {
    const L = 2.2,
      D = 1.8,
      H0 = 1.95;
    m.bo(0, 0, 0, L, H0, D, col);
    for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) m.bo(-L / 2 + (i * L) / 8, 0, (s * D) / 2, 0.035, H0, 0.03, clair(col, 0.8));
    for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) m.bo((s * L) / 2, 0, -D / 2 + (i * D) / 6, 0.03, H0, 0.035, clair(col, 0.8));
    // pignons et toit à deux pentes
    for (const s of [-1, 1])
      for (let k = 0; k < 4; k++) m.bo((s * L) / 2 - s * 0.03, H0 + k * 0.14, 0, 0.06, 0.15, D * (0.92 - k * 0.24), col);
    for (const s of [-1, 1]) m.bo(0, H0 + 0.27, s * 0.5, L + 0.4, 0.07, 1.28, toit, 0, s * 0.56);
    m.bo(0, H0 + 0.57, 0, L + 0.42, 0.08, 0.16, clair(toit, 0.8));
    m.bo(-0.35, 0.04, D / 2 + 0.02, 0.86, 1.72, 0.05, '#4f7a5c');
    for (const y of [0.35, 1.35]) m.bo(-0.35, y, D / 2 + 0.05, 0.78, 0.09, 0.03, '#3f6148');
    m.bo(0, 0.88, D / 2 + 0.06, 0.05, 0.12, 0.04, FER);
    m.bo(0.62, 1.05, D / 2 + 0.01, 0.55, 0.5, 0.04, '#e6dcc4');
    m.bo(0.62, 1.1, D / 2 + 0.02, 0.45, 0.4, 0.04, '#8fb3c4');
    m.bo(0.62, 1.1, D / 2 + 0.045, 0.03, 0.4, 0.02, '#e6dcc4');
    m.so(0, 0, 0, L, H0 + 0.4, D);
  },
  // serre de jardin : on y entre par les deux bouts ; le vitrage laisse voir, pas passer
  serre(m, l = 4, w = 2.6) {
    const c = '#e9e6da',
      h = 1.75;
    for (const s of [-1, 1]) {
      const x = (s * w) / 2;
      m.bo(x, 0, 0, 0.16, 0.5, l, '#b08a6c');
      for (let i = 0; i <= 5; i++) m.bo(x, 0.5, -l / 2 + (i * l) / 5, 0.05, h - 0.5, 0.05, c);
      m.bo(x, h, 0, 0.07, 0.07, l, c);
      m.bo(x, 1.1, 0, 0.04, 0.04, l, c);
      m.so(x, 0, 0, 0.16, 0.5, l, 'stone');
      m.so(x, 0.5, 0, 0.05, h - 0.45, l);
      for (let i = 0; i <= 5; i++) m.bo((s * w) / 4, h + 0.32, -l / 2 + (i * l) / 5, w / 2 + 0.12, 0.05, 0.05, c, -s * 0.52);
      // étagère de semis
      m.bo(x - s * 0.36, 0.72, 0, 0.5, 0.05, l - 0.5, '#9a7348');
      for (let i = 0; i < 6; i++) {
        const z = -l / 2 + 0.55 + (i * (l - 1.1)) / 5;
        m.cy(x - s * 0.36, 0.77, z, 0.09, 0.15, '#c9703f', 0.12, 7);
        m.bl(x - s * 0.36, 1.0, z, 0.15, FEUIL[(i + (s > 0 ? 1 : 0)) % 4], 1, 6);
      }
      for (const t of [-1, 1]) m.bo(x - s * 0.36, 0, t * (l / 2 - 0.4), 0.4, 0.72, 0.05, '#7a5434');
      m.so(x - s * 0.36, 0, 0, 0.5, 0.78, l - 0.5);
    }
    m.bo(0, h + 0.66, 0, 0.08, 0.08, l, c);
    for (const t of [-1, 1]) for (const s of [-1, 1]) m.bo(s * 0.5, 0, (t * l) / 2, 0.06, h + 0.36, 0.06, c);
  },
  // tonnelle couverte de vigne
  tonnelle(m, w = 3, d = 2.6) {
    const b = '#8a6240';
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        m.bo((s * w) / 2, 0, (t * d) / 2, 0.12, 2.3, 0.12, b);
        m.so((s * w) / 2, 0, (t * d) / 2, 0.12, 2.3, 0.12);
      }
    for (const t of [-1, 1]) m.bo(0, 2.3, (t * d) / 2, w + 0.5, 0.13, 0.1, b);
    for (let i = 0; i < 6; i++) m.bo(-w / 2 + (i * w) / 5, 2.43, 0, 0.07, 0.09, d + 0.5, clair(b, 1.1));
    for (let i = 0; i < 30; i++) {
      const a = hz(m.b.x + m.o.u + i, m.b.z + m.o.v, 1) - 0.5,
        c = hz(m.b.x + m.o.u + i, m.b.z + m.o.v, 2) - 0.5;
      m.bl(a * w * 1.05, 2.52, c * d * 1.1, 0.34 + (i % 3) * 0.07, FEUIL[i % 4], 0.5, 7);
      if (i % 3 === 0) m.bl(a * w * 0.9, 2.26, c * d * 0.9, 0.09, '#6d3f63', 1.6, 6);
    }
    for (const [s, t] of [
      [-1, -1],
      [1, 1]
    ])
      for (let k = 0; k < 5; k++)
        m.bl((s * w) / 2 + (k % 2 ? 0.06 : -0.05), 0.35 + k * 0.42, (t * d) / 2 + 0.03, 0.2 + (k % 3) * 0.04, FEUIL[k % 4], 1.25, 7);
  },
  poulailler(m) {
    const c = '#a5764a';
    m.bo(-0.95, 0.35, 0, 1.3, 0.78, 1.3, '#b8503a');
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) m.bo(-0.95 + s * 0.62, 1.13 + k * 0.12, 0, 0.06, 0.13, 1 - k * 0.34, '#b8503a');
    for (const [x, z] of [
      [-1.5, -0.55],
      [-1.5, 0.55],
      [-0.4, -0.55],
      [-0.4, 0.55]
    ])
      m.bo(x, 0, z, 0.08, 0.35, 0.08, c);
    for (const s of [-1, 1]) m.bo(-0.95, 1.36, s * 0.36, 1.55, 0.06, 0.92, '#6e5a4e', 0, s * 0.6);
    m.bo(-0.28, 0.42, 0, 0.04, 0.5, 0.42, '#3a2a1c');
    m.bo(0.1, 0.2, 0, 0.85, 0.04, 0.32, c, -0.48);
    // l'enclos
    for (const x of [-0.25, 0.75, 1.75]) for (const s of [-1, 1]) m.bo(x, 0, s * 0.65, 0.06, 0.95, 0.06, c);
    for (const y of [0.3, 0.6, 0.9]) {
      for (const s of [-1, 1]) m.bo(0.75, y, s * 0.65, 2, 0.025, 0.02, '#c9c4b4');
      m.bo(1.75, y, 0, 0.02, 0.025, 1.3, '#c9c4b4');
    }
    // deux poules
    for (const [x, z, a, k] of [
      [0.8, 0.25, 0.6, '#f0e8d8'],
      [1.35, -0.3, 2.4, '#b0643a']
    ]) {
      m.bl(x, 0.2, z, 0.14, k, 0.85, 7);
      m.bl(x + cos(a) * 0.13, 0.34, z + sin(a) * 0.13, 0.065, k, 1.1, 6);
      m.bo(x + cos(a) * 0.13, 0.4, z + sin(a) * 0.13, 0.05, 0.05, 0.05, '#c8402e');
    }
    m.so(-0.95, 0, 0, 1.4, 1.5, 1.3);
    m.so(0.75, 0, 0, 2, 0.95, 1.3);
  },
  ruches(m, n = 3) {
    const l = ['#e9dcc0', '#8fb3c4', '#e3b84f'];
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.95;
      m.bo(x, 0, 0, 0.62, 0.24, 0.55, '#7a5434');
      m.bo(x, 0.24, 0, 0.52, 0.32, 0.46, l[i % 3]);
      m.bo(x, 0.56, 0, 0.52, 0.28, 0.46, clair(l[i % 3], 0.92));
      m.bo(x, 0.84, 0, 0.6, 0.07, 0.54, '#8d918f');
      m.bo(x, 0.27, 0.24, 0.26, 0.04, 0.02, '#2f2a26');
    }
    m.so(0, 0, 0, n * 0.95 - 0.3, 0.9, 0.55);
  },
  compost(m) {
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) m.bo(s * 0.6, 0.04 + k * 0.22, 0, 0.05, 0.16, 1.1, '#8a6a48');
    for (let k = 0; k < 4; k++) m.bo(0, 0.04 + k * 0.22, -0.55, 1.2, 0.16, 0.05, '#7f6040');
    for (let k = 0; k < 2; k++) m.bo(0, 0.04 + k * 0.22, 0.55, 1.2, 0.16, 0.05, '#7f6040');
    m.bl(0, 0.35, -0.05, 0.62, TERRE, 0.72, 9);
    for (const [x, z] of [
      [0.2, 0.2],
      [-0.25, 0.05]
    ])
      m.bl(x, 0.72, z, 0.12, '#7a9a44', 0.5, 6);
    m.so(0, 0, 0, 1.25, 0.82, 1.15);
  },
  brouette(m) {
    m.bo(0, 0.42, 0, 0.62, 0.06, 0.8, '#4f7a5c');
    for (const s of [-1, 1]) {
      m.bo(s * 0.33, 0.45, 0, 0.04, 0.28, 0.86, '#4f7a5c', s * -0.25);
      m.bo(s * 0.27, 0.42, 0.75, 0.05, 0.05, 1, '#8a6240', 0, -0.12);
      m.bo(s * 0.27, 0, 0.35, 0.05, 0.44, 0.05, FER);
    }
    m.bo(0, 0.46, -0.42, 0.62, 0.3, 0.04, '#446b50', 0, 0.35);
    m.rond(0, 0.2, -0.62, 0.2, 0.09, '#2b2b2b', 0, 12);
    m.bl(0, 0.55, 0, 0.3, TERRE, 0.6, 7);
    m.so(0, 0, 0, 0.7, 0.72, 1.2);
  },
  // balançoire : un portique et deux sièges
  balancoire(m) {
    const c = '#a4553d';
    for (const s of [-1, 1]) for (const t of [-1, 1]) m.bo(s * 1.45, 0, t * 0.42, 0.09, 2.35, 0.09, c, 0, -t * 0.34);
    m.rond(0, 2.24, 0, 0.055, 3.1, c, 0, 8);
    for (const [x, a] of [
      [-0.65, 0.12],
      [0.65, -0.05]
    ]) {
      for (const s of [-1, 1]) m.bo(x + s * 0.2, 0.52, a * 0.85, 0.02, 1.74, 0.02, '#d8cba8', 0, -a);
      m.bo(x, 0.5, a * 1.75, 0.5, 0.05, 0.22, '#8a6240');
    }
    for (const s of [-1, 1]) m.so(s * 1.45, 0, 0, 0.14, 2.2, 0.7);
  },
  // préau adossé (dos en z = 0) : trois poteaux, un appentis, un banc
  preau(m, l = 5.4, d = 2.6) {
    const b = '#7a5434';
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * (l / 2 - 0.15);
      m.bo(x, 0, d - 0.12, 0.15, 2.35, 0.15, b);
      m.bo(x, 0, 0.1, 0.15, 2.85, 0.15, b);
      m.bo(x, 2.5, d / 2, 0.12, 0.16, d + 0.2, b, 0, 0.19);
      m.so(x, 0, d - 0.12, 0.15, 2.35, 0.15);
    }
    for (let k = 0; k < 4; k++) m.bo(0, 2.9 - k * 0.13 - 0.06, 0.32 + k * 0.7, l + 0.5, 0.07, 0.78, k % 2 ? '#c05a3c' : '#b5523a', 0, 0.19);
    for (let i = 0; i < 9; i++) m.bo(-l / 2 + ((i + 0.5) * l) / 9, 0, 0.04, l / 9 - 0.03, 2.75, 0.06, i % 2 ? '#9a7348' : '#8f6a42');
    m.bo(0, 0.42, 0.42, l - 1, 0.07, 0.36, BOISC);
    for (const s of [-1, 0, 1]) m.bo(s * (l / 2 - 0.8), 0, 0.42, 0.08, 0.42, 0.3, b);
    m.so(0, 0, 0.05, l, 2.7, 0.1);
    m.so(0, 0, 0.42, l - 1, 0.49, 0.36);
    m.so(0, 2.5, d / 2, l + 0.4, 0.3, d);
  },
  epouvantail(m) {
    m.bo(0, 0, 0, 0.07, 1.75, 0.07, '#7a5434');
    m.bo(0, 1.3, 0, 1.35, 0.06, 0.06, '#7a5434');
    m.bo(0, 0.85, 0, 0.42, 0.55, 0.22, '#5b7fa6');
    for (const s of [-1, 1]) m.bo(s * 0.4, 1.22, 0, 0.44, 0.17, 0.17, '#5b7fa6');
    for (const s of [-1, 1]) m.bo(s * 0.68, 1.24, 0, 0.12, 0.12, 0.12, '#e0b84f');
    m.bl(0, 1.58, 0, 0.17, '#e3c98a', 1.05, 8);
    m.cy(0, 1.68, 0, 0.32, 0.03, '#a5824f', 0.32, 10);
    m.cy(0, 1.7, 0, 0.18, 0.2, '#a5824f', 0.12, 9);
  },
  arrosoir(m) {
    m.cy(0, 0, 0, 0.13, 0.28, '#8d9a97', 0.12, 9);
    m.bo(0.22, 0.14, 0, 0.28, 0.035, 0.035, '#8d9a97', 0.6);
    m.bo(-0.02, 0.36, 0, 0.26, 0.03, 0.03, '#7d8a87');
    m.bo(-0.15, 0.2, 0, 0.03, 0.19, 0.03, '#7d8a87');
  },
  // allée de dalles, le long de z, sur l mètres
  dalles(m, l = 4) {
    const n = Math.round(l / 0.62);
    for (let i = 0; i < n; i++) {
      const a = hz(m.b.x + m.o.u + i, m.b.z + m.o.v, 4) - 0.5;
      m.bo(
        a * 0.2,
        -0.05,
        -l / 2 + ((i + 0.5) * l) / n,
        0.62 + a * 0.16,
        0.05,
        0.48,
        ['#c9bd9f', '#bdb196', '#d2c7ab'][i % 3],
        0,
        0,
        a * 0.5
      );
    }
  },
  marelle(m) {
    for (const [i, [x, z]] of [
      [0, 0],
      [0, 1],
      [-0.5, 2],
      [0.5, 2],
      [0, 3],
      [-0.5, 4],
      [0.5, 4],
      [0, 5]
    ].entries()) {
      const u = x * 0.56,
        v = z * 0.56 - 1.4;
      m.bo(u, -0.05, v, 0.52, 0.03, 0.52, '#e6dcc4');
      m.bo(u, -0.045, v, 0.46, 0.03, 0.46, ['#c9805a', '#8fa6ad', '#d8b45f'][i % 3]);
    }
  },
  abreuvoir(m, l = 2.2) {
    m.bo(0, 0, 0, l, 0.58, 0.72, '#b7ac94');
    m.bo(0, 0.58, 0, l - 0.18, 0.012, 0.54, '#6fa3b3');
    for (const s of [-1, 1]) {
      m.bo(0, 0.52, s * 0.33, l + 0.04, 0.12, 0.09, '#cbbd9d');
      m.bo(s * (l / 2 - 0.03), 0.52, 0, 0.09, 0.12, 0.74, '#cbbd9d');
    }
    m.bo(-l / 2 - 0.12, 0, 0, 0.14, 1.15, 0.14, '#8a6240');
    m.bo(-l / 2 + 0.06, 0.96, 0, 0.32, 0.07, 0.07, FER);
    m.so(0, 0, 0, l, 0.64, 0.74, 'stone');
  },
  // monument de la place : un emmarchement, un socle, une colonne et son coq
  monument(m) {
    const p = '#d2c7ab',
      q = '#c0b496';
    m.bo(0, 0, 0, 3, 0.22, 3, q);
    m.bo(0, 0.22, 0, 2.3, 0.22, 2.3, p);
    m.bo(0, 0.44, 0, 1.25, 0.2, 1.25, q);
    m.bo(0, 0.64, 0, 1, 1.15, 1, p);
    m.bo(0, 1.79, 0, 1.2, 0.14, 1.2, q);
    m.cy(0, 1.93, 0, 0.42, 2.1, p, 0.32, 14);
    m.bo(0, 4.03, 0, 0.82, 0.14, 0.82, q);
    m.cy(0, 1.93, 0, 0.5, 0.14, q, 0.5, 14);
    // une plaque de bronze par face
    for (let k = 0; k < 4; k++) {
      const a = (k * PI) / 2;
      m.bo(sin(a) * 0.51, 0.86, cos(a) * 0.51, k % 2 ? 0.03 : 0.66, 0.62, k % 2 ? 0.66 : 0.03, '#8a6a3a');
      for (let i = 0; i < 4; i++)
        m.bo(sin(a) * 0.53, 0.95 + i * 0.13, cos(a) * 0.53, k % 2 ? 0.02 : 0.46, 0.035, k % 2 ? 0.46 : 0.02, '#d8b45f');
    }
    // le coq
    const o = '#b98a3a';
    m.bl(0, 4.42, 0, 0.24, o, 0.85, 9);
    m.bo(0, 4.17, 0, 0.06, 0.16, 0.06, o);
    m.bl(0, 4.66, 0.2, 0.12, o, 1.25, 8);
    m.bo(0, 4.74, 0.22, 0.03, 0.15, 0.17, '#a4382c');
    for (const t of [-0.35, 0, 0.35]) m.bo(0, 4.44, -0.27, 0.05, 0.42, 0.11, o, 0, -0.5 + t);
    // quatre bornes et leurs chaînes
    for (const [x, z] of [
      [-1.75, -1.75],
      [1.75, -1.75],
      [1.75, 1.75],
      [-1.75, 1.75]
    ]) {
      m.cy(x, 0, z, 0.13, 0.62, '#4a4e4c', 0.1, 8);
      m.bl(x, 0.68, z, 0.11, '#4a4e4c', 1, 7);
    }
    for (const s of [-1, 1])
      for (const t of [-1, 0, 1]) {
        m.bo(s * 1.75, t ? 0.42 : 0.36, t * 1.1, 0.035, 0.035, 1.15, '#4a4e4c', 0, t * 0.1);
        m.bo(t * 1.1, t ? 0.42 : 0.36, -1.75, 1.15, 0.035, 0.035, '#4a4e4c', t * -0.1);
      }
    m.so(0, 0, 0, 3, 0.22, 3, 'stone', 1);
    m.so(0, 0.22, 0, 2.3, 0.22, 2.3, 'stone', 1);
    m.so(0, 0.44, 0, 1.2, 1.5, 1.2, 'stone', 1);
    m.so(0, 1.93, 0, 0.8, 2.3, 0.8, 'stone', 1);
  },
  /* dans les champs et au bord des routes : de quoi s'abriter loin des maisons */
  // charrette dételée, brancards au sol ; foin : chargée ou vide
  charrette(m, foin = 1) {
    const b = '#8a6240',
      f = '#6b4527';
    m.bo(0, 0.8, 0, 3.6, 0.1, 1.76, b);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) m.bo(0, 0.92 + k * 0.19, s * 0.86, 3.6, 0.16, 0.05, k % 2 ? '#94693f' : b);
      for (const x of [-1.7, -0.6, 0.6, 1.7]) m.bo(x, 0.74, s * 0.91, 0.08, 0.8, 0.06, f);
      m.rond(-0.35, 0.62, s * 1.04, 0.62, 0.09, f, 1, 16);
      m.rond(-0.35, 0.62, s * 1.042, 0.5, 0.11, '#a37a4c', 1, 16);
      for (let k = 0; k < 4; k++) m.bo(-0.35, 0.12, s * 1.06, 0.07, 1, 0.1, f, (k * PI) / 4);
      m.rond(-0.35, 0.62, s * 1.1, 0.13, 0.14, FER, 1, 9);
      m.bo(2.6, 0.42, s * 0.5, 2.1, 0.09, 0.09, f, -0.36);
    }
    for (let k = 0; k < 3; k++) m.bo(-1.8, 0.92 + k * 0.19, 0, 0.05, 0.16, 1.7, k % 2 ? '#94693f' : b);
    m.rond(-0.35, 0.62, 0, 0.06, 2.1, FER, 1, 7);
    m.so(0, 0.2, 0, 3.6, 1.3, 1.8);
    if (!foin) return;
    for (const [x, y, z, r, c] of [
      [-1, 1.2, 0, 0.88, '#d9b04a'],
      [0.35, 1.2, 0.05, 0.92, '#e0bb58'],
      [1.15, 1.12, -0.05, 0.68, '#d3a843'],
      [-0.3, 1.62, 0, 0.72, '#e3c166']
    ])
      m.bl(x, y, z, r, c, 0.66, 9);
    m.so(0, 1.5, 0, 2.7, 0.5, 1.3, 'bag');
  },
  // grumes : six troncs empilés entre quatre pieux
  grumes(m) {
    for (const [z, y] of [
      [-0.6, 0.29],
      [0, 0.29],
      [0.6, 0.29],
      [-0.3, 0.8],
      [0.3, 0.8],
      [0, 1.31]
    ]) {
      const l = 4 + hz(z, y) * 0.5;
      m.rond(0, y, z, 0.29, l, y > 1 ? '#7a5b40' : '#6b4d35', 0, 10);
      for (const s of [-1, 1]) m.rond((s * l) / 2, y, z, 0.24, 0.03, '#d3b184', 0, 10);
    }
    for (const s of [-1, 1]) for (const t of [-1, 1]) m.bo(s * 1.4, 0, t * 0.96, 0.1, 1.15, 0.1, '#8a6240');
    m.so(0, 0, 0, 4.2, 0.62, 1.8, 'wood', 1);
    m.so(0, 0.62, 0, 4.2, 0.9, 1, 'wood', 1);
  },
  // meule de foin à l'ancienne, autour de son mât
  meule(m) {
    m.cy(0, 0, 0, 1.35, 1.25, '#d3a843', 1.55, 14);
    m.cy(0, 1.25, 0, 1.55, 1.5, '#dcb452', 0.22, 14);
    for (let i = 0; i < 9; i++)
      m.bl(cos(i * 0.7) * 1.32, 0.1, sin(i * 0.7) * 1.32, 0.3 + (i % 3) * 0.06, i % 2 ? '#c99c3a' : '#dcb452', 0.45, 6);
    m.bo(0, 2.7, 0, 0.07, 0.55, 0.07, '#7a5434');
    m.so(0, 0, 0, 2.6, 1.7, 2.6, 'bag');
    m.so(0, 1.7, 0, 1.3, 0.8, 1.3, 'bag');
  },
  // calvaire de carrefour
  calvaire(m) {
    const p = '#d2c7ab',
      q = '#c0b496';
    m.bo(0, 0, 0, 2.3, 0.3, 2.3, q);
    m.bo(0, 0.3, 0, 1.6, 0.28, 1.6, p);
    m.bo(0, 0.58, 0, 0.86, 0.95, 0.86, q);
    m.bo(0, 1.53, 0, 1.02, 0.12, 1.02, p);
    m.bo(0, 1.65, 0, 0.3, 2.3, 0.26, p);
    m.bo(0, 3.05, 0, 1.25, 0.28, 0.25, p);
    m.bl(0.55, 0.62, 0.62, 0.17, FEUIL[0], 0.9, 6);
    m.bl(0.6, 0.76, 0.62, 0.08, '#e3b84f', 1, 5);
    m.so(0, 0, 0, 2.3, 0.3, 2.3, 'stone', 1);
    m.so(0, 0.3, 0, 1.6, 0.28, 1.6, 'stone', 1);
    m.so(0, 0.58, 0, 0.95, 1.07, 0.95, 'stone', 1);
    m.so(0, 1.65, 0, 0.3, 2.3, 0.3, 'stone', 1);
  },
  /* ferme et forge */
  // stalle : une cloison basse de planches entre deux poteaux, le long de x depuis le mur (en x = 0)
  stalle(m, l = 2.6, h = 1.3) {
    const c = '#8a6240';
    for (let k = 0; k < 5; k++) m.bo(l / 2, 0.1 + (k * h) / 5, 0, l, h / 5 - 0.03, 0.07, k % 2 ? c : clair(c, 0.92));
    m.bo(l, 0, 0, 0.17, 2.75, 0.17, '#6b4527');
    m.bo(l / 2, h + 0.08, 0, l, 0.09, 0.13, '#6b4527');
    m.so(l / 2, 0, 0, l, h + 0.12, 0.12);
    m.so(l, 0, 0, 0.17, 2.75, 0.17);
  },
  // mangeoire pleine de foin, dos au mur
  mangeoire(m, w = 2.2) {
    m.bo(0, 0.35, 0.3, w, 0.4, 0.55, '#7a5434');
    for (const s of [-1, 1]) m.bo(s * (w / 2 - 0.12), 0, 0.3, 0.1, 0.36, 0.45, '#6b4527');
    m.bl(-w * 0.22, 0.76, 0.3, 0.36, '#d9b04a', 0.45, 7);
    m.bl(w * 0.2, 0.75, 0.32, 0.4, '#e0bb58', 0.42, 7);
    // râtelier au-dessus
    for (let i = 0; i < 9; i++) m.bo(-w / 2 + 0.12 + (i * (w - 0.24)) / 8, 1.15, 0.2, 0.03, 0.62, 0.03, '#9a7348', 0, 0.42);
    m.bo(0, 1.74, 0.32, w, 0.05, 0.05, '#6b4527');
    m.so(0, 0, 0.3, w, 0.78, 0.6);
  },
  // foyer de forge sous sa hotte, dos au mur, avec le soufflet
  foyer(m) {
    const p = '#a08a72';
    m.bo(0, 0, 0.55, 1.7, 0.85, 1.05, p);
    m.bo(0, 0.85, 0.55, 1.8, 0.09, 1.15, '#cbbd9d');
    m.bo(0, 0.93, 0.55, 1, 0.05, 0.62, '#2b2622');
    m.bl(0, 0.93, 0.55, 0.3, '#ff7a2a', 0.45, 7);
    m.feu?.(0, 1.15, 0.9, 'forge');
    for (const [x, z] of [
      [-0.22, 0.42],
      [0.2, 0.68],
      [0.12, 0.38]
    ])
      m.bl(x, 0.96, z, 0.11, '#ffc04a', 0.7, 6);
    for (const s of [-1, 1]) m.bo(s * 0.78, 0.94, 0.18, 0.14, 0.95, 0.3, p);
    for (let k = 0; k < 5; k++)
      m.bo(0, 1.85 + k * 0.26, 0.5 - k * 0.05, 1.8 - k * 0.24, 0.28, 1.1 - k * 0.13, k % 2 ? '#94806a' : '#9c876f');
    m.bo(0, 3.1, 0.3, 0.62, 1.4, 0.55, '#94806a');
    // soufflet
    m.bo(1.45, 0.78, 0.5, 0.95, 0.06, 0.52, '#7a5434', -0.12);
    m.bo(1.45, 0.92, 0.5, 0.8, 0.22, 0.44, '#5a3a2a', -0.05);
    m.bo(1.45, 1.13, 0.5, 0.95, 0.06, 0.52, '#7a5434', 0.05);
    m.bo(1.75, 0, 0.5, 0.1, 0.78, 0.3, '#6b4527');
    m.so(0, 0, 0.55, 1.8, 0.95, 1.15, 'stone', 1);
    m.so(0, 1.85, 0.5, 1.7, 1.2, 1, 'stone', 1);
    m.so(1.45, 0, 0.5, 0.9, 1.2, 0.5);
  },
  enclume(m) {
    m.cy(0, 0, 0, 0.3, 0.52, '#7a5434', 0.28, 10);
    m.bo(0, 0.52, 0, 0.3, 0.12, 0.24, FER);
    m.bo(0, 0.64, 0, 0.18, 0.12, 0.15, FER);
    m.bo(0.02, 0.76, 0, 0.62, 0.13, 0.2, '#565c5e');
    m.cy(0.36, 0.78, 0, 0.09, 0.1, '#565c5e', 0.03, 7);
    m.bo(-0.1, 0.9, 0.02, 0.04, 0.03, 0.42, '#a5824f');
    m.bo(-0.1, 0.89, 0.22, 0.16, 0.08, 0.08, FER);
    m.so(0, 0, 0, 0.6, 0.9, 0.6, 'steel');
  }
});
