/* ---------- les couteaux : tout le monde en a un, et chaque skin change sa forme autant que ses couleurs ---------- */
// Une fiche par couteau : id, trois lettres à ne jamais changer, et différentes de celles des motifs (446) ; n : nom ; r : rareté, 0 à 3 ;
// c : deux couleurs, pour sa carte ; l : longueur de la lame ; f : sa fabrication, à l'atelier des armes (435-pieces.js). En millimètres :
// le manche est centré sur l'origine, la lame commence à z = -46 et part vers les z négatifs, le fil en bas.
// inv : tenu lame en bas, comme une griffe ; tour : il tourne sur son doigt quand on le sort ou qu'on le regarde
const GARDE = -46;
// une courbe qui passe par des points [distance depuis la garde, hauteur, 1 si l'angle est vif], en n morceaux de même longueur
function galbe(l, n) {
  const P = [];
  let a = 0;
  for (let i = 1; i < l.length; i++) {
    if (!l[i][2] && i < l.length - 1) continue;
    const s = l.slice(a, i + 1).map(([d, y]) => V(d, y, 0));
    if (s.length === 2) for (let k = 0; k < 24; k++) P.push(s[0].clone().lerp(s[1], k / 24));
    else P.push(...new T.CatmullRomCurve3(s, false, 'centripetal').getPoints(24 * (s.length - 1)).slice(0, -1));
    a = i;
  }
  const f = l[l.length - 1];
  P.push(V(f[0], f[1], 0));
  const L = [0];
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
  const r = [];
  let j = 1;
  for (let i = 0; i <= n; i++) {
    const d = (L[L.length - 1] * i) / n;
    while (j < L.length - 1 && L[j] < d) j++;
    const q = P[j - 1].clone().lerp(P[j], clamp((d - L[j - 1]) / (L[j] - L[j - 1] || 1), 0, 1));
    r.push([q.x, q.y]);
  }
  return r;
}
// une lame : le dos, le fil, et entre les deux un plat puis un émoulu qui descend jusqu'à rien.
// w : épaisseur au dos ; g : part de l'émoulu dans la hauteur, 1 pour une lame sans plat ; z : où elle commence ; n : finesse
function lame(f, plat, fil, dos, bas, {w = 4.2, g = 0.5, z = GARDE, n = 30, x = 0} = {}) {
  const H = galbe(dos, n),
    B = galbe(bas, n),
    pl = {P: [], N: [], U: []},
    fi = {P: [], N: [], U: []},
    ab = V(),
    ac = V(),
    face = (t, A, D, E, F, o, u) => {
      for (const [p, q, r] of [
        [A, D, E],
        [A, E, F]
      ]) {
        ab.subVectors(q, p);
        ac.subVectors(r, p).cross(ab).negate();
        if (ac.lengthSq() < 1e-8) continue;
        const s = ac.dot(o) < 0 ? [p, r, q] : [p, q, r];
        if (ac.dot(o) < 0) ac.negate();
        ac.normalize();
        for (const k of s) {
          t.P.push((k.x + x) / 1e3, k.y / 1e3, k.z / 1e3);
          t.N.push(ac.x, ac.y, ac.z);
          t.U.push(u);
        }
      }
    },
    ep = i => (w / 2) * lerp(1, 0.3, smooth(0.62, 1, i / n)),
    pt = (x, [d, y]) => V(x, y, z - d);
  for (let i = 0; i < n; i++) {
    const [a, b] = [ep(i), ep(i + 1)],
      G0 = [lerp(B[i][0], H[i][0], g), lerp(B[i][1], H[i][1], g)],
      G1 = [lerp(B[i + 1][0], H[i + 1][0], g), lerp(B[i + 1][1], H[i + 1][1], g)];
    // un poignard n'a pas de dos : ses deux moitiés se rejoignent là
    if (g < 1)
      face(pl, pt(-a, H[i]), pt(a, H[i]), pt(b, H[i + 1]), pt(-b, H[i + 1]), V(0, H[i][1] - B[i][1], B[i][0] - H[i][0] || 0.01), 0.5);
    for (const s of [-1, 1]) {
      if (g < 1) face(pl, pt(s * a, H[i]), pt(s * a, G0), pt(s * b, G1), pt(s * b, H[i + 1]), V(s, 0, 0), 0);
      face(fi, pt(s * a, G0), pt(0, B[i]), pt(0, B[i + 1]), pt(s * b, G1), V(s, 0, 0), 0);
    }
  }
  for (const [t, m] of [
    [pl, plat],
    [fi, fil]
  ]) {
    if (!t.P.length) continue;
    const q = new T.BufferGeometry();
    q.setAttribute('position', new T.Float32BufferAttribute(t.P, 3));
    q.setAttribute('normal', new T.Float32BufferAttribute(t.N, 3));
    q.setAttribute('us', new T.Float32BufferAttribute(t.U, 1));
    f.k.add(q, m);
  }
  return f;
}
// les matières d'un couteau. L'acier d'une lame garde ses facettes et brille ; e : sa lueur, pour les plus rares
const coutM = {};
function acier(c, r = 0.34, m = 0.85, e = 0) {
  return (coutM['a' + c + r + m + e] ||= (() => {
    const q = S(c, r, m, 'lame');
    q.userData.net = 1;
    if (e) {
      q.emissive = C(c);
      q.emissiveIntensity = e;
    }
    return q;
  })());
}
const etui = (c, r = 0.6, m = 0.03, genre) => (coutM['e' + c + r + m + genre] ||= S(c, r, m, genre));
// un manche plein, un peu ventru ; b : bombé du ventre
const mancheDe = (f, m, {z0 = 56, z1 = -44, h = 25, w = 19, b = 3, y = 0, c = 5} = {}) =>
  f.p(
    m,
    [
      [z0, y + h * 0.42],
      [z0 - 6, y + h / 2],
      [lerp(z0, z1, 0.5), y + h / 2 + b * 0.3],
      [z1, y + h / 2 - 1],
      [z1, y - h / 2 + 1],
      [lerp(z0, z1, 0.72), y - h / 2 + 1.5],
      [lerp(z0, z1, 0.45), y - h / 2 - b],
      [lerp(z0, z1, 0.16), y - h / 2],
      [z0 - 4, y - h / 2 - 3],
      [z0, y - h / 2 + 2]
    ],
    w,
    c
  );
