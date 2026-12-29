/* ---------- carte « village » : maisons de pierre, blé, lac, moulin, souterrain ---------- */
const WATER = -0.42;
MC.butte = 6.5;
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
      1 - smooth(6, 16, hypot(x + 33, z - 52)),
      // bien plat au-dessus du souterrain
      1 - smooth(3, 10, hypot(max(-31 - x, 0, x + 15), max(-16 - z, 0, z - 49)))
    );
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = i + O,
        z = j + O;
      let h = (vn(x * 0.022 + 4, z * 0.022 + 8) - 0.5) * 5 + (vn(x * 0.07, z * 0.07) - 0.5) * 0.9;
      h *= 1 - flat(x, z);
      h += (1 - smooth(5, 24, hypot(x + 70, z + 65))) * 5.4;
      // le moulin est posé à plat au sommet de sa butte
      h = lerp(h, MC.butte, 1 - smooth(6.5, 11, hypot(x + 70, z + 64.5)));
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
  /* souterrain : couloirs en angle droit, sur des demi-mètres ronds, et un escalier à chaque bout */
  const TR = (MC.TR = [
    [-23, -15.5, -15.5, -12.5, x => (-15.5 - x) / 6.2],
    [-24.5, -15.5, -21.5, 19, null],
    [-26.5, 6, -20.5, 12.5, null],
    [-31, 16, -21.5, 19, null],
    [-31, 16, -28, 48, (x, z) => (48 - z) / 6.2]
  ]);
  // là où les escaliers sont à ciel ouvert ; partout ailleurs, on marche au-dessus sans rien voir
  MC.FOSSES = [
    [-21, -15.5, -15.5, -12.5],
    [-31, 42.5, -28, 48]
  ];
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
  [[-50, -6.7], [-75, -9], [-112, 2], 1.7],
  [[3, 23.5], [16, 23.5], [40, 19.6], [54, 15.5], [65.5, 13], 1.2]
];
// segments préparés d'avance : départ, direction, inverse du carré de la longueur, demi-largeur
const VSEG = new Float64Array(
  VR.flatMap(r =>
    r.slice(0, -2).flatMap(([a, b], i) => {
      const dx = r[i + 1][0] - a,
        dz = r[i + 1][1] - b;
      return [a, b, dx, dz, 1 / (dx * dx + dz * dz), r[r.length - 1]];
    })
  )
);
// distance au bord de la route la plus proche, négative sur la route
function vroad(x, z) {
  let d = 99;
  for (let i = 0; i < VSEG.length; i += 6) {
    const px = x - VSEG[i],
      pz = z - VSEG[i + 1],
      dx = VSEG[i + 2],
      dz = VSEG[i + 3];
    let t = (px * dx + pz * dz) * VSEG[i + 4];
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const u = px - dx * t,
      w = pz - dz * t,
      q = sqrt(u * u + w * w) - VSEG[i + 5];
    if (q < d) d = q;
  }
  return d;
}
useMap(MC);
WG = MC.g;
graine(1506930636);
{
  const G = MC.g,
    vis = {},
    FP = [],
    fp_ = [], // les mêmes, à plat : on y passe des centaines de milliers de fois
    deco = (m, x, y, z, w, h, d, c, yaw = 0, rx = 0, rz = 0) => {
      const a = [x, y, z, w, h, d, C(c), yaw, rx, rz];
      (vis[m] || (vis[m] = [])).push(a);
      return a;
    },
    rr = (a, b) => a + R() * (b - a),
    pick = a => a[floor(R() * a.length)];
  const YAW = [0, PI / 2, PI, -PI / 2],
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
    const p = FL[floor(hz(x, z, k) * FL.length)];
    boule(x, y, z, r, r * 0.86, r, VE[floor(hz(x, z, k + 1) * 3)], l);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + hz(x, z, k + 2) * 6,
        e = i % 2 ? 0.45 : 1.05;
      boule(x + cos(a) * r * sin(e), y + r * 0.86 * cos(e) + 0.02, z + sin(a) * r * sin(e), r * 0.24, r * 0.24, r * 0.24, p[i % 2], l);
    }
  };
  const add3 = (o, x = 0, y = 0, z = 0, ry = 0) => {
    o.position.set(x, y, z);
    o.rotation.y = ry;
    o.traverse(m => {
      if (m.isMesh) m.castShadow = m.receiveShadow = true;
    });
    G.add(o);
    return o;
  };
  // toits et pignons de tout le village, réunis par matière et par quartier : une vingtaine d'objets à dessiner au lieu de cent.
  // chaque maison sait quelle part est la sienne, pour la faire disparaître si elle s'écroule
  const TOITS = new Map(),
    TOITM = {},
    toit = (sorte, b, mk, col) => {
      const cle = sorte + floor((b.x + 53) / 60) + '_' + floor((b.z + 72) / 60);
      if (!TOITS.has(cle)) TOITS.set(cle, {sorte, P: [], N: [], K: [], liens: []});
      const q = TOITS.get(cle),
        l = mk.m.get('x'),
        n = l.p.length / 3,
        k = col && C(col);
      q.liens.push([b, q.P.length / 3, n]);
      for (const x of l.p) q.P.push(x);
      for (const x of l.n) q.N.push(x);
      if (k) for (let i = 0; i < n; i++) q.K.push(k.r, k.g, k.b);
      else for (const x of l.c) q.K.push(x);
    };
  // maison meublée d'après un plan ; front : côté rue (0 sud, 1 est, 2 nord, 3 ouest), mir : -1 pour le plan retourné
  const logis = (x, z, front, nom, o = {}) => {
    const p = PLANS[nom],
      q = front % 2;
    return maison(x, z, q ? p.D : p.L, q ? p.L : p.D, o.F || 1, {...o, front, plan: p, nom});
  };
  // escalier droit le long du mur de droite, de la rue vers le jardin : treize marches basses, assez larges pour deux.
  // Il part de v0 ; la trémie s'ouvre là où la tête toucherait le plafond et finit avec la dernière marche
  const MARCHES = 13,
    GIRON = 0.35,
    LARGE = 1.6;
  const volee = (L, v0) => ({u: L - 0.4 - LARGE / 2, bord: L - 0.4 - LARGE, v0, v1: v0 - MARCHES * GIRON, t0: v0 - 0.8});
  function escalier(b, I, e, f, dernier) {
    const m = I.m,
      y0 = sol_(f - 1),
      y1 = sol_(f),
      h = (y1 - y0) / MARCHES,
      long = MARCHES * GIRON,
      ici = (u, v, q = 0, y = 0) => I.poser(u, v, q, y);
    for (let k = 0; k < MARCHES; k++) {
      const t = y0 + h * (k + 1),
        v = e.v0 - (k + 0.5) * GIRON,
        [X, Z] = I.monde(e.u * m, v),
        ep = min(0.3, t);
      b.all.push(
        box('wood', X, t - ep / 2, Z, I.c ? LARGE : GIRON + 0.05, ep, I.c ? GIRON + 0.05 : LARGE, k % 2 ? '#a5764a' : '#9a6c43', {
          br: 1,
          hard: 1
        })
      );
      // en bas, un placard fermé sous les premières marches ; plus haut, un renfoncement où l'on tient debout
      if (f === 1 && k > 0 && t - ep < 1.75) {
        ici(e.u, v, 0, y0);
        I.bo(0, 0, 0, LARGE, t - ep, GIRON, '#d9c49a', 0, 0, 0, 0);
        I.bo(-LARGE / 2, 0, 0, 0.03, 0.12, GIRON, '#6b4527');
        I.so(0, 0, 0, LARGE, t - ep, GIRON, 'wood', 1);
      }
    }
    // limon en biais le long du vide, et poteau de départ
    const pente = Math.atan(h / GIRON),
      lg = hypot(long, y1 - y0);
    ici(e.bord, e.v0 - long / 2, 0, (y0 + y1) / 2);
    I.bo(-0.03, -0.3, 0, 0.07, 0.36, lg, '#6b4527', 0, pente);
    ici(e.bord, e.v0 + 0.06, 0, y0);
    I.bo(0.03, 0, 0, 0.12, 1.1, 0.12, '#6b4527');
    I.bo(0.03, 1.1, 0, 0.17, 0.07, 0.17, '#8a5c3a');
    // tranche des planchers, dans la cage
    ici(b.L - 0.42, (e.t0 + e.v1) / 2, 0, y1 - 0.24);
    I.bo(0, 0, 0, 0.05, 0.28, e.t0 - e.v1, '#6b4527');
    ici(e.u, e.t0 + 0.02, 0, y1 - 0.24);
    I.bo(0, 0, 0, LARGE, 0.25, 0.05, '#6b4527');
    // garde-corps de l'étage ; un mètre libre en haut, pour sortir de côté : sous le toit, on ne tient pas debout au bout de la volée
    const rampe = (u, v, l, q) => {
      const d = I.P.length / 3;
      ici(u, v, q, y1);
      for (let i = 0; i <= Math.round(l / 0.5); i++) I.bo(-l / 2 + (i * l) / Math.round(l / 0.5), 0, 0, 0.05, 0.86, 0.05, '#7a5434');
      I.bo(0, 0.86, 0, l, 0.07, 0.1, '#5a3a24');
      I.lier(I.so(0, 0, 0, l, 0.93, 0.08), d);
    };
    const l = e.t0 - e.v1 - 1.1;
    rampe(e.bord, e.t0 - l / 2, l, 1);
    if (dernier) rampe(e.u, e.t0, LARGE, 0);
  }
  // escalier d'une grange, contre le mur de gauche : de v0 (en bas) à v1, au ras de la mezzanine
  function montee(b, I, u, v0, v1, w = 1.4) {
    const h = sol_(1) - sol_(0),
      n = Math.round(h / 0.24),
      g = (v0 - v1) / n;
    for (let k = 0; k < n - 1; k++) {
      const t = sol_(0) + (h * (k + 1)) / n,
        [X, Z] = I.monde(u, v0 - (k + 0.5) * g),
        ep = k < 6 ? t : 0.34;
      b.all.push(
        box('wood', X, t - ep / 2, Z, I.c ? w : g + 0.04, ep, I.c ? g + 0.04 : w, k % 2 ? '#a5764a' : '#9a6c43', {br: 1, hard: 1})
      );
    }
    const x = u + w / 2,
      l = hypot(v0 - v1, h),
      a = Math.atan2(h, v0 - v1);
    I.poser(x, (v0 + v1) / 2, 0, sol_(0) + h / 2);
    I.bo(0.03, -0.32, 0, 0.07, 0.36, l, '#6b4527', 0, a);
    I.bo(0.03, 0.82, 0, 0.08, 0.08, l, '#5a3a24', 0, a);
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      I.poser(x, lerp(v0, v1, t), 0, sol_(0) + h * t);
      I.bo(0.03, 0, 0, 0.06, 0.9, 0.06, '#7a5434');
    }
  }
  /* maison à pignons, tuiles de 2 m ; ridge le long du grand côté */
  function maison(x, z, nx, nz, F, o = {}) {
    const m = o.m || 'pierre',
      col = o.col || pick(['#fbeccb', '#f7dfae', '#fff1d6', '#f5d7a2']),
      vc = o.vol || pick(['#26b3c4', '#4cbf5a', '#f0503c', '#3f8ff0', '#ffb429']),
      fr = o.front ?? 0,
      plan = o.plan,
      mir = o.mir || 1,
      b = {
        w: [],
        all: [],
        n: 0,
        x,
        z,
        col,
        nx,
        nz,
        F,
        L: fr % 2 ? nz : nx,
        D: fr % 2 ? nx : nz,
        y0: 0.08,
        y1: 0.2,
        attic: o.attic !== false,
        vil: 1
      },
      I = new Interieur(b, fr, mir),
      etage = plan && ETAGES[plan.L + 'x' + plan.D],
      // façades de chaque étage, un signe par panneau ; sig : celles d'un bâtiment sans plan
      ouv = plan ? Array.from({length: F}, (_, f) => (mir < 0 ? miroir_ : a => a)((f ? etage : plan).ouv)) : o.sig,
      cloi = [0, 1, 2, 3].map(r =>
        !plan
          ? []
          : [plan, ...(F > 1 ? [{...plan, cloisons: etage.cloisons}] : [])].flatMap(p => (mir < 0 ? miroir_ : a => a)(refends(p))[r])
      ),
      planchers = [];
    blds.push(b);
    FP.push([x - nx, z - nz, x + nx, z + nz]);
    const bk = (fr + 2) % 4,
      len = s => (s % 2 ? nz : nx),
      di = floor(len(fr) / 2),
      add = (...a) => {
        const e = box(...a);
        b.all.push(e);
        return e;
      },
      tim = m === 'mur' && !o.hall && !o.sobre,
      TC = ['#8a5632', '#7a4a2c', '#9c5a3a', '#6e4630'][floor(hz(x, z) * 4)],
      FR = '#fff3dc',
      // le faîtage court le long de la rue
      ax = plan ? !(fr % 2) : nx >= nz,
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
          // le même panneau, compté de gauche à droite vu de dehors
          const cote = (s - fr + 4) % 4,
            inv = s === 1 || s === 2 ? -1 : 1,
            rang = inv < 0 ? n - 1 - i : i,
            // ce qu'il y a dans un panneau de cette façade (les signes sont expliqués dans 4645-plans.js) ; sans rien dire :
            // une porte devant et une derrière, des fenêtres entre les deux
            signeDe = i => {
              if (i < 0 || i >= n) return '';
              if (ouv) return ouv[f][cote][inv < 0 ? n - 1 - i : i];
              if (!f && ((s === fr && i === di) || (s === bk && i === (bk % 2 ? 1 : n - 2) && !o.one))) return 'P';
              return (n < 4 ? i === 1 : i % 2 === 0) ? 'f' : '.';
            },
            signe = signeDe(i),
            pile = ouv && ouv.map(e => e[cote]),
            big = signe === 'G',
            vit = signe === 'V',
            door = signe === 'P' || big,
            win = signe === 'f',
            demi = signe === 'M',
            aveugle = signe === 'c',
            // de quel côté la maison s'arrête, -1 à gauche, 1 à droite ; de quel côté continue une porte à cheval
            coin = [-1, 1].find(t => !signeDe(i + t * inv)) || 0,
            suite = demi ? [-1, 1].find(t => signeDe(i + t * inv) === 'M') : 0,
            // ce qui est ouvert, de -1 à 1 : une fenêtre se cale entre ce qui l'entoure, à l'aplomb de celle du dessus
            cale = !(win || aveugle) ? 0 : pile ? calage(pile, cloi[cote], rang) : -0.2 * coin,
            lf = pile && (win || aveugle) ? largeur(pile, cloi[cote], rang) : 1.2,
            [o0, o1] = win
              ? [cale - lf / 2, cale + lf / 2]
              : vit
                ? [coin < 0 ? -0.5 : -1, coin > 0 ? 0.5 : 1]
                : demi
                  ? [min(0, suite), max(0, suite)]
                  : [-1, 1],
            cb = aveugle ? cale : (o0 + o1) / 2,
            lb = aveugle ? lf : o1 - o0,
            // deux volets pareils, ou aucun quand la place manque ; fermés sur une fenêtre condamnée
            vl = o.brut ? 0 : aveugle ? lf / 2 : pile && win ? volet(pile, cloi[cote], rang) : 0,
            volets = !vl ? [] : [-1, 1].map(t => cb + t * (aveugle ? lf / 4 : lb / 2 + 0.1 + vl / 2));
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
            [0, 0, vit ? 0.5 : 1.05],
            [1, 1.05, 1.15],
            [2, 2.2, 0.8]
          ]) {
            if ((door && r < 2) || (big && r === 2)) continue;
            // à hauteur de l'ouverture, il ne reste que le mur de part et d'autre
            const perce = r < 2 && (demi || ((win || vit) && r === 1));
            for (const [a, c] of perce
              ? [
                  [-1, o0],
                  [o1, 1]
                ]
              : [[-1, 1]]) {
              if (c - a < 0.01) continue;
              const suivant = seed,
                u = (a + c) / 2,
                e = box(m, px + LX[0] * u, f * 3 + y0 + h / 2, pz + LX[1] * u, s % 2 ? 0.4 : c - a, h, s % 2 ? c - a : 0.4, col, {
                  bld: b,
                  wall: 1,
                  key: f + '_' + s + '_' + i,
                  row: r,
                  br: 1,
                  pan_: {f, r: cote, i: rang, y0: f * 3 + y0, y1: f * 3 + y0 + h, u, l: (c - a) / 2}
                });
              // ces bouts de mur ne décalent pas les tirages du reste du village
              if (perce) seed = suivant;
              e.dq = D;
              b.w.push(e);
              b.all.push(e);
            }
          }
          // une lame cachée dans l'épaisseur du mur, à l'angle : son ombre empêche le soleil de filer dans le coin des pièces
          if (coin && !door && !demi) {
            const l = win || vit ? (coin > 0 ? 1 - o1 : 1 + o0) - 0.04 : 1.1,
              h = f < F - 1 ? 3.15 : 3.88;
            lat('stone', coin * (1 - l / 2), h / 2, l, h, 0.1, '#8a8a80', -0.14);
          }
          // soubassement, chaînes d'angle, colombages
          const bord = i === 0 || i === n - 1;
          if (!f && !door) lat('pierre', -suite / 2, 0.2, demi ? 1.02 : 2.02, 0.44, 0.12, '#bfb096', 0.04);
          if (m === 'pierre' && s % 2 === 0 && bord) {
            // en équerre, pour ne dépasser ni dans la pièce ni devant une fenêtre
            const cx = px > x ? 1 : -1;
            for (let k = 0; k < 5; k++) {
              const court = (win || vit) && k > 0 && k < 4,
                a = court ? 0.45 : k % 2 ? 0.86 : 0.52,
                c = k % 2 ? 0.52 : 0.86,
                y = f * 3 + 0.3 + k * 0.6,
                t = k % 2 ? '#f3e7cc' : '#e8d9b8';
              dc('stone', x + cx * (nx - a / 2 + 0.05), y, z + oz * (nz - 0.175), a, 0.55, 0.45, t);
              if (c > 0.6 && !court) dc('stone', x + cx * (nx - 0.175), y, z + oz * (nz - c / 2 + 0.05), 0.45, 0.55, c, t);
            }
          }
          if (m === 'wood') {
            lat('wood', 0, 2.86, 2.04, 0.2, 0.1, FR, 0.03);
            if (coin) lat('wood', coin * 0.9, 1.5, 0.24, 3, 0.1, FR, 0.03);
            if (!door && !win && !vit && !aveugle && min(i, n - 1 - i) % 2 === 0) {
              lat('wood', 0, 1.55, 2.9, 0.14, 0.08, FR, 0.02, 0.95);
              lat('wood', 0, 1.55, 2.9, 0.14, 0.08, FR, 0.02, -0.95);
            }
          }
          if (tim) {
            lat('wood', 0, 2.9, 2.06, 0.22, 0.12, TC, 0.03);
            lat('wood', -1, 1.5, 0.18, 3, 0.12, TC, 0.03);
            if (bord) lat('wood', 1, 1.5, 0.18, 3, 0.12, TC, 0.03);
            if (win || aveugle) {
              lat('wood', 0, 0.94, 2, 0.15, 0.12, TC, 0.03);
              for (const t of [-0.36, 0.36]) lat('wood', cb + t, 0.6, 0.13, 0.6, 0.1, TC, 0.025);
            } else if (!door && !vit) {
              // une écharpe vers chaque angle, une croix ou deux poteaux ailleurs, en miroir de part et d'autre du milieu
              if (bord) lat('wood', 0, 1.52, 2.98, 0.16, 0.1, TC, 0.024, rang ? 0.97 : -0.97);
              else if ((min(i, n - 1 - i) + f) % 2) for (const t of [0.97, -0.97]) lat('wood', 0, 1.52, 2.98, 0.16, 0.1, TC, 0.02, t);
              else {
                lat('wood', 0, 1.5, 0.16, 2.7, 0.1, TC, 0.024);
                lat('wood', 0, 1.5, 1.9, 0.15, 0.1, TC, 0.02);
              }
            }
          }
          if (vit) {
            // devanture : cadre de couleur, soubassement en bois, store rayé
            for (const t of [o0 + 0.05, o1 - 0.05]) lat('wood', t, 1.32, 0.14, 1.8, 0.14, vc, 0.05);
            lat('wood', cb, 2.27, lb + 0.06, 0.18, 0.16, vc, 0.05);
            lat('wood', cb, 0.27, lb - 0.1, 0.44, 0.08, vc, 0.078);
            lat('stone', cb, 0.54, lb + 0.02, 0.08, 0.34, '#f3e7cc', 0.06);
            lat('wood', cb, 1.36, 0.06, 1.66, 0.06, vc, -0.2);
          }
          if (o.store && s === fr && !f && (vit || door))
            for (let k = 0; k < 5; k++) lat('bag', (k - 2) * 0.4, 2.66, 0.4, 0.05, 1.3, k % 2 ? '#efe4ca' : o.store, 0.56, 0, 0.36);
          if (win || aveugle) {
            for (const t of [-1, 1]) lat('wood', cb + t * (lb / 2 + 0.05), 1.63, 0.15, 1.24, 0.14, FR, 0.045);
            for (const u of volets) {
              if (aveugle) lat('wood', u, 1.63, vl - 0.03, 1.18, 0.06, vc, 0.03);
              for (const q of [-0.36, 0.36])
                lat('wood', u, 1.62 + q, vl - 0.08, 0.1, 0.05, C(vc).lerp(C('#ffffff'), 0.35), aveugle ? 0.07 : 0.09);
            }
            lat('wood', cb, 2.27, lb + 0.3, 0.17, 0.16, FR, 0.05);
            lat('stone', cb, 1.02, lb + 0.36, 0.15, 0.36, '#f3e7cc', 0.12);
            // des fleurs à toutes les fenêtres de la façade sur rue
            if (win && s === fr && !o.brut) {
              lat('wood', cb, 0.83, lb, 0.27, 0.3, '#a5683c', 0.19);
              const p = FL[floor(hz(x, z, f + 3) * FL.length)];
              for (let k = 0; k < 6; k++) {
                const u = cb - 0.48 + k * 0.19,
                  q = hz(px + k, pz, f),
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
          // le milieu de la porte : celui du panneau, ou son bord quand elle est à cheval
          const entree = (door && !big) || (demi && suite > 0),
            ex = px + LX[0] * suite,
            ez = pz + LX[1] * suite;
          if (entree) {
            for (const t of [-1, 1]) lat('wood', suite + t, 1.12, 0.2, 2.34, 0.16, FR, 0.05);
            lat('wood', suite, 2.3, 2.24, 0.2, 0.18, FR, 0.05);
            if (s === fr && !o.hall && !o.store) {
              lat('tuile', 0, 2.74, 2.5, 0.12, 1.25, o.roof || '#e8604a', 0.5, 0, 0.45);
              for (const t of [-1, 1]) {
                lat('wood', t * 1.02, 2.42, 0.11, 0.11, 0.9, tim ? TC : '#8a5632', 0.42, 0, -0.55);
                bouquet(px + ox * 0.75 + LX[0] * t * 1.5, 0.62, pz + oz * 0.75 + LX[1] * t * 1.5, 0.3, t + 2, D);
                dc('stone', px + ox * 0.75 + LX[0] * t * 1.5, 0.2, pz + oz * 0.75 + LX[1] * t * 1.5, 0.44, 0.44, 0.44, '#d9774a', YAW[s]);
              }
              lat('steel', 1.32, 2.02, 0.16, 0.24, 0.16, '#ffdc7a', 0.14);
              FEUX.push({x: px + ox * 0.34 + LX[0] * 1.32, y: f * 3 + 2.02, z: pz + oz * 0.34 + LX[1] * 1.32, sorte: 'seuil', b});
            }
          }
          if (!f && signe === '.' && !o.hall && hz(px * 0.9, pz * 2.3, 7) < 0.4) {
            const u = (hz(px, pz, 9) - 0.5) * 0.8,
              r = 0.42 + hz(px, pz, 11) * 0.16;
            if (hz(px, pz, 12) < 0.5) bouquet(px + ox * 0.72 + LX[0] * u, r * 0.55, pz + oz * 0.72 + LX[1] * u, r, 5, D);
            else {
              boule(px + ox * 0.72 + LX[0] * u, r * 0.55, pz + oz * 0.72 + LX[1] * u, r, r * 0.85, r * 0.9, VE[0], D);
              boule(px + ox * 0.62 + LX[0] * (u + 0.5), r * 0.4, pz + oz * 0.62 + LX[1] * (u + 0.5), r * 0.7, r * 0.62, r * 0.66, VE[1], D);
            }
          }
          if (win) {
            const wx = px + LX[0] * cb,
              wz = pz + LX[1] * cb;
            (b.baies ||= []).push([wx, f * 3 + 1.62, wz, ox, oz, lb]);
            const // l long, e épais, dans le sens du mur
              bar = (k, y, l, h, e, c) => dc(k, wx, f * 3 + y, wz, s % 2 ? e : l, h, s % 2 ? l : e, c);
            dc('stone', wx + ox * 0.1, f * 3 + 1.05, wz + oz * 0.1, s % 2 ? 0.46 : lb + 0.06, 0.12, s % 2 ? lb + 0.06 : 0.46, '#d9ccb0');
            bar('wood', 2.24, lb + 0.2, 0.13, 0.44, '#6b4a2c');
            bar('wood', 1.62, 0.08, 1.15, 0.06, FR);
            bar('wood', 1.7, lb, 0.07, 0.06, FR);
            if (o.brut) for (const t of [1.36, 1.98]) bar('wood', t, lb, 0.05, 0.05, FR);
            for (const u of volets)
              dc(
                'wood',
                px + ox * 0.25 + LX[0] * u,
                f * 3 + 1.62,
                pz + oz * 0.25 + LX[1] * u,
                s % 2 ? 0.06 : vl,
                1.2,
                s % 2 ? vl : 0.06,
                vc
              );
          }
          if (entree) {
            deco('wood', ex, 2.24, ez, s % 2 ? 0.46 : 2.1, 0.16, s % 2 ? 2.1 : 0.46, '#6b4a2c');
            for (const t of [-1, 1])
              deco(
                'stone',
                ex + (s % 2 ? 0 : t * 0.976),
                1.1,
                ez + (s % 2 ? t * 0.976 : 0),
                s % 2 ? 0.48 : 0.16,
                2.2,
                s % 2 ? 0.16 : 0.48,
                '#d9ccb0'
              );
            if (door || s === fr)
              porte(b, ex - ox * 0.28, 0.08, ez - oz * 0.28, [LX[0], LX[1]], [-ox, -oz], 1.84, 2.1, 2, 1, vc, t =>
                'fV'.includes(signeDe(i + (demi && t > 0 ? 2 : t) * inv) || '.')
              );
            deco('stone', ex + ox * 0.6, 0.04, ez + oz * 0.6, s % 2 ? 0.9 : 1.7, 0.12, s % 2 ? 1.7 : 0.9, '#a89c85');
          }
        }
      }
    const fmax = b.attic ? F : F - 1,
      vol = plan && volee(b.L, plan.esc ?? 2.3);
    if (!o.dirt) deco(o.tile ? 'stone' : 'wood', x, 0.0, z, nx * 2 - 0.5, 0.12, nz * 2 - 0.5, o.tile || '#7d5c3c');
    for (let f = plan ? 0 : 1; f <= fmax && !o.nef; f++) {
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) {
          const cx = x + (i - (nx - 1) / 2) * 2,
            cz = z + (j - (nz - 1) / 2) * 2,
            u = Math.round((cx - x) * I.c - (cz - z) * I.s),
            v = Math.round((cx - x) * I.s + (cz - z) * I.c),
            // les carrés de la travée de l'escalier sont coupés au bord de la trémie
            cage = plan && f && u * mir === b.L - 1;
          if (!f) planchers.push({f, u, v});
          if (!f || (o.mezz && j > nz * 0.45)) continue;
          for (const [v0, v1] of cage
            ? [
                [v - 1, min(v + 1, vol.v1)],
                [max(v - 1, vol.t0), v + 1]
              ]
            : [[v - 1, v + 1]]) {
            if (v1 - v0 < 0.02) continue;
            const [X0, Z0] = I.monde(u - 1, v0),
              [X1, Z1] = I.monde(u + 1, v1),
              xa = max(min(X0, X1), x - nx + 0.2),
              xb = min(max(X0, X1), x + nx - 0.2),
              za = max(min(Z0, Z1), z - nz + 0.2),
              zb = min(max(Z0, Z1), z + nz - 0.2),
              e = add('wood', (xa + xb) / 2, f * 3 + 0.09, (za + zb) / 2, xb - xa, 0.22, zb - za, '#86643f', {bld: b, br: 1});
            if (plan) planchers.push({f, u, v, e, v0, v1});
          }
        }
      if (plan && f) escalier(b, I, vol, f, f === fmax);
      if (o.mezz) {
        // garde-corps au bord de la mezzanine ; à gauche, le haut de l'escalier
        const v = -nz + floor(nz * 0.45 + 1) * 2 - 0.06,
          l = nx * 2 - 2.3;
        I.poser(0.85, v, 0, sol_(f));
        const d = I.P.length / 3;
        for (let k = 0; k <= 9; k++) I.bo(-l / 2 + (k * l) / 9, 0, 0, 0.09, 0.92, 0.09, '#6b4527');
        for (const y of [0.42, 0.9]) I.bo(0, y, 0, l, 0.08, 0.07, '#7a5434');
        I.lier(I.so(0, 0, 0, l, 0.95, 0.08), d);
      }
      // solives, de la rue vers le jardin ; aucune dans la travée de l'escalier, où l'on passe la tête
      const solive = (u, v0, v1) => {
        const [X, Z] = I.monde(u, (v0 + v1) / 2);
        deco('wood', X, f * 3 - 0.12, Z, I.c ? 0.18 : v1 - v0, 0.22, I.c ? v1 - v0 : 0.18, '#5d3f24');
      };
      if (f)
        for (let k = 0; k < b.L; k++) {
          const u = (k - (b.L - 1) / 2) * 2,
            d = b.D - 0.25;
          if (plan && u * mir === b.L - 1) continue;
          if (o.mezz) solive(u, -d, 0);
          else solive(u, -d, d);
        }
    }
    // toiture
    const kn = 0.95,
      sl = o.sl || 0.82,
      pr = u => kn + (S - abs(u)) * sl,
      sL = hypot(S + 0.45, (S + 0.45) * sl),
      an = Math.atan(sl);
    const pans = new Mk(),
      pignons = new Mk();
    for (const s of [-1, 1]) {
      const um = ((S + 0.45) / 2) * s,
        ym = yT + kn + (S - abs(um)) * sl + 0.1;
      pans.add(
        new T.BoxGeometry(ax ? Lr * 2 + 1 : sL, 0.16, ax ? sL : Lr * 2 + 1),
        'x',
        ax ? x : x + um,
        ym,
        ax ? z + um : z,
        ax ? s * an : 0,
        0,
        ax ? 0 : -s * an
      );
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
    pans.add(new T.CylinderGeometry(0.13, 0.13, Lr * 2 + 1, 8), 'x', x, yT + pr(0) + 0.18, z, ax ? 0 : PI / 2, 0, ax ? PI / 2 : 0);
    toit('tuile', b, pans, o.roof || pick(['#f0603c', '#e8503a', '#f5834a', '#d9484a']));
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
      pignons.add(
        new T.ExtrudeGeometry(sh, {depth: 0.4, bevelEnabled: false}),
        'x',
        ax ? x + s * (Lr - 0.2) - 0.2 : x,
        yT,
        ax ? z : z + s * (Lr - 0.2) - 0.2,
        0,
        ax ? PI / 2 : 0
      );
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
    toit(m, b, pignons, col);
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
      toit('uni', b, k);
    }
    b.toits = [];
    b.roofM = {
      set visible(on) {
        for (const l of b.toits) montrer(l, on);
      }
    };
    if (!o.nochim) {
      // au-dessus de l'âtre ou du poêle ; le conduit traverse le grenier
      const [uc, vc_] = plan ? plan.foyer : o.foyer || [b.L - 1.1, b.D * 0.25],
        [cx, cz] = I.monde(uc * mir, vc_),
        yc = yT + pr(ax ? cz - z : cx - x);
      deco('pierre', cx, yc + 0.6, cz, 0.85, 1.9, 0.85, '#a8916c');
      deco('stone', cx, yc + 1.58, cz, 1, 0.14, 1, '#8c6a50');
      if (b.attic) add('pierre', cx, (sol_(F) + yc) / 2, cz, 0.8, yc - sol_(F), 0.8, '#a8916c', {br: 1, bld: b});
      b.fume = !!o.fume;
      if (o.fume) smokes.push(V(cx, yc + 1.8, cz));
    }
    // intérieur
    if (plan)
      for (let f = 0; f < F; f++) {
        const p = f ? etage : plan;
        for (const q of p.pieces) I.piece(f, ...q);
        for (const q of p.cloisons) I.cloison(f, ...q);
        for (const q of p.meubles) I.meuble(f, ...q);
      }
    for (const q of o.pieces || []) I.piece(0, ...q);
    I.habille(b.w, planchers);
    if (plan && b.attic) for (const q of GRENIERS[floor(hz(x, z, 3) * GRENIERS.length)]) I.meuble(F, ...q);
    for (const q of o.cloisons || []) I.cloison(0, ...q);
    for (const q of o.decor || []) I.meuble(0, ...q);
    for (const q of o.haut || []) I.meuble(1, ...q);
    if (o.montee) montee(b, I, ...o.montee);
    I.fin(G);
    if (plan) {
      // pour les tests : le plan, et de quoi passer de ses coordonnées à celles de la carte
      Object.assign(b, {nom: o.nom, etages: [plan, ...Array(F - 1).fill(etage)], monde: (u, v) => I.monde(u * mir, v)});
      const [xa, za] = b.monde(vol.bord - 0.2, vol.v1 - 1),
        [xb, zb] = b.monde(b.L, vol.v0 + 0.9);
      b.trou = [min(xa, xb), min(za, zb), max(xa, xb), max(za, zb)];
      // chaque volée : départ, arrivée, sortie de côté, retour au pied de la suivante
      b.vol = {...vol, n: MARCHES, g: GIRON, l: LARGE};
      b.esc = Array.from({length: fmax}, () => [
        b.monde(vol.u, vol.v0 + 0.7),
        b.monde(vol.u, vol.v1 + 0.1),
        b.monde(vol.bord - 0.7, vol.v1 + 0.45),
        b.monde(vol.bord - 0.7, vol.v0 + 0.7)
      ]);
    }
    b.F = o.nef ? 1 : F + (b.attic ? 1 : 0);
    b.n = b.w.length;
    return b;
  }
  const crateV = (x, z, s, y) => box('wood', x, y + s / 2, z, s, s, s, pick(['#a98a5c', '#94744a']), {br: 1, yaw: R()});
  const dehors = (MC.dehors = []);
  // de quoi bâtir le clocher et le moulin (4647-tours.js)
  const AT = {deco, toit, add3, FP, G, dehors};
  /* ---- le village ---- */
  // la place : église à l'ouest, école au nord, café à l'est, boulangerie et épicerie aux coins du carrefour
  logis(-13, 0, 2, 'boulangerie', {m: 'mur', col: '#f3d9a4', vol: '#8a4a34', store: '#c9803a', fume: 1});
  logis(9, 4, 2, 'epicerie', {F: 2, m: 'mur', col: '#e9dcc0', vol: '#4f7a5c', store: '#4f7a5c'});
  logis(17, -16, 3, 'cafe', {F: 2, m: 'mur', col: '#f4b9a0', vol: '#8c3b2e', store: '#a4412f', fume: 1});
  logis(8, -34, 3, 'ecole', {col: '#f7dfae', vol: '#3f8ff0'});
  // route de l'est
  logis(30, -14, 0, 'gendarmerie', {F: 2, m: 'mur', sobre: 1, sl: 0.58, col: '#fdf3dd', vol: '#2f6fc4', roof: '#5d7fa8'});
  logis(43, -12, 0, 'bourg', {F: 2, mir: -1, col: '#fbeccb', vol: '#4cbf5a'});
  logis(22, 5, 2, 'dispensaire', {m: 'mur', sobre: 1, col: '#f4fbf2', vol: '#35b07a'});
  logis(36, 6, 2, 'bourg', {m: 'mur', col: '#bfe3cf', vol: '#26b3c4'});
  logis(49, 5, 2, 'longue', {mir: -1, col: '#f5d7a2', vol: '#f0503c', fume: 1});
  // route de l'ouest
  logis(-31, -17, 0, 'bourg', {F: 2, m: 'mur', col: '#f7cf9a', vol: '#3f8ff0'});
  logis(-44, -16, 0, 'longue', {col: '#fff1d6', vol: '#26b3c4', fume: 1});
  logis(-33, 0, 2, 'bourg', {mir: -1, m: 'mur', col: '#ffdf8c', vol: '#4cbf5a'});
  // grand-rue, vers le sud
  logis(-9, 11, 1, 'bourg', {F: 2, m: 'mur', col: '#c3dcf2', vol: '#f0503c'});
  logis(-8, 23, 1, 'bourg', {mir: -1, col: '#f7dfae', vol: '#ffb429'});
  logis(-8, 34, 1, 'cottage', {m: 'mur', col: '#f4b9a0', vol: '#3f8ff0', fume: 1});
  logis(9, 17, 3, 'bourg', {mir: -1, m: 'mur', col: '#fff1d6', vol: '#26b3c4'});
  logis(10, 31, 3, 'longue', {col: '#fbeccb', vol: '#4cbf5a'});
  // grand-rue, vers le nord, et presbytère derrière le cimetière
  logis(-9, -44, 1, 'bourg', {m: 'mur', col: '#c3dcf2', vol: '#ffb429'});
  logis(-26, -30, 1, 'bourg', {mir: -1, col: '#f5d7a2', vol: '#8a5632'});
  // chemin de derrière
  logis(24, 29, 2, 'bourg', {mir: -1, m: 'mur', col: '#ffdf8c', vol: '#f0503c'});
  maison(38, 26, 5, 4, 1, {
    front: 2,
    m: 'wood',
    col: '#a9764a',
    hall: 1,
    sig: [['.GGG.', 'f..f', '.c.P.', 'f..f']],
    tile: '#a3937a',
    attic: false,
    foyer: [2.4, -3.3],
    fume: 1,
    sl: 0.7,
    roof: '#7b6a62',
    // le foyer au fond, l'enclume devant, les établis sur les côtés
    decor: [
      ['foyer', 2.4, -3.6, 0],
      ['enclume', 1.5, -1.1, 0],
      ['tonneau', 3.7, -1.2],
      ['etabli', -4.6, 0, 1, 2.2],
      ['etabli', 4.6, 0.9, 3, 2],
      ['bucher', 0.75, -3.6, 0, 1.3],
      ['caisse', -4.1, 2.5, 0, 0.8],
      ['sacs', -4.6, -2.95, 1, 2],
      ['pneus', 4.1, 3, 0, 3],
      ['table', -1.3, 0.4, 0, 1.5, 0.8, BOIS, 0]
    ]
  });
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
          const g = c.getContext('2d'),
            peindre = () => {
              g.fillStyle = bg;
              g.fillRect(0, 0, 768, 128);
              g.strokeStyle = 'rgba(244,239,223,.55)';
              g.lineWidth = 5;
              g.strokeRect(9, 9, 750, 110);
              g.fillStyle = '#f4efdf';
              g.font = '600 72px Jost,"Trebuchet MS",sans-serif';
              g.textAlign = 'center';
              g.textBaseline = 'middle';
              g.fillText(t, 384, 70, 700);
              q.needsUpdate = true;
            };
          // la même police que l'affiche ; elle arrive parfois après le village
          peindre();
          document.fonts && document.fonts.load('600 72px Jost').then(peindre, () => {});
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
  panneau('GENDARMERIE', '#1f3f73', 30, 3.3, -7.86, 4.4, 0);
  panneau('DISPENSAIRE', '#2c7a55', 22, 3.34, 0.94, 3.8, PI, 1);
  panneau('BOULANGERIE', '#7a4428', -10, 3.4, -4.08, 3.8, PI);
  panneau('ÉPICERIE', '#3c6148', 10, 3.3, -0.1, 3.2, PI);
  panneau('CAFÉ DE LA PLACE', '#7d2f2a', 12.9, 3.3, -17, 4, -PI / 2);
  panneau('ÉCOLE', '#8a6a34', 3.92, 3.4, -35, 2.6, -PI / 2);
  deco('steel', 35.6, 3.2, -7.4, 0.07, 6.4, 0.07, '#c9ccc6');
  [['#24408e'], ['#f1efe6'], ['#c23a2c']].forEach(([c], i) => deco('steel', 35.85 + i * 0.42, 5.8, -7.4, 0.42, 0.85, 0.03, c));
  /* église */
  {
    // une nef d'un seul volume, jusqu'à la charpente ; portes au sud, à l'est, et vers le clocher
    const nef = maison(-10, -20, 4, 8, 2, {
      front: 0,
      attic: false,
      nef: 1,
      sig: [
        ['.MM.', '.L.L.P..', '.MM.', '..L.L.L.'],
        ['....', '........', '....', '........']
      ],
      nost: 1,
      hall: 1,
      nochim: 1,
      sl: 1.05,
      roof: '#5d7fa8',
      tile: '#b9ae98',
      col: '#f3e4c2',
      one: 1,
      vol: '#8a5632',
      decor: [
        // le dernier banc de droite est plus court : la porte du cimetière s'ouvre à côté
        ...[4.4, 2.8, 1.2, -0.4, -2].flatMap(z => [
          ['bancEglise', -2.1, z, 2, 1.9],
          z > -2 ? ['bancEglise', 2.1, z, 2, 1.9] : ['bancEglise', 1.75, z, 2, 1.2]
        ]),
        ['tapis', 0, 1, 1, 8.5, 1, '#8c3b2e', '#c9a86a'],
        ['autel', 0, -5.2],
        ['pupitre', -2.3, -3.7, 0],
        ['lampe', 0, 3, 0, '#b98a3a'],
        ['lampe', 0, -1.5, 0, '#b98a3a'],
        ['chevet', -3, 6.6, 2, 0]
      ]
    });
    for (const s of [-1, 1])
      for (let k = 0; k < (s < 0 ? 3 : 4); k++) {
        // contreforts, entre les vitraux, coiffés d'un glacis
        const z = -25 + k * 4;
        box('pierre', -10 + s * 4.35, 1.95, z, 0.8, 3.9, 0.62, '#f3e4c2');
        box('pierre', -10 + s * 4.5, 0.45, z, 0.9, 0.9, 0.72, '#dccba4');
        deco('stone', -10 + s * 4.36, 4.02, z, 1.05, 0.14, 0.72, '#cbbd9c', 0, 0, -s * 0.62);
      }
    vitraux(AT, nef, [
      ...[-15, -19].map(z => ['lancette', -6.2, 1.35, z, 0]),
      ...[-15, -19, -23].map(z => ['lancette', -13.8, 1.35, z, PI]),
      ['rose', -10, 4.75, -12.2, PI / 2]
    ]);
    // la charpente : un entrait, un poinçon et deux contrefiches tous les quatre mètres
    for (const z of [-15.5, -19.5, -23.5]) {
      deco('wood', -10, 6.1, z, 7.4, 0.26, 0.24, '#5d3f24');
      deco('wood', -10, 8.4, z, 0.2, 4.4, 0.2, '#5d3f24');
      for (const s of [-1, 1]) deco('wood', -10 + s * 1.15, 7.35, z, 3.2, 0.16, 0.16, '#5d3f24', 0, 0, -s * 0.8);
    }
    MC.tours.push(clocher(AT));
    // cimetière, entre l'église et le presbytère
    for (let k = 0; k < 6; k++)
      for (const [x, d] of [
        [-17.7, 0],
        [-15.6, 1]
      ]) {
        if (hz(k, d) < 0.12) continue;
        const z = -23.4 - k * 2.3,
          h = 0.75 + hz(k, d, 1) * 0.3;
        box('stone', x, h / 2, z, 0.62, h, 0.16, d ? '#a7a08e' : '#9b9482', {yaw: (hz(k, d, 2) - 0.5) * 0.16});
        deco('stone', x, 0.06, z + 0.85, 0.7, 0.16, 1.5, '#b3ab97');
        if (hz(k, d, 3) < 0.6) bouquet(x, 0.24, z + 0.3, 0.13, k);
      }
  }
  MC.tours.push(moulin(AT));
  /* ferme */
  graine(490430070);
  {
    maison(51, -75, 10, 6, 1, {
      front: 0,
      m: 'wood',
      col: '#c8442f',
      hall: 1,
      sig: [['...GGGG...', '......', '.P........', '......']],
      mezz: 1,
      tile: '#a8906a',
      nochim: 1,
      sl: 0.7,
      roof: '#7b6a62',
      montee: [-9.05, 4.35, 0.05],
      // des stalles sous la mezzanine ; le foin et l'escalier montent au grenier
      decor: [
        ...[-6.4, -3.4, -0.4].map(u => ['stalle', u, -5.6, 3, 2.8]),
        ['mangeoire', -4.9, -5.6, 0, 2.3],
        ['mangeoire', -1.9, -5.6, 0, 2.3],
        ['foin', -8.3, -4.9, 0, 2],
        ['poteau', -8.2, -0.12],
        ['poteau', -4.1, -0.12],
        ['poteau', 4.1, -0.12],
        ['poteau', 8.4, -0.12],
        ['foin', 9.1, 1.6, 1, 3],
        ['foin', 9.1, 3.3, 1, 2],
        ['foin', 7.7, 1.9, 1, 2],
        ['foin', 5.6, 4.9, 2, 1],
        ['etabli', 3, -5.6, 0, 2.6],
        ['tonneau', 4.72, -5],
        ['lanterne', 4.72, -5, 0, 0.86],
        ['sacs', 9, -1.4, 3, 3],
        ['caisse', 9, -3, 3, 0.9],
        ['pneus', 8.9, 5.1, 0, 2]
      ],
      haut: [
        ['foin', 8.8, -2.2, 1, 2],
        ['foin', 8.8, -3.8, 1, 1],
        ['sacs', 4.6, -4.4, 0, 3],
        ['caisse', 0.4, -3.9, 0, 0.8],
        ['caisse', -0.6, -3.8, 1, 0.6, 1],
        ['foin', -4.6, -3.4, 0, 2],
        ['matelas', -8.3, -3.2, 1]
      ]
    });
    maison(75, -71, 6, 10, 1, {
      front: 3,
      col: '#f1dcae',
      hall: 1,
      sig: [['.f.fGGf.f.', '.f..f.', '.f.f..f.P.', '.f..f.']],
      brut: 1,
      tile: '#a8906a',
      nochim: 1,
      attic: false,
      sl: 0.6,
      // étable : une rangée de stalles au fond, l'allée devant, de quoi s'abriter contre la façade
      decor: [
        ...[-4.6, -1.6, 1.4, 4.4, 7.8].map(u => ['stalle', u, -5.6, 3, 3]),
        ['mangeoire', -0.1, -5.6, 0, 2.3],
        ['mangeoire', 5.35, -5.6, 0, 1.7],
        ['foin', -3.1, -5, 0, 1],
        ['foin', 2.9, -5, 0, 2],
        ['foin', 8.7, -4.8, 0, 3],
        ['abreuvoir', 5.2, 5.1, 0, 2.4],
        ['sacs', -9.4, 1.4, 1, 3],
        ['etagere', 9.6, 0.4, 3, 1.6, 'boites'],
        ['tonneau', -9.1, 4.8],
        ['lanterne', -9.1, 4.8, 0, 0.86],
        ['tonneau', -9.1, 3.9],
        ['foin', -5.2, 4.9, 2, 2],
        ['brouette', -6.6, 0.8, 1],
        ['balai', -9.35, -5.6, 0]
      ]
    });
    logis(50, -52, 2, 'longue', {fume: 1, col: '#fbeccb', vol: '#26b3c4'});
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
      [49, -83, 0],
      [50.7, -82.8, 0],
      [56, -60, 0],
      [38, -58, 0],
      [66, -59.5, 0],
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
    R(); // garde la suite des tirages d'avant la charrette
  }
  /* garage */
  {
    maison(76, -17, 8, 5, 1, {
      front: 0,
      m: 'mur',
      col: '#e9f1f4',
      hall: 1,
      sig: [['f.GGGG.f', 'f.f.f', '.P.f.f.f', 'f.f.f']],
      brut: 1,
      attic: false,
      nost: 1,
      nochim: 1,
      sl: 0.42,
      roof: '#e2553f',
      tile: '#8d8f90',
      vol: '#e2553f',
      decor: [
        ['etabli', -4.8, -4.6, 0, 2.2],
        ['lanterne', -5.55, -4.3, 0, 0.89],
        ['lanterne', 3.5, -4.3, 0, 0.89],
        ['casiers', -1.35, -4.6, 0, 3],
        ['etabli', 2.72, -4.6, 0, 2.1],
        ['moteur', 1.6, -1.6, 1],
        ['pneus', -7, 0.6, 0, 5],
        ['pneus', -7, 1.5, 0, 3],
        ['pneus', 7, 3.6, 0, 4],
        ['tonneau', 7, 2.4],
        ['tonneau', 6.2, 3.8],
        ['affiches', -7.6, -2.4, 1, 1.2],
        ['table', -0.6, 2.4, 0, 1.6, 0.8, FER, 0],
        // le bureau du patron, une pièce dans le coin, avec sa porte sur l'arrière
        ['bureau', 7.6, -2.3, 3, 1.1],
        ['chaise', 6.75, -2.3, 1],
        ['etagere', 4.1, -1.43, 1, 0.68, 'boites'],
        ['plante', 7.2, -4.3],
        ['lampe', 6, -2.6, 0, EMAIL]
      ],
      pieces: [[4, -5, 8, -1, 'bureau']],
      cloisons: [
        [4, -5, 4, -1, [-2.6, 1.5]],
        [4, -1, 8, -1, [5.5, 1.6]]
      ]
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
    FP.push([72.5, -3, 83.5, 6.4]);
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
    roof: '#5d5348',
    decor: [
      ['filet', -2.6, 1.65, 1, 1.5],
      ['cannes', 1.6, -2.6, 0],
      ['lit', -2.1, -2.6, 0, 0.8, '#5f7358'],
      ['caisse', 2.1, 0.4, 1, 0.6],
      ['table', 0.4, -2.2, 0, 0.9, 0.6],
      ['lanterne', 0.72, -2.32, 0, 0.78],
      ['tonneau', 2.1, 1.9]
    ]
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
  /* souterrain */
  // La pierre des couloirs est un seul maillage, éclairé d'avance autour des lampes : de vraies lumières, qu'on allume et qu'on
  // éteint, obligent la carte graphique à refaire tous ses programmes, et le jeu se fige. Les murs qui arrêtent sont des boîtes à part.
  {
    const q = 0.5,
      X0 = -32,
      Z0 = -17,
      NI = 36,
      NJ = 132,
      SOL = -3,
      PLAF = -0.36,
      MUR = 0.36,
      xi = i => X0 + i * q,
      zj = j => Z0 + j * q,
      prof = (i, j) => MC.dep(xi(i + 0.5), zj(j + 0.5)),
      on = (i, j) => prof(i, j) > 0,
      ciel = (i, j) => MC.FOSSES.some(([a, b, c, e]) => xi(i + 0.5) > a && xi(i + 0.5) < c && zj(j + 0.5) > b && zj(j + 0.5) < e),
      LAMPES = [
        [-23, -9],
        [-23, 0],
        [-23.5, 9.2],
        [-24, 17.5],
        [-29.5, 23],
        [-29.5, 31.5],
        [-29.5, 40]
      ],
      P = [],
      N = [],
      K = [],
      // la même chose pour les étais
      B = [[], [], []];
    // rectangle : coin, deux côtés vus de face, en n morceaux dans le sens du second ; plus clair et plus chaud près d'une lampe
    const pan = (o, a, h, n, col, [P_, N_, K_] = [P, N, K]) => {
      const c = C(col),
        nx = a[1] * h[2] - a[2] * h[1],
        ny = a[2] * h[0] - a[0] * h[2],
        nz = a[0] * h[1] - a[1] * h[0],
        l = hypot(nx, ny, nz);
      for (let k = 0; k < n; k++)
        for (const [s, t] of [
          [0, k],
          [1, k],
          [1, k + 1],
          [0, k],
          [1, k + 1],
          [0, k + 1]
        ]) {
          const x = o[0] + a[0] * s + (h[0] * t) / n,
            y = o[1] + a[1] * s + (h[1] * t) / n,
            z = o[2] + a[2] * s + (h[2] * t) / n;
          let e = 0;
          for (const [u, v] of LAMPES) e += 1 / (1 + (hypot(x - u, y + 0.5, z - v) / 1.7) ** 2);
          P_.push(x, y, z);
          N_.push(nx / l, ny / l, nz / l);
          K_.push(c.r * (0.7 + e * 3.4), c.g * (0.7 + e * 2.2), c.b * (0.7 + e * 0.95));
        }
    };
    for (let j = 0; j < NJ; j++)
      for (let i = 0; i < NI; i++) {
        if (!on(i, j) || ciel(i, j)) continue;
        const x = xi(i),
          z = zj(j),
          h = [0, PLAF - SOL + 0.1, 0],
          y = SOL - 0.1;
        pan([x, PLAF, z], [q, 0, 0], [0, 0, q], 1, '#8b8064');
        pan([x, SOL, z + q], [q, 0, 0], [0, 0, -q], 1, '#746a58');
        if (!on(i + 1, j)) pan([x + q, y, z], [0, 0, q], h, 4, '#a08e70');
        if (!on(i - 1, j)) pan([x, y, z + q], [0, 0, -q], h, 4, '#a08e70');
        if (!on(i, j + 1)) pan([x + q, y, z + q], [-q, 0, 0], h, 4, '#a08e70');
        if (!on(i, j - 1)) pan([x, y, z], [q, 0, 0], h, 4, '#a08e70');
      }
    // murs, d'un seul tenant tant qu'ils filent droit ; à ciel ouvert, ils dépassent du sol et se voient
    const mur = (x, z, w, l, fosse) => {
      const haut = fosse ? 0.95 : 0;
      box('pierre', x, (haut - 3.3) / 2, z, w, haut + 3.3, l, '#9c8a6c', {ghost: fosse ? 0 : 1});
      if (fosse) deco('stone', x, haut + 0.02, z, w + 0.1, 0.1, l + 0.1, '#cbbd9d');
    };
    const file = (n0, n1, plein, pose) => {
      for (let a = 0; a < n1; a++)
        for (const s of [-1, 1])
          for (let d = 0, t = null, k; d <= n0; d++) {
            const e = d < n0 && plein(d, a, s);
            if (t !== null && e !== k) {
              pose(t, d, a, s, k === 2);
              t = null;
            }
            if (e && t === null) [t, k] = [d, e];
          }
    };
    // 0 : pas de mur ; 1 : mur sous terre ; 2 : mur à ciel ouvert. En haut des marches, on entre
    const bord = (i, j, a, b) => (!on(i, j) || on(i + a, j + b) || (a + b > 0 && prof(i, j) < 0.25) ? 0 : ciel(i, j) ? 2 : 1);
    file(
      NJ,
      NI,
      (j, i, s) => bord(i, j, s, 0),
      (j0, j1, i, s, f) => mur(xi(s > 0 ? i + 1 : i) + (s * MUR) / 2, (zj(j0) + zj(j1)) / 2, MUR, zj(j1) - zj(j0), f)
    );
    file(
      NI,
      NJ,
      (i, j, s) => bord(i, j, 0, s),
      (i0, i1, j, s, f) => mur((xi(i0) + xi(i1)) / 2, zj(s > 0 ? j + 1 : j) + (s * MUR) / 2, xi(i1) - xi(i0), MUR, f)
    );
    // au-dessus de l'entrée des couloirs, un parapet
    for (const [x, z, w, l] of [
      [-21 - MUR / 2, -14, MUR, 3 + MUR * 2],
      [-29.5, 42.5 - MUR / 2, 3 + MUR * 2, MUR]
    ]) {
      box('pierre', x, 0.95 / 2 + PLAF / 2, z, w, 0.95 - PLAF, l, '#9c8a6c');
      deco('stone', x, 0.97, z, w + 0.1, 0.1, l + 0.1, '#cbbd9d');
    }
    // la voûte : elle porte quand on marche au-dessus, et déborde sur les murs pour que le soleil ne passe pas ; l'herbe la recouvre
    for (const [a, b, c, e] of [
      [-24.5 - MUR, -15.5 - MUR, -21, -12.5 + MUR],
      [-24.5 - MUR, -12.5, -21.5 + MUR, 6],
      [-26.5 - MUR, 6 - MUR, -20.5 + MUR, 12.5 + MUR],
      [-24.5 - MUR, 12.5, -21.5 + MUR, 19 + MUR],
      [-31 - MUR, 16 - MUR, -24.5, 19 + MUR],
      [-31 - MUR, 19, -28 + MUR, 42.5]
    ]) {
      const n = Math.ceil((e - b) / 6);
      for (let k = 0; k < n; k++)
        box('stone', (a + c) / 2, PLAF / 2, b + ((e - b) * (k + 0.5)) / n, c - a, -PLAF - 0.06, (e - b) / n, '#7f7a5c', {hard: 1});
    }
    // douze marches pleines à chaque bout
    for (let k = 0; k < 12; k++) {
      const t = ((k + 0.5) * 6.2) / 12,
        y = -(k + 0.5) * 0.25 - 0.5,
        c = k % 2 ? '#8f846e' : '#998d76';
      deco('stone', -15.5 - t, y, -14, 0.53, 1, 3, c);
      deco('stone', -29.5, y, 48 - t, 3, 1, 0.53, c);
    }
    // étais de bois et lampes
    const ampoule = new T.MeshBasicMaterial({color: C('#ffe6b0'), toneMapped: false});
    for (const [x, z] of LAMPES) {
      deco('steel', x, PLAF - 0.05, z, 0.34, 0.1, 0.34, '#4b4f50');
      const l = new T.Mesh(new T.BoxGeometry(0.24, 0.1, 0.24), ampoule);
      l.position.set(x, PLAF - 0.14, z);
      G.add(l);
    }
    const poutre = (x, y, z, w, h, l) => {
      const [a, b, c] = [x - w / 2, y - h / 2, z - l / 2],
        [d, e, f] = [x + w / 2, y + h / 2, z + l / 2],
        n = Math.ceil(h);
      pan([a, b, f], [w, 0, 0], [0, h, 0], n, '#7a5534', B);
      pan([d, b, c], [-w, 0, 0], [0, h, 0], n, '#7a5534', B);
      pan([d, b, f], [0, 0, -l], [0, h, 0], n, '#7a5534', B);
      pan([a, b, c], [0, 0, l], [0, h, 0], n, '#7a5534', B);
      pan([a, b, c], [w, 0, 0], [0, 0, l], 1, '#7a5534', B);
      pan([a, e, f], [w, 0, 0], [0, 0, -l], 1, '#7a5534', B);
    };
    for (const [x, z] of [
      [-23, -11],
      [-23, -4.5],
      [-23, 4.4],
      [-23, 14.2],
      [-29.5, 20.4],
      [-29.5, 27.2],
      [-29.5, 35.8]
    ]) {
      poutre(x, PLAF - 0.1, z, 3, 0.2, 0.22);
      for (const s of [-1, 1]) poutre(x + s * 1.42, (SOL + PLAF) / 2 - 0.1, z, 0.16, PLAF - SOL - 0.2, 0.18);
    }
    for (const [l, k] of [
      [[P, N, K], 'pierre'],
      [B, 'wood']
    ]) {
      const m = new T.Mesh(geom(...l), mat({vertexColors: true, abri: 1}, k));
      m.receiveShadow = true;
      G.add(m);
    }
    for (const [x, z] of [
      [-25.9, 6.7],
      [-25.9, 11.8],
      [-21.1, 11.8]
    ])
      crateV(x, z, 0.8, SOL);
    for (let k = 0; k < 4; k++) box('wood', -26.05, -2.5, 8 + k * 0.8, 0.8, 0.8, 0.7, '#6d4628');
  }
  graine(1107323330);
  /* murets, haies, puits, potagers, linge, voitures */
  const muret = (x0, z0, x1, z1, h = 1, m = 'pierre', c = '#d8c8a6', w = 0.45) => {
    const L = hypot(x1 - x0, z1 - z0),
      n = max(1, Math.round(L / 2)),
      y = atan2(-(z1 - z0), x1 - x0);
    if (m === 'pierre')
      for (const [x, z] of [
        [x0, z0],
        [x1, z1]
      ]) {
        if (vroad(x, z) < 0.6 || MC.dep(x, z)) continue;
        // un pilier à chaque bout ; il ne décale pas les tirages du village
        const suivant = seed,
          y0 = H(x, z);
        box(m, x, y0 + (h + 0.3) / 2, z, 0.56, h + 0.3, 0.56, c, {yaw: y});
        seed = suivant;
        deco('stone', x, y0 + h + 0.34, z, 0.72, 0.1, 0.72, '#cbbd9d', y);
        deco('stone', x, y0 + h + 0.43, z, 0.46, 0.1, 0.46, '#d8ccb0', y);
      }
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
      if (vroad(x, z) < 1.2 || dansFP(x, z, 0.6)) continue;
      haies.push([x, z, h]);
    }
  };
  // cimetière et presbytère
  muret(-13.6, -37.2, -19.4, -37.2);
  muret(-19.4, -37.2, -19.4, -31.5);
  muret(-19.4, -28.5, -19.4, -21.4);
  muret(-19.4, -21.4, -16.4, -21.4);
  muret(-31, -36.4, -21.5, -36.4);
  // jardins de l'ouest
  muret(-50.5, -21, -50.5, -28);
  muret(-50.5, -28, -41, -28);
  muret(-38.5, -28, -32.8, -28);
  muret(-39.5, 4.5, -39.5, 13.8);
  muret(-39.5, 13.8, -32.5, 13.8);
  // cour derrière la boulangerie et la grand-rue
  muret(-19.6, 4.6, -19.6, 8.8, 0.95);
  muret(-19.6, 11.4, -19.6, 18.4, 0.95);
  muret(-19.6, 20.6, -19.6, 27, 0.95);
  muret(-19.6, 29.6, -19.6, 38.4, 0.95);
  muret(-19.6, 38.4, -12.5, 38.4, 0.95);
  // cour de l'école
  muret(12.4, -40.8, 21.8, -40.8, 1.1);
  muret(21.8, -40.8, 21.8, -34, 1.1);
  muret(21.8, -31, 21.8, -26.6, 1.1);
  muret(12.4, -26.6, 18.6, -26.6, 1.1);
  // jardins de l'est
  muret(24.4, -27.2, 36.4, -27.2, 1);
  muret(36.4, -27.2, 36.4, -18.6, 1);
  muret(39, -22.4, 49, -22.4, 1);
  muret(49.2, -22.4, 49.2, -13.5, 1);
  muret(15.2, 9.6, 15.2, 13, 1);
  muret(15.2, 15.6, 15.2, 20.6, 1);
  muret(17.8, 21, 24, 20, 1);
  muret(26.6, 19.6, 29.6, 19.2, 1);
  muret(29.6, 9.6, 29.6, 16.6, 1);
  muret(32, 18.8, 38, 17.8, 1);
  muret(42.2, 10.6, 42.2, 16.6, 1);
  muret(44.6, 16, 50, 14.4, 1);
  muret(18, 35.9, 30.4, 35.9, 1);
  muret(16.2, 28.6, 16.2, 37, 1);
  muret(39, -45, 60, -45, 1);
  muret(30.5, -65, 38.5, -86, 1.1);
  muret(-84, -56, -78, -49, 0.9);
  muret(-60, -50, -55, -58, 0.9);
  // au bord des routes, loin des maisons, et les restes d'une ferme dans le champ du sud ; ils ne décalent pas les tirages du village
  {
    const suivant = seed;
    for (const [x0, z0, x1, z1] of [
      [5.6, 62, 4.9, 72],
      [-7.4, 78.5, -7.9, 88],
      [-64, -13, -73, -13.6],
      [-5.8, -58, -6, -67],
      [89, -9.4, 98, -10]
    ]) {
      muret(x0, z0, x1, z1, 1);
      FP.push([min(x0, x1) - 0.3, min(z0, z1) - 0.3, max(x0, x1) + 0.3, max(z0, z1) + 0.3]);
    }
    muret(24, 74, 32.5, 74, 1.9, 'pierre', '#cdbd9b', 0.5);
    muret(24, 74, 24, 78, 1.9, 'pierre', '#cdbd9b', 0.5);
    muret(24, 80.4, 24, 84, 1.2, 'pierre', '#cdbd9b', 0.5);
    muret(32.5, 77, 32.5, 84, 1.1, 'pierre', '#cdbd9b', 0.5);
    seed = suivant;
    FP.push([23.4, 73.4, 33.1, 84.6]);
    for (const [x, z, s] of [
      [25.4, 79.2, 0.42],
      [26, 79.7, 0.26],
      [31.4, 75.9, 0.38],
      [30.9, 75.2, 0.24],
      [28.2, 84.4, 0.4],
      [27.4, 84, 0.24]
    ])
      boule(x, H(x, z) + s * 0.3, z, s * 1.25, s * 0.8, s, '#cbbd9c');
  }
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
  for (const [x, z] of [
    [-16.4, 27.2],
    [27.4, 34.3]
  ]) {
    for (const s of [-1, 1]) deco('wood', x + s * 2.4, 1, z, 0.1, 2, 0.1, '#6b4a2c');
    deco('steel', x, 1.92, z, 4.8, 0.02, 0.02, '#ddd');
    for (let k = 0; k < 5; k++)
      deco('wood', x - 1.7 + k * 0.85, 1.5, z, 0.62, 0.8, 0.02, pick(['#e8e2d2', '#b8c4cc', '#c98a7a', '#e8e2d2']));
  }
  // les étals du marchand (795-marchand.js) : la place, le moulin, la ferme, le chemin du lac, la route de l'est
  MC.etals = [];
  {
    const b = {x: 0, z: 0, L: 0, D: 0, all: []},
      I = new Interieur(b);
    for (const [x, z, q] of [
      [7.5, -11, 2],
      [-57.6, -17, 3],
      [33, -55, 2],
      [-20, 42.4, 0],
      [60, 3.8, 2]
    ]) {
      const y = H(x, z),
        a = (q * PI) / 2,
        en = d => [x + d * sin(a), z + d * cos(a)],
        [vx, vz] = en(-0.35),
        [ax, az] = en(1.45);
      I.meubleA(y - 0.02, 'marchand', x, z, q);
      // x, z : l'étal ; vx, vz : le marchand, qui regarde vers yaw ; ax, az : là où l'on se met pour acheter
      MC.etals.push({x, z, y, vx, vz, ax, az, yaw: a + PI});
      FP.push([x - 2.4, z - 2.4, x + 2.4, z + 2.4]);
    }
    I.fin(G);
    b.toujours = 1;
    dehors.push(b);
  }
  // la place et les cours : étals, terrasse du café, bancs, lavoir, bûchers
  {
    const b = {x: 0, z: 0, L: 0, D: 0, all: []},
      I = new Interieur(b);
    for (const q of [
      // la place
      ['monument', 4.6, -24.2],
      ['marche', 0.9, -21, 1, '#4f7a5c', 3],
      ['marche', 8.6, -20.4, 3, '#c9803a', 0],
      ['parasol', 11, -18.6],
      ['gueridon', 11, -18.6],
      ['chaise', 11, -19.4],
      ['chaise', 11, -17.8, 2],
      ['parasol', 11, -12.6, 0, '#4f7a5c'],
      ['gueridon', 11, -12.6],
      ['chaise', 11, -13.4],
      ['chaise', 11, -11.8, 2],
      ['banc', 2.6, -14.4, 1, 1.6],
      ['banc', 7.4, -27.1, 0, 1.6],
      ['banc', -5.4, -14.5, 1, 1.6],
      ['caisse', 13.4, -9, 0, 0.7, 1],
      ['lavoir', -44, 1.2, 0],
      ['bucher', -12, -49.12, 2, 2.4],
      // derrière les maisons de l'ouest : le potager du premier, la tonnelle du second
      ['potager', -45.2, -25.2, 0, 3],
      ['tournesols', -45.2, -27.5, 0, 9],
      ['cabanon', -49.1, -26.4, 1],
      ['dalles', -40.6, -23.6, 0, 5.4],
      ['brouette', -42.2, -22.8, 0],
      ['cloture', -37.3, -25.6, 1, 4.2],
      ['tonnelle', -34, -25.2],
      ['table', -34, -25.2, 0, 1.7, 0.8],
      ['banc', -34, -26, 0, 1.6],
      ['banc', -34, -24.4, 0, 1.6],
      // au sud de la route : ruches et légumes
      ['potager', -36.6, 8.9, 0, 3],
      ['ruches', -37.6, 12.9, 2],
      ['epouvantail', -33.6, 9],
      ['dalles', -31, 8.4, 0, 6.8],
      ['cloture', -29.4, 13.8, 0, 3],
      ['bucher', -27.88, 0, 1, 2],
      // cour de la boulangerie et jardins de la grand-rue
      ['cabanon', -18.4, 6.5, 1, '#7d6a52'],
      ['tonneau', -14, 5.2],
      ['tonneau', -13.2, 5],
      ['potager', -16.5, 13, 0, 3, 4],
      ['arrosoir', -14.1, 11.2],
      ['cloture', -17.6, 17.2, 0, 3.6],
      ['poulailler', -17.3, 22.4],
      ['cloture', -17.7, 30.3, 0, 3.4],
      ['potager', -16.3, 35.6, 0, 3, 4],
      ['compost', -18.6, 32, 0],
      ['tournesols', -14.4, 38, 2, 6],
      // cour de l'école
      ['preau', 17.4, -40.4, 0, 5.6],
      ['balancoire', 17.6, -34.8, 0],
      ['marelle', 15.6, -30.8, 1],
      ['banc', 14.4, -27.4, 2, 1.8],
      // derrière le café, la gendarmerie et la maison d'à côté
      ['tonneau', 22.4, -19.2],
      ['tonneau', 22.4, -18.4],
      ['caisse', 23.4, -20.6, 0, 0.8, 2],
      ['preau', 31.4, -26.8, 0, 5.4],
      ['cabanon', 25.9, -25.8, 0, '#6f7f86', '#5d6a72'],
      ['potager', 44.6, -20.2, 0, 3],
      ['bucher', 48.7, -18.6, 3, 2.2],
      ['brouette', 40.4, -20.2, 0],
      // jardins de l'est
      ['bucher', 24.6, 9.12, 0, 2.4],
      ['caisse', 13.4, 9.1, 0, 0.8, 2],
      ['potager', 19.6, 14.6, 0, 3],
      ['tonnelle', 24.6, 13.6],
      ['table', 24.6, 13.6, 0, 1.8, 0.85],
      ['banc', 24.6, 14.4, 0, 1.8],
      ['banc', 24.6, 12.8, 0, 1.8],
      ['serre', 27.4, 17.1, 0, 3.2],
      ['ruches', 17.6, 19.2, 0, 2],
      ['dalles', 34, 13.4, 0, 5],
      ['potager', 38.6, 14.2, 0, 3],
      ['poulailler', 31.6, 14.6, 1],
      ['tonnelle', 49, 12.4, 0, 3.4],
      ['table', 49, 12.4, 0, 2, 0.9],
      ['banc', 49, 11.6, 0, 2],
      ['banc', 49, 13.2, 0, 2],
      ['balancoire', 53.4, 13, 1],
      ['cloture', 55.4, 12, 1, 5.4],
      // chemin de derrière et forge
      ['sacs', 32.4, 21, 2, 3],
      ['foin', 43.9, 27, 1, 2],
      ['foin', 43.9, 24.8, 1, 1],
      ['tournesols', 21, 35.3, 2, 8],
      ['potager', 21.6, 38.6, 0, 3],
      ['epouvantail', 24.8, 38.6],
      ['cabanon', 28.2, 38.4, 0],
      // la ferme
      ['abreuvoir', 65.4, -66.4, 1, 2.6],
      ['poulailler', 59.4, -52.6, 1],
      ['cloture', 61.4, -48.2, 1, 5.6],
      ['brouette', 63.6, -72.4, 1],
      ['foin', 66, -78, 1, 2],
      ['charrette', 38.3, -74.6, 0.9, 1],
      ['sacs', 40, -69.6, 1, 3]
    ])
      I.meuble(0, ...q);
    // rien ne pousse dedans, aucun arbre dessus
    for (const [x, z, u, w] of [
      [4.6, -24.2, 3.2, 3.2],
      [0.9, -21, 0.7, 1.4],
      [8.6, -20.4, 0.7, 1.4],
      [11, -18.6, 1, 1.4],
      [11, -12.6, 1, 1.4],
      [-44, 1.2, 2.8, 2],
      [-45.2, -25.2, 2.4, 2.4],
      [-49.1, -26.4, 1.2, 1.4],
      [-34, -25.2, 1.8, 1.6],
      [-36.6, 8.9, 2.4, 2.2],
      [-37.6, 12.9, 1.5, 0.6],
      [-18.4, 6.5, 1.2, 1.4],
      [-16.5, 13, 2.2, 2.2],
      [-17.3, 22.4, 1.9, 0.9],
      [-16.3, 35.6, 2.2, 2.2],
      [17.4, -39, 3.1, 1.6],
      [17.6, -34.8, 1.9, 1],
      [15.6, -30.8, 2.2, 0.9],
      [31.4, -25.4, 3, 1.6],
      [25.9, -25.8, 1.4, 1.2],
      [44.6, -20.2, 2.4, 2.2],
      [19.6, 14.6, 2.4, 2.2],
      [24.6, 13.6, 1.8, 1.6],
      [27.4, 17.1, 1.6, 2],
      [38.6, 14.2, 2.4, 2.2],
      [31.6, 14.6, 0.9, 2],
      [49, 12.4, 2, 1.6],
      [53.4, 13, 1, 1.9],
      [21.6, 38.6, 2.4, 2.2],
      [28.2, 38.4, 1.4, 1.2],
      [59.4, -52.6, 0.9, 2],
      [65.4, -66.4, 0.7, 1.7],
      [38.3, -74.6, 1.4, 2.4],
      // le coin de jardin derrière la cabane, où le blé poussait
      [-45.8, -24.5, 4.6, 3.4]
    ])
      FP.push([x - u, z - w, x + u, z + w]);
    // au large : de quoi s'abriter le long des routes et dans les champs
    for (const [nom, x, z, q, ...o] of [
      ['calvaire', -5.4, 47.6, 0.1],
      ['charrette', 8.2, 84, 0.35],
      ['meule', 15.6, 66.5],
      ['meule', -16.5, 77],
      ['meule', 18.4, 97],
      ['grumes', -9.2, 68.5, 0.9],
      ['grumes', 62.4, -30.5, 0.35],
      ['grumes', -71, -3.3, 0.05],
      ['charrette', -84.5, -12.2, 0.1, 0],
      ['meule', -102, -14],
      ['meule', 101.5, 9.6],
      ['charrette', 90.6, 2.6, 0.25],
      ['meule', -58, -43.5],
      ['meule', -33, -92]
    ]) {
      const l = nom === 'meule' || nom === 'calvaire' ? 1.6 : 2.5;
      I.meubleA(H(x, z) - (nom === 'calvaire' ? 0.04 : 0.08), nom, x, z, q, ...o);
      FP.push([x - l, z - l, x + l, z + l]);
    }
    I.fin(G);
    b.toujours = 1;
    dehors.push(b);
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
  vcar(33.6, -5.7, -0.1, '#557a99');
  vcar(-1.4, 20.4, 1.5, '#d3c7a9');
  vcar(73.6, -17.4, 1.57, '#8fa3ad');
  vcar(-26, -9.2, -0.08, '#7d8a5c');
  vcar(68.5, -4, 0.9, '#b8924c');
  vcar(83.5, -8, 1.7, '#6d9088');
  vcar(1.2, -88, 1.2, '#4a4038');
  vcar(-1.8, -91.5, 0.4, '#6a6f70');
  vcar(56, -64, -0.6, '#74835a');
  for (let i = 0; i < 4; i++)
    box('stone', -4.5 + i * 2.5, 0.45 + H(-4 + i * 2.5, -94), -94 + (i % 2) * 0.4, 2.2, 0.9, 0.6, '#b0aa9a', {yaw: rr(-0.2, 0.2)});
  bags(-2, -86, 0.1, 5);
  bags(14.6, -5.6, 0.1, 4);
  bags(-5.6, -9.6, 0.2, 4);
  bags(42, -0.6, 0, 4);
  bags(3.4, 9.6, PI / 2, 3);
  for (const [x, z, s] of [
    [-13.7, 17.1, 0.9],
    [-13.9, 29.1, 1],
    [39, -17.1, 1.1],
    [40.5, -46.8, 1],
    [31.6, 30.6, 1]
  ])
    crateV(x, z, s, H(x, z));
  for (const [x, z] of [
    [2.9, -27.4],
    [-5.6, -5.4],
    [4.1, 10.4],
    [38.3, -6.9],
    [-26.6, -5],
    [15, -0.9]
  ]) {
    box('steel', x, 2.1, z, 0.12, 4.2, 0.12, '#2f3634');
    deco('steel', x, 4.3, z, 0.34, 0.42, 0.34, '#e9dcb4');
    deco('steel', x, 4.58, z, 0.46, 0.1, 0.46, '#2f3634');
    FEUX.push({x, y: 4.3, z, sorte: 'rue'});
  }
  // lanternes accrochées aux murs de la ferme, du garage et de la cabane, et au bout du ponton
  for (const [x, y, z, dx, dz] of [
    [56.6, 2.75, -68.98, 0, 1],
    [45.4, 2.75, -68.98, 0, 1],
    [68.98, 2.75, -74.6, -1, 0],
    [71.2, 2.6, -11.98, 0, 1],
    [80.8, 2.6, -11.98, 0, 1],
    [-40.52, 2.45, 58.6, -1, 0]
  ]) {
    deco('steel', x + dx * 0.1, y + 0.2, z + dz * 0.1, 0.05 + abs(dx) * 0.2, 0.05, 0.05 + abs(dz) * 0.2, '#2f3634');
    deco('steel', x + dx * 0.2, y, z + dz * 0.2, 0.17, 0.26, 0.17, '#ffdc7a');
    deco('steel', x + dx * 0.2, y + 0.15, z + dz * 0.2, 0.24, 0.05, 0.24, '#2f3634');
    FEUX.push({x: x + dx * 0.24, y, z: z + dz * 0.24, sorte: 'mur'});
  }
  deco('steel', -55.6, 0.62, 60.95, 0.16, 0.24, 0.16, '#ffdc7a');
  FEUX.push({x: -55.6, y: 0.62, z: 60.95, sorte: 'mur'});
  deco('steel', 78, 3.5, 2.6, 1.6, 0.06, 0.3, '#ffdc7a');
  FEUX.push({x: 78, y: 3.46, z: 2.6, sorte: 'auvent'});
  /* sol */
  {
    const n = MC.N - 1,
      sols = [],
      rogne = [],
      BORD = 118, // la carte s'arrête à 112 m ; au-delà, des collines qu'on ne voit que de loin
      k = new T.Color(),
      cG = C('#74b94e'),
      cG2 = C('#9cc455'),
      cD = C('#e0b478'),
      cS = C('#d9a540'),
      cM = C('#c9a468'),
      // couleur de l'herbe, du chaume, du sable ou de la cour de ferme, rangée dans k
      teinte = (x, z, w) => {
        k.copy(cG).lerp(cG2, smooth(0.3, 0.7, vn(x * 0.07, z * 0.07)));
        k.lerp(cS, w);
        if (MC.lac(x, z) < 1.02) k.copy(cM);
        if (x > 31 && x < 92 && z > -86 && z < -44) k.lerp(cD, 0.55 * smooth(0.3, 0.6, vn(x * 0.12, z * 0.12)));
      };
    for (const pas of [1, 5]) {
      const g = new T.PlaneGeometry(n, n, n / pas, n / pas);
      g.rotateX(-PI / 2);
      const p = g.attributes.position,
        c = new Float32Array(p.count * 3);
      if (pas === 1) MC.B = new Float32Array(p.count); // où pousse le blé, au mètre ; sert aussi au champ
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          z = p.getZ(i);
        p.setY(i, pas === 1 ? MC.G[i] : MC.base(x, z) - (max(abs(x), abs(z)) < BORD + 3 ? 0.25 : 0));
        const w = ble(x, z);
        if (pas === 1) MC.B[i] = w;
        teinte(x, z, w);
        c.set([k.r, k.g, k.b], i * 3);
      }
      g.setAttribute('color', new T.BufferAttribute(c, 3));
      g.computeVertexNormals();
      const ix = g.index.array,
        pa = p.array,
        o = [];
      for (let i = 0; i < ix.length; i += 3) {
        const t = [ix[i], ix[i + 1], ix[i + 2]].map(k => [pa[k * 3], pa[k * 3 + 2]]),
          x = t.map(k => k[0]),
          z = t.map(k => k[1]),
          r = max(...x.map(abs), ...z.map(abs));
        if (r > BORD !== pas > 1) continue;
        // les escaliers du souterrain percent le sol : le triangle est rogné au ras de leurs murs
        if (MC.FOSSES.some(([a, b, c, e]) => max(...x) > a && min(...x) < c && max(...z) > b && min(...z) < e)) rogne.push(t);
        else o.push(ix[i], ix[i + 1], ix[i + 2]);
      }
      g.setIndex(o);
      sols.push(g);
    }
    // carte de distances : route, place, lac, blé
    const n2 = 480,
      d = new Uint8Array(n2 * n2 * 4),
      e8 = (v, a, b) => Math.round(clamp((v - a) / (b - a), 0, 1) * 255);
    for (let j = 0; j < n2; j++)
      for (let i = 0; i < n2; i++) {
        const x = ((i + 0.5) / n2) * 240 - 120,
          z = ((j + 0.5) / n2) * 240 - 120,
          o = (j * n2 + i) * 4;
        d[o] = e8(vroad(x, z), -2, 2);
        // les pavés : la place, le tour du monument, l'aire de la station
        d[o + 1] = e8(
          min(hypot((x + 1) * 0.8, z + 15) - 10.5, hypot(x - 4.6, z + 24.2) - 3.3, max(abs(x - 78) - 5.4, abs(z - 1.7) - 4.6)),
          -2,
          2
        );
        d[o + 2] = e8(MC.lac(x, z), 0.8, 1.2);
        d[o + 3] = e8(ble(x, z), 0, 1);
      }
    const st_ = new T.DataTexture(d, n2, n2, T.RGBAFormat);
    st_.magFilter = st_.minFilter = T.LinearFilter;
    st_.needsUpdate = true;
    MC.sm = {value: st_};
    const ms = mat({vertexColors: true, sol: MC.sm}, 'sol');
    for (const [k, g] of sols.entries())
      for (const c of decoupe(g, k ? 120 : 42)) {
        const m = new T.Mesh(c, ms);
        m.receiveShadow = true;
        G.add(m);
      }
    // le sol autour des escaliers : chaque triangle, moins le trou
    {
      const P = [],
        N = [],
        K = [],
        // la part d'un polygone où s · (coordonnée − v) est positif
        part = (p, axe, v, s) =>
          p.flatMap((a, i) => {
            const b = p[(i + 1) % p.length],
              da = s * (a[axe] - v),
              db = s * (b[axe] - v),
              r = da >= 0 ? [a] : [];
            if (da * db < 0) r.push([0, 1].map(k => lerp(a[k], b[k], da / (da - db))));
            return r;
          });
      for (const t of rogne) {
        let l = [t];
        for (const [a, b, c, e] of MC.FOSSES)
          l = l.flatMap(p => {
            const entre = part(part(p, 0, a, 1), 0, c, -1);
            return [part(p, 0, a, -1), part(p, 0, c, 1), part(entre, 1, b, -1), part(entre, 1, e, 1)].filter(q => q.length > 2);
          });
        for (const p of l)
          for (let i = 2; i < p.length; i++)
            for (const [x, z] of [p[0], p[i - 1], p[i]]) {
              teinte(x, z, ble(x, z));
              P.push(x, 0, z);
              N.push(0, 1, 0);
              K.push(k.r, k.g, k.b);
            }
      }
      const m = new T.Mesh(geom(P, N, K), ms);
      m.receiveShadow = true;
      G.add(m);
    }
    // galets au bord des chemins
    for (let i = 0; i < 2600; i++) {
      const x = hz(i, 1) * 200 - 100,
        z = hz(i, 2) * 200 - 100,
        v = vroad(x, z);
      if (v < 0.15 || v > 1 || ble(x, z) > 0.1 || MC.dep(x, z) || dansFP(x, z, 0.3)) continue;
      const s = 0.09 + hz(i, 3) * 0.13;
      boule(x, H(x, z) + s * 0.2, z, s * 1.3, s * 0.75, s, ['#e9dcc0', '#d2c3a3', '#c4b8a6'][i % 3]);
    }
  }
  // sommes-nous à moins de m mètres d'une emprise au sol (maison, voiture, potager) ?
  function dansFP(x, z, m) {
    if (fp_.length !== FP.length * 4) {
      fp_.length = 0;
      for (const r of FP) fp_.push(...r);
    }
    for (let i = 0; i < fp_.length; i += 4)
      if (x > fp_[i] - m && x < fp_[i + 2] + m && z > fp_[i + 1] - m && z < fp_[i + 3] + m) return true;
    return false;
  }
  function ble(x, z) {
    // 1 dans le champ, 0 ailleurs
    let m = smooth(1, 1.07, hypot((x - 8) / 61, (z + 2) / 45) + (vn(x * 0.06 + 2, z * 0.06) - 0.5) * 0.14);
    if (!m) return 0;
    m *= smooth(0, 2, max(30 - x, x - 93, -89 - z, z + 41));
    m *= smooth(0, 2, max(59 - x, x - 94, -31 - z, z - 13));
    m *= smooth(19, 22, hypot(x + 70, z + 65));
    m *= smooth(1.16, 1.24, MC.lac(x, z));
    m *= smooth(0, 3, max(43 - x, 52 - z) + (vn(x * 0.1, z * 0.1) - 0.5) * 8);
    m *= smooth(0, 1.5, max(-47 - x, x + 27, 38 - z, z - 65));
    if (!m || dansFP(x, z, 1)) return 0;
    const e = max(abs(x), abs(z));
    if (e > 106) m *= smooth(0.44, 0.47, lerp(0.6, vn(x * 0.031 + 7, z * 0.031 + 2), smooth(106, 114, e)));
    return m && m * smooth(0.9, 2.2, vroad(x, z));
  }
  /* arbres : leur place et leur tronc ; le feuillage est dans 466-arbres.js */
  graine(1669514186);
  {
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
    // deux listes : chênes et arbres ronds, puis peupliers
    const L = [[], []],
      put = (k, x, z, s) => {
        if (
          vroad(x, z) < 1.4 ||
          MC.lac(x, z) < 1.08 ||
          MC.dep(x, z) ||
          dansFP(x, z, 1.6) ||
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
      [-17, -52],
      [60, -40],
      [92, -60],
      // tilleuls de la place et de l'école
      [10.6, -24.6],
      [-4.9, -25.6],
      [17, -33],
      // vergers
      [-24.6, 22],
      [-25, 27],
      [-24.6, 32],
      [-34, 21],
      [33, 13.4],
      [40.4, 13],
      [52.6, 19.6],
      [47, 22],
      [28, -24],
      [-48, -23.6],
      [-28, 9.6]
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
    [tk(4.4, 0.13, 0.27), tk(7, 0.05, 0.2)].forEach((g, k) => {
      const l = L[k],
        a = new T.InstancedMesh(g, bark, l.length);
      l.forEach(([x, z, s], i) => {
        _o.position.set(x, H(x, z) - 0.1, z);
        _o.rotation.set(0, R() * 6.28, 0);
        _o.scale.set(s, s * rr(0.9, 1.12), s);
        _o.updateMatrix();
        a.setMatrixAt(i, _o.matrix);
      });
      a.castShadow = a.receiveShadow = true;
      a.frustumCulled = false;
      G.add(a);
    });
    for (const [x, z, h] of haies) box('bag', x, H(x, z) + h * 0.42, z, 1.05, h * 0.84, 1.05, '#000', {ghost: 1});
    MC.haies = haies;
    MC.tr = L;
  }
  for (const {sorte, P, N, K, liens} of TOITS.values()) {
    const g = geom(P, N, K),
      m = new T.Mesh(
        g,
        sorte === 'uni'
          ? meubleM
          : TOITM[sorte] || (TOITM[sorte] = mat({vertexColors: true, roughness: BM[sorte]?.roughness ?? 0.9}, sorte))
      );
    m.castShadow = m.receiveShadow = true;
    G.add(m);
    for (const [b, a, n] of liens) b.toits.push({g, a, n});
  }
  graine(361009558);
  finish();
  montePortes(G);
  finishBarrels();
  for (const b of blds)
    for (const e of b.all)
      if (e.kill) {
        e.on = false;
        e.never = 1;
        place(e);
      }
  // ornements des maisons : un seul objet à dessiner par matière
  const poserDeco = (im, a, i) => {
    a.im = im;
    a.i = i;
    poseDeco(a, 1);
    im.setColorAt(i, a[6]);
  };
  MC.vis = Object.values(vis).flat();
  for (const k in vis) for (const im of paquets(vis[k], 1e4, new T.BoxGeometry(1, 1, 1), BM[k], poserDeco)) G.add(im);
  {
    // galets, fleurs, pots : par paquets de 30 m, avec une ombre seulement s'ils sont assez gros
    const g = new T.SphereGeometry(1, 8, 5),
      m = mat({}, 'uni');
    for (const gros of [true, false])
      for (const im of paquets(
        BO.filter(a => max(a[3], a[4]) > 0.13 === gros),
        30,
        g,
        m,
        poserDeco
      )) {
        im.castShadow = gros;
        G.add(im);
      }
  }
  {
    const im = new T.InstancedMesh(
      carGeo,
      brut(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.5, metalness: 0.2, envMapIntensity: 0.8})),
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
      s.uniforms.nt = gNuit.nt;
      s.vertexShader =
        'varying vec3 wP;\n' +
        s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nwP=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader =
        'uniform float tt,nt;uniform sampler2D gr,sm;varying vec3 wP;\nfloat wv(vec2 p){return texture2D(gr,p*.05+tt*.009).r+texture2D(gr,p*.13-tt*vec2(.013,.007)).r*.5+texture2D(gr,p*.31+tt*vec2(-.02,.017)).r*.22;}\n' +
        s.fragmentShader
          .replace(
            '#include <map_fragment>',
            'diffuseColor.rgb*=mix(vec3(1.),vec3(.30,.46,.72),nt);diffuseColor.a=mix(diffuseColor.a,.95,nt);{float l=texture2D(sm,(wP.xz+120.)/240.).b*.4+.8,n=texture2D(gr,wP.xz*.06+tt*.004).r-.5,m=l+n*.03+sin(tt*.8+wP.x*.25+wP.z*.2)*.006,a=max(fwidth(m),.001);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.22,.78,.8),vec3(.10,.30,.42),nt),smoothstep(.8,.95,l)*.75);float ec=(1.-smoothstep(-a,a,abs(m-.952)-.009))+(1.-smoothstep(-a,a,abs(m-.915)-.0035))*.7;float r_=texture2D(gr,wP.xz*.035-tt*.006).r;ec+=(1.-smoothstep(0.,.012,abs(r_-.6)-.006))*.3*(1.-smoothstep(20.,55.,length(vViewPosition)));diffuseColor=mix(diffuseColor,vec4(1.,1.,1.,.95),clamp(ec,0.,1.)*.85);}'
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
      if (l < 0.93 || l > 1.07 || (abs(z - 60) < 2 && x > -58) || dansFP(x, z, 0.4)) continue;
      rs.push([x, z]);
    }
    // une touffe : quatre tiges, trois épis bruns, des feuilles ; de loin, des tiges et des épis à trois pans
    const touffe = loin => {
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
        k.add(new T.CylinderGeometry(0.009, 0.016, h, loin ? 3 : 4, 1, true), 'x', x, h / 2, z, t, 0, t, v);
        if (i < 3)
          k.add(
            loin
              ? new T.CylinderGeometry(0.03, 0.03, 0.2, 3, 1, true)
              : new T.LatheGeometry(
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
      return k.geo(k.m.get('x'));
    };
    const mr = (() => {
      const m = new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide});
      m.onBeforeCompile = s => {
        s.vertexShader = s.vertexShader.replace(
          '#include <begin_vertex>',
          'vec3 transformed=position;float dc_=distance(instanceMatrix[3].xz,cm.xz);transformed.y*=mix(.35,1.,smoothstep(.8,2.4,dc_));transformed.xz*=smoothstep(.5,2.,dc_);'
        );
        s.vertexShader =
          'uniform vec3 cm;varying vec3 wP;\n' +
          s.vertexShader.replace(
            '#include <fog_vertex>',
            '#include <fog_vertex>\nwP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;'
          );
        Object.assign(s.uniforms, gNuit, {cm: MC.U.cm});
        s.fragmentShader =
          'varying vec3 wP;\n' +
          LUEUR +
          s.fragmentShader
            .replace('#include <dithering_fragment>', 'gl_FragColor.a=0.;')
            .replace('#include <emissivemap_fragment>', ECLAT('wP', 'vec3(0.,1.,0.)'));
      };
      m.customProgramCacheKey = () => 'roseau';
      return m;
    })();
    new Lot(
      MC,
      mr,
      [
        {geo: touffe(false), max: 32, ombre: false},
        {geo: touffe(true), max: 95, ombre: false}
      ],
      rs.map(([x, z]) => {
        const s = rr(0.8, 1.4);
        return [x, H(x, z), z, s, s, s, R() * 6];
      })
    );
  }
  /* champ : tiges autour de la caméra, nappe au loin */
  graine(8612250);
  {
    const N = MC.N,
      D = new Float32Array(N * N * 4);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const x = i + MC.O,
          z = j + MC.O,
          o = (j * N + i) * 4,
          w = MC.B[j * N + i];
        D[o] = w;
        D[o + 1] = MC.G[j * N + i];
        let g = w > 0 || vroad(x, z) < 0.5 || MC.lac(x, z) < 1.03 ? 0 : smooth(0.25, 0.55, vn(x * 0.13 + 5, z * 0.13));
        if (g && dansFP(x, z, 0.6)) g = 0;
        if (hypot((x + 1) * 0.8, z + 15) < 11) g = 0;
        for (const [a, b, c, d] of MC.FOSSES) if (x > a - 1.2 && x < c + 1.2 && z > b - 1.2 && z < d + 1.2) g = 0;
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
      // normales verticales : l'herbe prend la lumière du sol
      debout = P => P.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      // R_ : portée ; ch : 0 blé, 1 herbe et fleurs ; amp : souplesse au vent ; ou : où se trouve la touffe
      vegetal = (R_, ch, amp, ou) => {
        const m = new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide});
        m.customProgramCacheKey = () => 'champ' + ch + amp;
        m.onBeforeCompile = s => {
          Object.assign(s.uniforms, U, gNuit);
          s.vertexShader =
            HD +
            'varying float hh_;varying vec3 wP;\n' +
            s.vertexShader
              .replace('#include <begin_vertex>', 'vec3 transformed=position;hh_=position.y;')
              .replace(
                '#include <project_vertex>',
                `vec4 ip=instanceMatrix*vec4(transformed,1.);vec2 c_=instanceMatrix[3].xz;vec2 ce=${ou};vec4 q_=bl_(ce);float k_=${ch === 0 ? 'step(.5,q_.r)' : 'q_.b*step(q_.r,.02)'};float d_=distance(ce,cm.xz);k_*=1.-smoothstep(${(R_ * 0.8).toFixed(1)},${(R_ * 0.98).toFixed(1)},d_)${ch === 0 ? '*.35' : ''};
   ip.xz=c_+(ip.xz-c_)*smoothstep(.15,1.5,d_);k_*=smoothstep(.1,.8,d_)*.5+.5;vec3 wp=vec3(ip.xyz);wp.xz+=ce-c_;wp.y=q_.g+ip.y*k_;float b_=wi_(ce)*${amp}+sin(tt*2.3+ce.x*1.3+ce.y*.7)*${(amp * 0.18).toFixed(3)};wp.xz+=vec2(.85,.5)*b_*pow(max(ip.y,0.),1.6);for(int i=0;i<8;i++){vec2 e=wp.xz-ps[i].xz;float l=length(e);if(abs(ps[i].y-q_.g)<1.5&&l<.8)wp.xz+=e/max(l,.05)*(.8-l)*min(ip.y,1.)*.9;}if(k_<.02)wp=vec3(0.,-999.,0.);
   vec4 mvPosition=viewMatrix*vec4(wp,1.);gl_Position=projectionMatrix*mvPosition;`
              )
              .replace('#include <worldpos_vertex>', 'vec4 worldPosition=vec4(wp,1.);wP=wp;')
              .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);');
          s.fragmentShader =
            'varying float hh_;varying vec3 wP;\n' +
            LUEUR +
            s.fragmentShader
              .replace('#include <emissivemap_fragment>', ECLAT('wP', 'vec3(0.,1.,0.)'))
              .replace(
                '#include <normal_fragment_begin>',
                'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;'
              )
              .replace(
                '#include <color_fragment>',
                `#include <color_fragment>\ndiffuseColor.rgb*=.5+.6*smoothstep(0.,.9,hh_);${ch === 0 ? PALE : ''}`
              )
              .replace('#include <dithering_fragment>', 'gl_FragColor.a=0.;');
        };
        return m;
      },
      // y a-t-il du blé (0) ou de l'herbe (2) dans ce carré ? si oui, à quelle hauteur
      pousse = c => (X, Z, cote) => {
        let y = 0,
          n = 0;
        for (let j = floor(Z) - 1; j <= Z + cote + 1; j++)
          for (let i = floor(X) - 1; i <= X + cote + 1; i++) {
            const u = i - MC.O,
              w = j - MC.O;
            if (u < 0 || w < 0 || u >= N || w >= N || !D[(w * N + u) * 4 + c]) continue;
            y += D[(w * N + u) * 4 + 1];
            n++;
          }
        return n ? y / n : null;
      },
      TUILE = 'c_+modelMatrix[3].xz';
    // blé : quatre tiges en croix, un épi dodu au bout de chacune
    const P = [],
      K = [],
      paille = [0.8, 0.55, 0.13],
      epi = [1, 0.7, 0.16];
    for (let s = 0; s < 4; s++) {
      const a = s * 1.75 + 0.4,
        x = cos(a) * 0.13,
        z = sin(a) * 0.13,
        h = 0.86 + 0.13 * (s % 3);
      for (const r of [0, PI / 2]) {
        const ux = cos(a * 1.7 + r),
          uz = sin(a * 1.7 + r),
          m = h + 0.09,
          quad = (v, k) => {
            for (const i of [0, 1, 2, 0, 2, 3]) {
              P.push(...v[i]);
              K.push(...k);
            }
          };
        if (!r)
          quad(
            [
              [x - ux * 0.009, 0, z - uz * 0.009],
              [x + ux * 0.009, 0, z + uz * 0.009],
              [x + ux * 0.009, h, z + uz * 0.009],
              [x - ux * 0.009, h, z - uz * 0.009]
            ],
            paille
          );
        quad(
          [
            [x, h - 0.05, z],
            [x + ux * 0.031, m, z + uz * 0.031],
            [x, h + 0.25, z],
            [x - ux * 0.031, m, z - uz * 0.031]
          ],
          epi
        );
      }
    }
    const mBle = vegetal(23, 0, 0.22, TUILE);
    mBle.color.set('#d8c6a0');
    MC.pb = new Tapis(MC, {
      rayon: 23,
      cote: 11.5,
      max: 1062,
      geo: geom(P, debout(P), K),
      matiere: mBle,
      alea: R,
      pousse: pousse(0),
      haut: 1.2
    });
    // herbe : sept brins pliés, plus clairs vers la pointe
    {
      const P = [],
        K = [],
        q = (...v) => {
          for (const i of [0, 1, 2, 0, 2, 3]) {
            P.push(...v[i]);
            K.push(...v[i + 4]);
          }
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
      const mHerbe = vegetal(20, 1, 0.3, TUILE);
      mHerbe.color.set('#c3b994');
      MC.pg = new Tapis(MC, {
        rayon: 20,
        cote: 10,
        max: 563,
        geo: geom(P, debout(P), K),
        matiere: mHerbe,
        alea: R,
        pousse: pousse(2),
        haut: 0.4
      });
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
        return geom(P, debout(P), K);
      };
      const r0 = R_seed();
      // quelques fleurs seulement : elles suivent la caméra une par une
      const mFleur = vegetal(20, 1, 0.25, 'c_+floor((cm.xz-c_)/40.+.5)*40.');
      MC.fl = [
        [[1, 1, 1], 0.2, 0.062],
        [[1, 0.22, 0.25], 0.26, 0.066],
        [[0.62, 0.35, 1], 0.17, 0.05]
      ].map(([c, h, r]) => {
        const im = new T.InstancedMesh(fleur(c, h, r), mFleur, 189);
        for (let i = 0; i < 189; i++) {
          _o.position.set((r0() - 0.5) * 40, 0, (r0() - 0.5) * 40);
          _o.rotation.set(0, r0() * 6.28, 0);
          _o.scale.set(1, 0.86 + r0() * 0.28, 1);
          _o.updateMatrix();
          im.setMatrixAt(i, _o.matrix);
        }
        im.frustumCulled = false;
        im.receiveShadow = true;
        G.add(im);
        return im;
      });
    }
    const cg = new T.PlaneGeometry(N - 1, N - 1, 226, 226);
    cg.rotateX(-PI / 2);
    const cmtl = new T.MeshStandardMaterial({color: C('#ffc83c'), roughness: 1, envMapIntensity: 0.4});
    cmtl.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, gNuit);
      s.vertexShader =
        HD +
        'varying vec3 wP;varying float mk;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          'vec3 transformed=position;vec4 q_=bl_(position.xz);mk=q_.r;float d_=distance(position.xz,cm.xz);wP=position;transformed.y=q_.g+smoothstep(.35,.75,mk)*(.2+.82*smoothstep(9.,21.,d_))-.12*(1.-mk)-.05;'
        );
      s.fragmentShader =
        'uniform sampler2D gr;uniform float tt;uniform vec3 cm;varying vec3 wP;varying float mk;\n' +
        LUEUR +
        s.fragmentShader
          .replace('#include <emissivemap_fragment>', ECLAT('wP', 'vec3(0.,1.,0.)'))
          .replace(
            '#include <map_fragment>',
            'float dd_=distance(wP.xz,cm.xz);if(mk<.42||dd_<8.5)discard;float g1=texture2D(gr,wP.xz*.9).r,g2=texture2D(gr,wP.xz*.07).r,w_=texture2D(gr,wP.xz*.011+tt*vec2(.021,.013)).r;float rw=.5+.5*sin((wP.x*.95+wP.z*.31)*4.2);diffuseColor.rgb*=(.88+.14*g1)*(.95+.08*g2)*(.94+.08*rw)*(.86+.26*w_);' +
              PALE
          );
    };
    // seulement là où il y a du blé, par carrés ; la hauteur sert à savoir s'ils sont dans le champ de vision
    {
      const p = cg.attributes.position,
        aBle = i => MC.ble(p.getX(i), p.getZ(i)) || MC.ble(p.getX(i) + 1, p.getZ(i) + 1) || MC.ble(p.getX(i) - 1, p.getZ(i) - 1);
      for (let i = 0; i < p.count; i++) p.setY(i, MC.base(p.getX(i), p.getZ(i)) + 0.5);
      for (const c of decoupe(cg, 42, (a, b, c) => aBle(a) || aBle(b) || aBle(c))) {
        const m = new T.Mesh(c, cmtl);
        m.receiveShadow = true;
        G.add(m);
      }
    }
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
      g.beginPath();
      if (t.rond) g.arc(u(t.x), u(t.z), t.r * k, 0, 7);
      else g.rect(u(t.x - t.r), u(t.z - t.r), t.r * 2 * k, t.r * 2 * k);
      g.fill();
    }
    for (const [x, , z] of cars) {
      g.fillStyle = '#d8d2c4';
      g.fillRect(u(x) - 5, u(z) - 5, 10, 10);
    }
  }
  for (const b of blds) MC.poi.push({x: b.x, z: b.z});
  MC.poi.push({x: -70, z: -54}, {x: -50, z: 44}, {x: 70, z: 70}, {x: 0, z: -86}, {x: 4, z: -12}, {x: -23, z: 9});
}
// au-delà, on ne distingue plus rien par les fenêtres : les meubles ne sont pas dessinés
const PORTEE_INT = 48;
/* vie de la carte, à chaque image */
function villageTick(dt) {
  if (cur !== MC) return;
  for (const b of MC.blds) if (b.inter) b.inter.visible = !b.down && hypot(b.x - cam.position.x, b.z - cam.position.z) < PORTEE_INT;
  MC.sails.rotation.z -= dt * 0.42;
  MC.boat.position.y = WATER - 0.12 + sin(tm * 1.1) * 0.035;
  MC.boat.rotation.z = sin(tm * 0.8) * 0.03;
  const P = MC.U.ps.value;
  P[0].set(me.p.x, state === 'play' ? me.p.y : -99, me.p.z);
  let i = 1;
  for (const b of bots) if (i < 8 && !b.off && hypot(b.p.x - cam.position.x, b.p.z - cam.position.z) < 26) P[i++].copy(b.p);
  for (; i < 8; i++) P[i].y = -99;
}
// accroupi dans le blé, on n'est vu que de près ou juste après un tir
const cache = e => cur === MC && e.cr && MC.ble(e.p.x, e.p.z) > 0.5 && !(e === me && (me.since < 1.6 || (me.ads > 0.5 && me.h > 1.4)));
