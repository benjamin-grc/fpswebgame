/* ---------- le chantier : de quoi bâtir une carte habitée (465-village.js, 468-ville.js) ---------- */
// M : la carte. Tout ce qui est rendu ici pose ses boîtes, ses ornements et ses lampes dans cette carte ; à la fin, poserToits() puis
// achever(voitures) en font des objets à dessiner. L'ordre des tirages au hasard compte : le village doit rester le même d'une fois à l'autre.
function chantier(M) {
  const G = M.g,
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
    FL = M.neige
      ? [['#b8433a', '#d9d3c2']]
      : [
          ['#ff5d6c', '#ff8fa0'],
          ['#ffd23f', '#ffb52e'],
          ['#ffffff', '#ffe9a8'],
          ['#c77dff', '#ff8fd0'],
          ['#ff7b3a', '#ffd23f']
        ],
    VE = M.neige ? ['#3d5f4c', '#47705a', '#355443'] : ['#5fbf4e', '#77cf5a', '#4fae49'];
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
  // toit plat : parapet, couvertine, et, si l'on y monte, un abri de verre au-dessus de l'escalier
  function terrasse(b, I, vol, m, o) {
    const y = b.F * 3,
      col = o.col || b.col,
      H1 = o.parapet ?? 0.95,
      dans = (x, z) => (o.trous || []).some(([a, c, d, e]) => x > a && x < d && z > c && z < e);
    // sous un toit où l'on ne monte pas, un plafond clair
    if (!vol) deco('wood', b.x, y - 0.13, b.z, b.nx * 2 - 0.9, 0.06, b.nz * 2 - 0.9, o.plafond || '#e2d6bb');
    if (!vol) b.all.push(box('stone', b.x, y + 0.05, b.z, b.nx * 2 - 0.1, 0.3, b.nz * 2 - 0.1, o.etanche || '#a39c8c', {hard: 1, bld: b}));
    for (let s = 0; s < 4; s++) {
      const q = s % 2,
        n = q ? b.nz : b.nx,
        L = q ? b.nx : b.nz,
        e = s === 0 || s === 1 ? 1 : -1;
      // d'un seul tenant entre deux trous
      for (let i = 0, d = 0; i <= n; i++) {
        const u = (i - (n - 1) / 2) * 2,
          X = q ? b.x + e * (L - 0.2) : b.x + u,
          Z = q ? b.z + u : b.z + e * (L - 0.2);
        if (i < n && !dans(X, Z)) continue;
        if (i > d) {
          const c = (d + i - 1) / 2 - (n - 1) / 2,
            l = (i - d) * 2 - (q ? 0.8 : 0),
            x = q ? X : b.x + c * 2,
            z = q ? b.z + c * 2 : Z;
          b.all.push(box(m, x, y + (H1 + 0.2) / 2, z, q ? 0.4 : l, H1 + 0.2, q ? l : 0.4, col, {hard: 1, bld: b}));
          deco('stone', x, y + H1 + 0.23, z, q ? 0.54 : l + 0.1, 0.1, q ? l + 0.1 : 0.54, '#d9ccb0');
        }
        d = i + 1;
      }
    }
    deco('stone', b.x, y - 0.12, b.z + b.nz + 0.06, b.nx * 2, 0.24, 0.16, '#e2d5b6');
    deco('stone', b.x, y - 0.12, b.z - b.nz - 0.06, b.nx * 2, 0.24, 0.16, '#e2d5b6');
    deco('stone', b.x + b.nx + 0.06, y - 0.12, b.z, 0.16, 0.24, b.nz * 2, '#e2d5b6');
    deco('stone', b.x - b.nx - 0.06, y - 0.12, b.z, 0.16, 0.24, b.nz * 2, '#e2d5b6');
    if (!vol || o.toit !== 'terrasse') return;
    const l = vol.t0 - vol.v1 + 0.9;
    I.poser(vol.u, (vol.t0 + vol.v1) / 2 + 0.1, 0, sol_(b.F));
    for (const s of [-1, 1]) for (const t of [-1, 1]) I.bo(s * (LARGE / 2 + 0.06), 0, (t * l) / 2, 0.08, 2.3, 0.08, '#4a5560');
    I.bo(0, 2.3, 0, LARGE + 0.5, 0.09, l + 0.5, '#74828a');
  }
  /* maison à pignons, tuiles de 2 m ; ridge le long du grand côté */
  // en ville, d'autres réglages : ville, façade sans pots de fleurs ni auvent ; mit, les côtés collés à une autre maison ('seno') ;
  // toit : 'terrasse', où l'on monte par l'escalier ; 'plat', fermé ; 'aucun', quand d'autres étages viennent dessus ;
  // trous, là où le parapet s'interrompt ; solide, elle ne s'écroule pas
  // y : la hauteur de son sol, sur une pente. On la bâtit à zéro, puis on lève d'un coup tout ce qu'elle a posé
  function maison(x, z, nx, nz, F, o = {}) {
    const y = o.y || 0;
    if (!y) return batirMaison(x, z, nx, nz, F, o);
    const avant = [bx, BO, FEUX, smokes, portes].map(l => l.length),
      orn = Object.fromEntries(Object.entries(vis).map(([k, l]) => [k, l.length])),
      tuiles = new Map([...TOITS.values()].map(q => [q, q.P.length])),
      b = batirMaison(x, z, nx, nz, F, o);
    for (const [i, l] of [bx, null, FEUX, smokes, portes].entries()) if (l) for (const e of l.slice(avant[i])) e.y += y;
    for (const a of BO.slice(avant[1])) a[1] += y;
    for (const k in vis) for (const a of vis[k].slice(orn[k] || 0)) a[1] += y;
    for (const q of TOITS.values()) for (let i = (tuiles.get(q) || 0) + 1; i < q.P.length; i += 3) q.P[i] += y;
    for (const a of b.baies || []) a[1] += y;
    b.inter.position.y = y;
    b.y0 += y;
    b.y1 += y;
    b.base = y;
    return b;
  }
  function batirMaison(x, z, nx, nz, F, o) {
    const m0 = o.m || 'pierre',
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
        attic: o.toit ? o.toit === 'terrasse' : o.attic !== false,
        solide: !!o.solide,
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
      tim = m0 === 'mur' && !o.hall && !o.sobre,
      TC = ['#8a5632', '#7a4a2c', '#9c5a3a', '#6e4630'][floor(hz(x, z) * 4)],
      // les menuiseries : claires au village, brunes à la montagne
      FR = o.trait || '#fff3dc',
      // le débord du toit : sur les côtés, aux pignons
      [dS, dL] = o.deb || [0.45, 0.5],
      // le faîtage court le long de la rue
      ax = o.faite ? o.faite === 'x' : plan ? !(fr % 2) : nx >= nz,
      S = ax ? nz : nx,
      Lr = ax ? nx : nz,
      yT = F * 3;
    for (let f = 0; f < F; f++) {
      // bas : un rez-de-chaussée d'une autre matière, [matière, couleur]
      const [m, col] = f || !o.bas ? [m0, b.col] : o.bas;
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
            nu = !!o.mit && o.mit.includes('seno'[s]),
            rang = inv < 0 ? n - 1 - i : i,
            // ce qu'il y a dans un panneau de cette façade (les signes sont expliqués dans 4645-plans.js) ; sans rien dire :
            // une porte devant et une derrière, des fenêtres entre les deux
            signeDe = i => {
              if (i < 0 || i >= n) return '';
              if (nu) return '.';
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
          // contre la maison d'à côté, rien ne se voit
          if (nu) continue;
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
            if (win && s === fr && !o.brut && !(o.ville && (!f || hz(px, pz, 4) < 0.5))) {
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
            if (s === fr && o.ville) {
              lat('steel', 1.32, 2.02, 0.16, 0.24, 0.16, '#ffdc7a', 0.14);
              FEUX.push({x: px + ox * 0.34 + LX[0] * 1.32, y: f * 3 + 2.02, z: pz + oz * 0.34 + LX[1] * 1.32, sorte: 'seuil', b});
            } else if (s === fr && !o.hall && !o.store) {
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
          if (!f && signe === '.' && !o.hall && !o.ville && hz(px * 0.9, pz * 2.3, 7) < 0.4) {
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
    b.toits = [];
    b.roofM = {
      set visible(on) {
        for (const l of b.toits) montrer(l, on);
      }
    };
    if (o.toit) {
      if (o.toit !== 'aucun') terrasse(b, I, vol, m0, o);
    } else {
      // toiture
      const kn = o.comble || 0.95, // hauteur des murs sous le toit
        sl = o.sl || 0.82,
        pr = u => kn + (S - abs(u)) * sl,
        sL = hypot(S + dS, (S + dS) * sl),
        an = Math.atan(sl);
      const pans = new Mk(),
        pignons = new Mk();
      for (const s of [-1, 1]) {
        const um = ((S + dS) / 2) * s,
          ym = yT + kn + (S - abs(um)) * sl + 0.1;
        pans.add(
          new T.BoxGeometry(ax ? Lr * 2 + dL * 2 : sL, 0.16, ax ? sL : Lr * 2 + dL * 2),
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
      pans.add(new T.CylinderGeometry(0.13, 0.13, Lr * 2 + dL * 2, 8), 'x', x, yT + pr(0) + 0.18, z, ax ? 0 : PI / 2, 0, ax ? PI / 2 : 0);
      toit(o.couv || 'tuile', b, pans, o.roof || pick(['#f0603c', '#e8503a', '#f5834a', '#d9484a']));
      if (M.neige) manteau(toit, b, {x, z, ax, S, Lr, dS, dL, y: yT, pr, sl});
      // mur de comble sous les deux pentes
      for (const s of [-1, 1])
        for (let i = 0; i < Lr; i++) {
          const u = (i - (Lr - 1) / 2) * 2;
          b.all.push(
            box(
              m0,
              ax ? x + u : x + s * (S - 0.2),
              yT + kn / 2,
              ax ? z + s * (S - 0.2) : z + u,
              ax ? 2 : 0.4,
              kn + 0.04,
              ax ? 0.4 : 2,
              col,
              {
                br: 1,
                bld: b
              }
            )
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
      toit(m0, b, pignons, col);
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
            const u = (t * (S + dS)) / 2;
            P(u, yT + kn + (S - abs(u)) * sl + 0.06, sL + 0.14, 0.32, 0.1, cF, dL + 0.02, -an * t * lz);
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
    if (plan && b.attic && !o.toit) for (const q of GRENIERS[floor(hz(x, z, 3) * GRENIERS.length)]) I.meuble(F, ...q);
    for (const q of o.cloisons || []) I.cloison(0, ...q);
    for (const q of o.decor || []) I.meuble(0, ...q);
    for (const q of o.haut || []) I.meuble(1, ...q);
    for (const q of o.dessus || []) I.meuble(F, ...q);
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
  const dehors = (M.dehors = []);
  // de quoi bâtir le clocher et le moulin (4647-tours.js)
  const AT = {deco, toit, add3, FP, G, dehors};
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
  // troncs des arbres : L, [les ronds, les peupliers], chacun [x, z, taille]
  function troncs(L) {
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
    const bark = mat({color: C('#6b5743')}, 'wood');
    [tk(4.4, 0.13, 0.27), tk(7, 0.05, 0.2)].forEach((g, k) => {
      const l = L[k],
        a = new T.InstancedMesh(g, bark, l.length);
      l.forEach(([x, z, s], i) => {
        _o.position.set(x, surface(x, z) - 0.1, z);
        _o.rotation.set(0, R() * 6.28, 0);
        _o.scale.set(s, s * rr(0.9, 1.12), s);
        _o.updateMatrix();
        a.setMatrixAt(i, _o.matrix);
      });
      a.castShadow = a.receiveShadow = true;
      a.frustumCulled = false;
      G.add(a);
    });
  }
  function poserToits() {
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
  }
  function achever(cars) {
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
    M.vis = Object.values(vis).flat();
    // en ville, il y en a cinq fois plus : rangés par quartiers, et les barreaux et autres fers fins ne se dessinent que de près
    const mince = a => (a[3] < 0.061) + (a[4] < 0.061) + (a[5] < 0.061) > 1;
    for (const k in vis) {
      const cube = new T.BoxGeometry(1, 1, 1);
      for (const im of paquets(M.fins ? vis[k].filter(a => !mince(a)) : vis[k], M.fins ? 62 : 1e4, cube, BM[k], poserDeco)) G.add(im);
      if (M.fins)
        for (const im of paquets(vis[k].filter(mince), 32, cube, BM[k], poserDeco)) {
          im.castShadow = false;
          M.fins.push(im);
          G.add(im);
        }
    }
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
        M.neige
          ? mat({vertexColors: true, roughness: 0.5, metalness: 0.2, envMapIntensity: 0.8}, 'uni')
          : brut(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.5, metalness: 0.2, envMapIntensity: 0.8})),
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
  }
  return {
    G,
    FP,
    deco,
    rr,
    pick,
    YAW,
    FL,
    VE,
    BO,
    boule,
    bouquet,
    add3,
    toit,
    logis,
    maison,
    crateV,
    dehors,
    AT,
    panneau,
    dansFP,
    troncs,
    poserToits,
    achever
  };
}
// l'eau : des rides, une écume le long de la rive. rive : l'endroit où l'on est, 1 au bord, moins au large, en GLSL
function eauDe(M, col, opacity, rive = 'texture2D(sm,(wP.xz+120.)/240.).b*.4+.8') {
  const m = new T.MeshStandardMaterial({
    color: C(col),
    roughness: 0.2,
    metalness: 0.15,
    transparent: true,
    opacity,
    envMapIntensity: 1.6
  });
  m.onBeforeCompile = s => {
    s.uniforms.tt = gU;
    s.uniforms.gr = {value: grain};
    if (M.sm) s.uniforms.sm = M.sm;
    s.uniforms.nt = gNuit.nt;
    s.vertexShader =
      'varying vec3 wP;\n' +
      s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nwP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader =
      'uniform float tt,nt;uniform sampler2D gr,sm;varying vec3 wP;\nfloat wv(vec2 p){return texture2D(gr,p*.05+tt*.009).r+texture2D(gr,p*.13-tt*vec2(.013,.007)).r*.5+texture2D(gr,p*.31+tt*vec2(-.02,.017)).r*.22;}\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `diffuseColor.rgb*=mix(vec3(1.),vec3(.30,.46,.72),nt);diffuseColor.a=mix(diffuseColor.a,.95,nt);{float l=${rive},n=texture2D(gr,wP.xz*.06+tt*.004).r-.5,m=l+n*.03+sin(tt*.8+wP.x*.25+wP.z*.2)*.006,a=max(fwidth(m),.001);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.22,.78,.8),vec3(.10,.30,.42),nt),smoothstep(.8,.95,l)*.75);float ec=(1.-smoothstep(-a,a,abs(m-.952)-.009))+(1.-smoothstep(-a,a,abs(m-.915)-.0035))*.7;float r_=texture2D(gr,wP.xz*.035-tt*.006).r;ec+=(1.-smoothstep(0.,.012,abs(r_-.6)-.006))*.3*(1.-smoothstep(20.,55.,length(vViewPosition)));diffuseColor=mix(diffuseColor,vec4(1.,1.,1.,.95),clamp(ec,0.,1.)*.85);}`
        )
        .replace(
          '#include <normal_fragment_maps>',
          'float e_=.12,a0=wv(wP.xz);vec3 wn=normalize(vec3((a0-wv(wP.xz+vec2(e_,0.)))*1.1,1.,(a0-wv(wP.xz+vec2(0.,e_)))*1.1));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);'
        );
  };
  m.customProgramCacheKey = () => 'eau' + rive;
  return m;
}