const rivets = (f, m, l, w, r = 3.1, y = 0) => {
  for (const z of l) f.a(m, r, w, y, z, 0, 12);
  return f;
};
const ORIGINE = {
  // le couteau de tout le monde : lame noircie, manche de caoutchouc
  l: 148,
  f(f) {
    const n = etui('#3c423b', 0.8),
      d = etui('#2a2d31', 0.6, 0.3, 'metal');
    lame(
      f,
      acier('#4a5057', 0.5, 0.6),
      acier('#b4bac0'),
      [
        [0, 14],
        [70, 15.5],
        [112, 10.5],
        [148, -4]
      ],
      [
        [0, -14],
        [62, -15],
        [112, -14],
        [148, -4]
      ],
      {g: 0.44}
    );
    mancheDe(f, n);
    for (let i = 0; i < 5; i++) f.b(n, 21, 20, 5, 0, -1, 30 - i * 13);
    f.p(
      d,
      [
        [-41, 17],
        [-49, 17],
        [-49, -19],
        [-45, -24],
        [-41, -19]
      ],
      23,
      2
    ).b(d, 17, 21, 9, 0, 0, 59);
  }
};
const LAMES = [
  {
    // petit couteau pliant des champs : hêtre clair, virole d'acier
    id: 'can',
    n: 'Canif',
    r: 0,
    c: ['#c39a63', '#aeb4ba'],
    l: 104,
    f(f) {
      const b = etui('#bb8f57', 0.6, 0.02, 'bois'),
        a = etui('#8f969d', 0.45, 0.7, 'metal');
      lame(
        f,
        acier('#a6adb4'),
        acier('#dfe3e6'),
        [
          [-4, 9.5],
          [48, 9],
          [82, 11],
          [104, 15]
        ],
        [
          [-4, -10],
          [40, -11],
          [78, -6],
          [104, 15]
        ],
        {w: 3, g: 0.6}
      );
      // le manche s'évase vers l'arrière et finit en bec
      f.p(
        b,
        [
          [64, 2],
          [60, 11],
          [40, 13],
          [-10, 11.5],
          [-45, 10.5],
          [-45, -11.5],
          [-16, -12.5],
          [20, -14],
          [50, -16],
          [68, -13]
        ],
        20,
        6
      );
      f.t(a, 13.2, -34, -47, 0, 12.6, 0, 20).t(etui('#6d747b', 0.5, 0.7, 'metal'), 13.6, -39, -42, 0, 13.6, 0, 20);
    }
  },
  {
    id: 'cui',
    n: 'Couteau de cuisine',
    r: 0,
    c: ['#c9ced2', '#26282c'],
    l: 196,
    f(f) {
      const n = etui('#26282c', 0.55),
        a = acier('#aab1b8');
      lame(
        f,
        a,
        acier('#e6eaec'),
        [
          [0, 13],
          [90, 12.5],
          [160, 3],
          [196, -20]
        ],
        [
          [2, -38],
          [70, -38.5],
          [140, -33],
          [196, -20]
        ],
        {w: 3, g: 0.34}
      );
      // la mitre, et la soie prise entre les deux plaquettes
      f.p(
        etui('#9aa1a8', 0.42, 0.75, 'metal'),
        [
          [-30, 12],
          [-47, 13.5],
          [-49, -38],
          [-45, -37],
          [-41, -18],
          [-30, -12]
        ],
        12,
        2
      );
      mancheDe(f, n, {z0: 64, z1: -36, h: 25, w: 20, b: 4});
      f.b(etui('#9aa1a8', 0.42, 0.75, 'metal'), 4, 27.5, 92, 0, 0, 14);
      rivets(f, etui('#b9bfc5', 0.35, 0.75, 'metal'), [44, 14, -18], 21.5);
    }
  },
  {
    // la serpette des vignes : un bec, un manche rouge usé
    id: 'srp',
    n: 'Serpette',
    r: 0,
    c: ['#8d3527', '#8b9197'],
    l: 118,
    f(f) {
      const b = etui('#8a3628', 0.62, 0.02, 'bois'),
        l = etui('#b08a45', 0.45, 0.75, 'metal');
      lame(
        f,
        acier('#7c838a', 0.45, 0.75),
        acier('#ccd1d5'),
        [
          [0, 13],
          [44, 18],
          [86, 8],
          [112, -20],
          [110, -46]
        ],
        [
          [0, -11],
          [34, -8],
          [66, -11],
          [90, -26],
          [110, -46]
        ],
        {w: 3.6, g: 0.45}
      );
      f.p(
        b,
        [
          [58, 8],
          [50, 14],
          [10, 13],
          [-45, 13],
          [-45, -13],
          [-10, -12],
          [26, -15],
          [48, -21],
          [60, -17],
          [63, -4]
        ],
        20,
        5.5
      );
      f.b(l, 22, 28, 8, 0, 0, -41);
      rivets(f, l, [30, -8], 21.5, 2.8);
    }
  },
  {
    // longue et étroite, avec l'anneau qui la tenait au canon
    id: 'bai',
    n: 'Baïonnette',
    r: 1,
    c: ['#5d6b74', '#4b3a2b'],
    l: 226,
    f(f) {
      const b = etui('#4c3a2a', 0.6, 0.02, 'bois'),
        a = etui('#59636b', 0.5, 0.65, 'metal'),
        pl = acier('#6c7a84', 0.42, 0.75);
      lame(
        f,
        pl,
        acier('#cbd3d8'),
        [
          [0, 10.5],
          [150, 10.5],
          [196, 8],
          [226, -1]
        ],
        [
          [0, -11],
          [120, -11.5],
          [190, -10.5],
          [226, -1]
        ],
        {w: 5, g: 0.42}
      );
      // la gouttière
      f.b(etui('#3d474f', 0.6, 0.5, 'metal'), 5, 3.4, 128, 0, 4, -124);
      f.p(
        a,
        [
          [-40, 30],
          [-50, 30],
          [-50, -20],
          [-46, -25],
          [-40, -22]
        ],
        15,
        2
      );
      f.k.add(new T.TorusGeometry(0.0118, 0.0032, 8, 20), a, 0, 0.0395, -0.045);
      mancheDe(f, b, {z0: 46, z1: -38, h: 25, w: 20, b: 2, c: 4});
      for (let i = 0; i < 6; i++) f.b(etui('#3a2b1f', 0.7), 21.4, 17, 2.4, 0, 0, 34 - i * 12);
      f.b(a, 19, 28, 16, 0, 0, 54);
      rivets(f, a, [40, -32], 22, 2.6);
    }
  },
  {
    // poignard à deux tranchants et garde à quatre anneaux de laiton
    id: 'tra',
    n: 'Couteau de tranchée',
    r: 1,
    c: ['#b18a43', '#8d949b'],
    l: 172,
    f(f) {
      const l = etui('#a9823c', 0.42, 0.8, 'metal'),
        pl = acier('#a9b0b7');
      for (const s of [-1, 1])
        lame(
          f,
          pl,
          pl,
          [
            [0, 0],
            [172, 0]
          ],
          [
            [0, s * 12.5],
            [44, s * 11],
            [110, s * 11.5],
            [150, s * 7],
            [172, 0]
          ],
          {w: 6, g: 1}
        );
      mancheDe(f, l, {z0: 52, z1: -42, h: 23, w: 17, b: 1, c: 4});
      // les anneaux, devant les doigts, et le casse-noix du pommeau
      const t = z => [
        [z + 9, -18],
        [z + 9, -32],
        [z + 4, -37],
        [z - 4, -37],
        [z - 9, -32],
        [z - 9, -18],
        [z - 4, -14],
        [z + 4, -14]
      ];
      f.p(
        l,
        [
          [52, -9],
          [54, -32],
          [46, -43],
          [34, -40],
          [23, -44],
          [11, -40.5],
          [0, -44],
          [-12, -40.5],
          [-23, -44],
          [-36, -41],
          [-48, -33],
          [-50, 17],
          [-41, 17],
          [-41, -9]
        ],
        9,
        1.8,
        [t(39), t(16), t(-7), t(-30)]
      );
      for (const z of [36, 12, -12]) f.b(etui('#7c5e2a', 0.5, 0.7, 'metal'), 17.6, 14, 2.6, 0, 2, z);
      f.t(l, 11, 52, 62, 1, 6, 0, 8);
    }
  },
  {
    // grande lame à contre-pointe, manche en rondelles de cuir
    id: 'bow',
    n: 'Grand bowie',
    r: 1,
    c: ['#b57a45', '#dfe3e6'],
    l: 212,
    f(f) {
      const l = etui('#b38c46', 0.4, 0.8, 'metal');
      lame(
        f,
        acier('#b9c0c6', 0.26, 0.9),
        acier('#eceff0', 0.24, 0.9),
        [
          [0, 19],
          [136, 19, 1],
          [160, 9],
          [186, 4],
          [212, 4]
        ],
        [
          [0, -18],
          [90, -20],
          [160, -18],
          [196, -6],
          [212, 4]
        ],
        {w: 5, g: 0.4, n: 36}
      );
      // la garde en S
      f.p(
        l,
        [
          [-40, 24],
          [-46, 32],
          [-53, 33],
          [-50, 20],
          [-50, -20],
          [-46, -33],
          [-39, -34],
          [-42, -22]
        ],
        14,
        2.4
      );
      const t = ['#9c6a3c', '#3c2a1e', '#b98752', '#5d3d28'];
      for (let i = 0; i < 11; i++) {
        const z = 42 - i * 7.6,
          h = 24 + 3 * sin((i / 10) * PI);
        f.p(
          etui(t[i % 4], 0.7, 0.02, 'cuir'),
          [
            [z, h / 2],
            [z - 7.6, h / 2],
            [z - 7.6, -h / 2 - 1],
            [z, -h / 2 - 1]
          ],
          20,
          3.2
        );
      }
      f.p(
        l,
        [
          [58, 8],
          [54, 15],
          [42, 13.5],
          [42, -14.5],
          [52, -18],
          [60, -10]
        ],
        21,
        4
      );
    }
  },
  {
    // lame coudée, lourde du bout, acier bruni et manche vert
    id: 'kuk',
    n: 'Kukri',
    r: 2,
    c: ['#2f6b58', '#c98a4e'],
    l: 226,
    f(f) {
      const v = etui('#2b5f4e', 0.5),
        o = etui('#b9783f', 0.38, 0.8, 'metal');
      lame(
        f,
        acier('#4d4a4c', 0.36, 0.8),
        acier('#dcb083', 0.28, 0.85),
        [
          [0, 15],
          [56, 19],
          [104, 8],
          [164, -20],
          [208, -48],
          [222, -70]
        ],
        [
          [0, -9],
          [42, -7],
          [84, -24],
          [138, -62],
          [186, -78],
          [222, -70]
        ],
        {w: 5.4, g: 0.34, n: 36}
      );
      mancheDe(f, v, {z0: 48, z1: -40, h: 24, w: 20, b: 3});
      for (const z of [22, 2, -18]) f.b(o, 21, 25.5, 2.2, 0, 0, z);
      f.p(
        o,
        [
          [-34, 15],
          [-48, 16],
          [-49, -11],
          [-42, -16],
          [-34, -14]
        ],
        22,
        3
      ).p(
        o,
        [
          [62, 12],
          [56, 20],
          [44, 15],
          [44, -15],
          [56, -24],
          [64, -14]
        ],
        22,
        4
      );
    }
  },
  {
    // le manche est en deux moitiés qui s'ouvrent
    id: 'pap',
    n: 'Papillon',
    r: 2,
    c: ['#4f9ec4', '#7a5fb0'],
    l: 112,
    tour: 1,
    f(f, g) {
      const a = acier('#aeb6be', 0.28, 0.9);
      lame(
        f,
        a,
        acier('#eef1f3', 0.25, 0.9),
        [
          [-6, 8],
          [70, 8.5, 1],
          [92, 1],
          [112, -3]
        ],
        [
          [-6, -8],
          [60, -9],
          [94, -8],
          [112, -3]
        ],
        {w: 3.4, g: 0.55}
      );
      // deux trous dans la lame : un clin d'œil aux anciennes
      rivets(f, etui('#22252a', 0.6, 0.4, 'metal'), [-64, -76], 3.9, 2.6, 2);
      const moitie = (s, c, c2) => {
        const q = new Forge(),
          m = etui(c, 0.34, 0.7, 'metal'),
          y0 = s > 0 ? 0.6 : -13.4,
          t = z => {
            const l = [];
            for (let i = 0; i < 10; i++) l.push([z + 4.1 * cos((i / 10) * 2 * PI), y0 + 6.4 + 4.1 * sin((i / 10) * 2 * PI)]);
            return l;
          };
        q.p(
          m,
          [
            [60, y0 + 3],
            [56, y0 + 12.8],
            [-42, y0 + 12.8],
            [-48, y0 + 9],
            [-48, y0 + 3],
            [-42, y0],
            [56, y0]
          ],
          13,
          1.6,
          [44, 25, 6, -13].map(t)
        );
        q.b(etui('#2b2e36', 0.6, 0.3, 'metal'), 5, 9, 88, 0, y0 + 6.4, 8);
        q.a(etui(c2, 0.34, 0.75, 'metal'), 3.3, 15, y0 + 6.4, -41, 0, 12);
        const o = q.fini(),
          p = new T.Group();
        // elle tourne autour de son axe, près de la lame
        o.position.set(0, -(y0 + 6.4) / 1e3, 0.041);
        p.position.set(0, (y0 + 6.4) / 1e3, -0.041);
        p.add(o);
        p.userData.aile = s;
        return p;
      };
      g.add(moitie(1, '#4793ba', '#d9c48a'), moitie(-1, '#6f59a6', '#d9c48a'));
    }
  },
  {
    // la griffe se tient lame en bas, l'index dans l'anneau
    id: 'kar',
    n: 'Griffe',
    r: 2,
    c: ['#b4452f', '#2b2d33'],
    l: 112,
    inv: 1,
    tour: 1,
    f(f) {
      const n = etui('#2a2c32', 0.66),
        o = etui('#a83f2b', 0.5);
      lame(
        f,
        acier('#b04a33', 0.36, 0.7),
        acier('#e9d6c4', 0.26, 0.88),
        [
          [-4, 14],
          [34, 17],
          [72, 6],
          [100, -18],
          [112, -52]
        ],
        [
          [-4, -12],
          [28, -9],
          [56, -14],
          [84, -30],
          [112, -52]
        ],
        {w: 4.4, g: 0.52}
      );
      // creux des doigts
      f.p(
        n,
        [
          [42, 10],
          [20, 14],
          [-20, 15],
          [-50, 14],
          [-52, -12],
          [-44, -16],
          [-34, -11],
          [-22, -15],
          [-10, -11],
          [4, -15],
          [16, -11],
          [30, -14],
          [42, -10]
        ],
        17,
        4
      );
      f.p(
        o,
        [
          [30, 6],
          [-34, 8],
          [-40, 1],
          [-34, -5],
          [26, -5]
        ],
        18.4,
        2
      );
      rivets(f, etui('#8d949b', 0.4, 0.75, 'metal'), [14, -24], 19.8, 2.8, 1);
      f.k.add(new T.TorusGeometry(0.0145, 0.0042, 9, 24), n, 0, 0.001, 0.056, 0, PI / 2);
    }
  },
  {
    // la faucille des moissons, dorée, un épi au pommeau
    id: 'moi',
    n: 'Moisson',
    r: 3,
    c: ['#d9a441', '#5b3b24'],
    l: 176,
    f(f) {
      const or = etui('#c9973c', 0.34, 0.85, 'metal'),
        b = etui('#553620', 0.55, 0.02, 'bois'),
        arc_ = (R, a0, a1, cx, cy) => {
          const l = [];
          for (let i = 0; i <= 12; i++) {
            const a = lerp(a0, a1, i / 12) * deg;
            l.push([cx + R * cos(a), cy + R * sin(a)]);
          }
          return l;
        };
      const dos = [[0, 10], [14, 22], ...arc_(83, 138, -52, 84, -32).slice(1)],
        bas = [[0, -6], [18, 2], ...arc_(66, 142, -40, 82, -42).slice(1, -1), dos[dos.length - 1]];
      lame(f, acier('#d2a045', 0.3, 0.88, 0.1), acier('#fbe7b0', 0.24, 0.9, 0.16), dos, bas, {w: 4.4, g: 0.5, n: 48});
      mancheDe(f, b, {z0: 52, z1: -36, h: 24, w: 20, b: 3});
      f.t(or, 13.4, -30, -50, 0, 9.5, 0, 18).t(or, 14, -34, -37, 0, 14, 0, 18).t(or, 12.5, 50, 58, 0, 9, 0, 16);
      for (const z of [26, 8, -10]) f.b(or, 20.6, 1.8, 11, 0, 4, z).b(or, 20.6, 1.8, 11, 0, -3, z - 5);
      // l'épi pend au pommeau
      const g = etui('#e3b754', 0.6, 0.1);
      f.t(etui('#a8803a', 0.7), 1.1, 58, 76, -4, 1.1, 0, 6);
      const grain = (x, y, z, a) => {
        const q = new T.SphereGeometry(0.0034, 7, 5);
        q.scale(0.8, 0.9, 1.9);
        f.k.add(q, g, x / 1e3, y / 1e3, z / 1e3, 0.25, a);
      };
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) grain(s * 2.9, -5 - i * 0.4, 72 + i * 5.6, s * 0.5);
      grain(0, -7.5, 108, 0);
    }
  },
  {
    // un croissant de lune, acier pâle et nuit bleue
    id: 'cro',
    n: 'Croissant de lune',
    r: 3,
    c: ['#27325f', '#cfdcf5'],
    l: 138,
    f(f) {
      const n = etui('#232c55', 0.5),
        o = etui('#c8a85c', 0.36, 0.85, 'metal'),
        arc_ = (R, a0, a1, cx, cy, k = 12) => {
          const l = [];
          for (let i = 0; i <= k; i++) {
            const a = lerp(a0, a1, i / k) * deg;
            l.push([cx + R * cos(a), cy + R * sin(a)]);
          }
          return l;
        };
      // deux cornes : la lune tourne le dos à la main
      for (const s of [1, -1])
        lame(
          f,
          acier('#b9c8ea', 0.28, 0.85, 0.16),
          acier('#eef4ff', 0.24, 0.85, 0.32),
          arc_(63.7, 180, 180 - s * 113.7, 112, 0),
          arc_(74, 180, 180 - s * 128, 92, 0),
          {w: 4.6, g: 0.55, n: 40}
        );
      f.b(etui('#aebbdc', 0.34, 0.8, 'metal'), 5, 20, 26, 0, 0, -56);
      // le manche semé d'étoiles
      mancheDe(f, n, {z0: 52, z1: -40, h: 24, w: 19, b: 2});
      for (const [z, y, r] of [
        [38, 4, 1.9],
        [24, -4, 1.4],
        [12, 5, 1.2],
        [0, -2, 2.1],
        [-14, 5, 1.5],
        [-24, -5, 1.3]
      ])
        f.a(acier('#f3ecd0', 0.4, 0.4, 0.5), r, 20.4, y, z, 0, 5);
      f.t(o, 13, -36, -46, 0, 10, 0, 16).t(o, 12.5, 50, 57, 0, 12.5, 0, 16);
      f.a(acier('#dfe8fb', 0.3, 0.6, 0.35), 7, 9, 0, 64, 0, 16);
    }
  },
  {
    // une stalactite tombée du toit de la station, le manche dans la laine
    id: 'gla',
    n: 'Stalactite',
    r: 3,
    c: ['#a9dcea', '#b7433a'],
    l: 200,
    f(f) {
      const g = acier('#8fd0e4', 0.2, 0.3, 0.3),
        g2 = acier('#dff4fa', 0.16, 0.3, 0.42),
        l1 = etui('#a63d33', 0.9, 0, 'cuir'),
        l2 = etui('#e7e0cf', 0.9, 0, 'cuir');
      // un cristal : six pans, aplati ; z0 : sa base, puis ses rayons et où ils sont ; penché de (a, b)
      const cristal = (m, l, x, y, z, a = 0, b = 0) => {
        const q = tourne(
          l.map(([r, d]) => [r, -d]),
          6
        );
        q.scale(0.62, 1, 1);
        // des facettes franches
        const t = q.toNonIndexed();
        t.computeVertexNormals();
        f.k.add(t, m, x / 1e3, y / 1e3, z / 1e3, a, b);
      };
      cristal(
        g,
        [
          [9, 0],
          [17, 26],
          [13, 92],
          [9, 140],
          [0, 204]
        ],
        0,
        0,
        -40
      );
      // des éclats soudés à la grande lame, et d'autres autour de la garde
      for (const [m, r, h, y, z, a] of [
        [g2, 7, 96, 9, -66, 0.1],
        [g2, 6, 74, -10, -84, -0.09],
        [g2, 7, 52, 12, -40, 0.6],
        [g, 6, 38, 13, -36, 1.05],
        [g2, 7, 46, -12, -38, -0.62],
        [g, 5, 30, -12, -34, -1.1]
      ])
        cristal(
          m,
          [
            [r * 0.7, 0],
            [r, h * 0.3],
            [0, h]
          ],
          0,
          y,
          z,
          a
        );
      for (let i = 0; i < 9; i++) {
        const z = 50 - i * 10.4,
          h = 23 + 2.4 * sin((i / 8) * PI);
        f.p(
          i % 4 === 1 ? l2 : l1,
          [
            [z, h / 2],
            [z - 10.4, h / 2],
            [z - 10.4, -h / 2],
            [z, -h / 2]
          ],
          19,
          4
        );
      }
      f.t(g, 12, 50, 62, 0, 5, 0, 6);
    }
  }
];
const LAME = Object.fromEntries(LAMES.map((m, i) => [m.id, Object.assign(m, {num: i + 1})]));
// le modèle d'un couteau, gardé une fois fait ; à cloner avant de s'en servir
const faits_ = {};
function couteau(id) {
  const k = LAME[id] ? id : '';
  if (faits_[k]) return faits_[k];
  const d = LAME[k] || ORIGINE,
    f = new Forge(),
    g = new T.Group();
  d.f(f, g);
  g.add(...f.k.out().children);
  g.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true;
    if (o.material.userData.net) return;
    plis(o.geometry, 36);
  });
  return (faits_[k] = g);
}
