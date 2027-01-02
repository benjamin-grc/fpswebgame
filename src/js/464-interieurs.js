/* ---------- intérieurs du village : pièces, cloisons et meubles ---------- */
// Tout le décor d'une maison tient dans un seul maillage, donc un seul objet à dessiner. Ce qui arrête les balles et les joueurs
// est une boîte invisible, liée à sa part du maillage : quand la boîte est détruite, le meuble disparaît avec elle.
// Repère d'une maison : u vers la droite vu de la rue, v vers la rue, origine au centre. q : quart de tour, 0 = dos au fond, face à la rue.
// lampes, âtres, cierges : {x, y, z, sorte, b : maison}
const CUBE = (() => {
    const g = new T.BoxGeometry(1, 1, 1);
    return {p: g.attributes.position.array, n: g.attributes.normal.array, i: g.index.array};
  })(),
  meubleM = mat({vertexColors: true, envMapIntensity: 0.85}, 'uni'),
  // hasard tiré de la position : toujours le même pour tout le monde, sans déranger les autres tirages de la carte
  hz = (a, b, c = 0) => {
    const v = sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
    return v - floor(v);
  },
  ENDUIT = 0.1; // demi-épaisseur d'une cloison
// ambiance d'une pièce : murs, bas des murs, plinthe, sol (sorte, couleurs) ; raies : papier peint rayé
const PIECES_ = {
  salon: {haut: '#d9b98a', bas: '#8a5c3a', pl: '#5d3b24', sol: ['bois', '#9c6a40', '#8a5b36']},
  salon2: {haut: '#a9b58c', bas: '#7a5638', pl: '#5a3a24', sol: ['bois', '#94633c', '#835533']},
  cuisine: {haut: '#efe2c2', bas: '#cfdcd6', pl: '#7f9a94', sol: ['carreau', '#d8cbb0', '#a9583c']},
  hall: {haut: '#e3d2ac', bas: '#b08a5c', pl: '#6b4527', sol: ['carreau', '#d9cdb4', '#6f6a62']},
  bleue: {haut: '#b9cad6', raies: '#a8bccb', bas: '#e8dfca', pl: '#8d7a60', sol: ['bois', '#a87a4e', '#966a42']},
  rose: {haut: '#ddb7a8', raies: '#d2a797', bas: '#ebdfc8', pl: '#8d7a60', sol: ['bois', '#a87a4e', '#966a42']},
  verte: {haut: '#c3cba0', raies: '#b5bf90', bas: '#e8dfca', pl: '#8d7a60', sol: ['bois', '#a87a4e', '#966a42']},
  bain: {haut: '#e6e3d6', bas: '#8fb3ae', pl: '#5f8782', sol: ['carreau', '#ece6d8', '#7ba39d']},
  boutique: {haut: '#ead9b0', bas: '#5f7f63', pl: '#3f5a44', sol: ['carreau', '#d9c9a4', '#8c6b4a']},
  fournil: {haut: '#efe3c8', bas: '#c9a27a', pl: '#8a6242', sol: ['carreau', '#b8644a', '#a4553d']},
  cafe: {haut: '#d8a86a', bas: '#6f3d2a', pl: '#4b281b', sol: ['carreau', '#e2d3ae', '#7a3b2c']},
  reserve: {haut: '#cdbf9f', bas: '#b7a786', pl: '#7f6f55', sol: ['uni', '#9c9080']},
  classe: {haut: '#e8ddba', bas: '#7f9a78', pl: '#56704f', sol: ['bois', '#a5774b', '#946840']},
  soins: {haut: '#eef0e6', bas: '#a9c9c0', pl: '#6f988d', sol: ['carreau', '#eae8dc', '#c3d3cb']},
  bureau: {haut: '#dcd6c0', bas: '#8293a4', pl: '#51606f', sol: ['bois', '#8f6b48', '#7f5e3e']},
  poste: {haut: '#dcd6c0', bas: '#8293a4', pl: '#51606f', sol: ['carreau', '#d9cdb4', '#6f7780']},
  geole: {haut: '#b9b4a4', bas: '#8f8b7e', pl: '#6a675d', sol: ['uni', '#8a857a']}
};
class Interieur {
  constructor(b, front = 0, mir = 1) {
    const a = (front * PI) / 2;
    Object.assign(this, {b, m: mir, a, c: Math.round(cos(a)), s: Math.round(sin(a)), P: [], N: [], K: [], I: [], liens: [], solides: []});
    this.L = b.L;
    this.D = b.D;
    this.pieces = [];
    this.poser(0, 0);
  }
  /* ---- repères ---- */
  monde(u, v) {
    return [this.b.x + u * this.c + v * this.s, this.b.z - u * this.s + v * this.c];
  }
  // origine du prochain meuble
  poser(u, v, q = 0, y = 0) {
    const a = (q * this.m * PI) / 2;
    this.o = {u: u * this.m, v, y, a, c: cos(a), s: sin(a)};
  }
  // ce qui brille la nuit (467-nuit.js)
  feu(x, y, z, sorte) {
    const {u, v, y: y0, c, s} = this.o,
      [X, Z] = this.monde(u + x * c + z * s, v - x * s + z * c);
    FEUX.push({x: X, y: y0 + y, z: Z, sorte, b: this.b});
  }
  /* ---- formes ---- */
  pousse(p, n, i, col, f) {
    const {u, v, y, c, s} = this.o,
      d = this.P.length / 3,
      k = C(col);
    for (let j = 0; j < p.length; j += 3) {
      const [x, h, z] = f(p[j], p[j + 1], p[j + 2]),
        [nx, ny, nz] = f(n[j], n[j + 1], n[j + 2], 1);
      this.P.push(u + x * c + z * s, y + h, v - x * s + z * c);
      this.N.push(nx * c + nz * s, ny, -nx * s + nz * c);
      this.K.push(k.r, k.g, k.b);
    }
    for (let j = 0; j < i.length; j++) this.I.push(d + i[j]);
  }
  // bloc : x et z au centre, y en dessous ; rz et rx le penchent autour de son milieu, ry le tourne ; dos : contre un fond,
  // on ne dessine ni sa face arrière ni son dessous
  bo(x, y, z, w, h, d, col, rz = 0, rx = 0, ry = 0, dos = 0) {
    const t =
        rz || rx || ry
          ? new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))).elements
          : null,
      {u, v, y: y0, c, s} = this.o,
      k = C(col),
      pose = !t && y < 0.03;
    for (let f = 0; f < 6; f++) {
      // ordre des faces : droite, gauche, dessus, dessous, devant, derrière
      if ((f === 3 && (pose || dos)) || (f === 5 && dos)) continue;
      const o = this.P.length / 3;
      for (let j = f * 12; j < f * 12 + 12; j += 3) {
        let a = CUBE.p[j] * w,
          b = CUBE.p[j + 1] * h,
          e = CUBE.p[j + 2] * d,
          na = CUBE.n[j],
          nb = CUBE.n[j + 1],
          ne = CUBE.n[j + 2];
        if (t) {
          [a, b, e] = [t[0] * a + t[3] * b + t[6] * e, t[1] * a + t[4] * b + t[7] * e, t[2] * a + t[5] * b + t[8] * e];
          [na, nb, ne] = [t[0] * na + t[3] * nb + t[6] * ne, t[1] * na + t[4] * nb + t[7] * ne, t[2] * na + t[5] * nb + t[8] * ne];
        }
        a += x;
        e += z;
        this.P.push(u + a * c + e * s, y0 + y + h / 2 + b, v - a * s + e * c);
        this.N.push(na * c + ne * s, nb, -na * s + ne * c);
        this.K.push(k.r, k.g, k.b);
      }
      this.I.push(o, o + 2, o + 1, o + 2, o + 3, o + 1);
    }
  }
  geo(g, x, y, z, col, rx = 0, ry = 0, rz = 0) {
    if (rx || ry || rz) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')));
    const A = g.attributes;
    this.pousse(A.position.array, A.normal.array, g.index.array, col, (a, b, c, n) => (n ? [a, b, c] : [a + x, b + y, c + z]));
  }
  // cylindre debout, posé en y : le tour et le dessus (rien si nu)
  cy(x, y, z, r, h, col, haut = r, n = 9, nu = 0) {
    const {u, v, y: y0, c, s} = this.o,
      k = C(col),
      o = this.P.length / 3,
      met = (a, b, e, na, nb, ne) => {
        this.P.push(u + a * c + e * s, y0 + b, v - a * s + e * c);
        this.N.push(na * c + ne * s, nb, -na * s + ne * c);
        this.K.push(k.r, k.g, k.b);
      };
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 2 * PI,
        p = sin(a),
        q = cos(a);
      met(x + p * r, y, z + q * r, p, 0, q);
      met(x + p * haut, y + h, z + q * haut, p, 0, q);
      if (i < n) this.I.push(o + i * 2, o + i * 2 + 2, o + i * 2 + 1, o + i * 2 + 1, o + i * 2 + 2, o + i * 2 + 3);
    }
    if (nu || haut < 0.02) return;
    const d = this.P.length / 3;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI;
      met(x + sin(a) * haut, y + h, z + cos(a) * haut, 0, 1, 0);
      if (i > 1) this.I.push(d, d + i - 1, d + i);
    }
  }
  // cylindre couché le long de x (ou de z si z_)
  rond(x, y, z, r, l, col, z_ = 0, n = 10) {
    this.geo(new T.CylinderGeometry(r, r, l, n), x, y, z, col, z_ ? PI / 2 : 0, 0, z_ ? 0 : PI / 2);
  }
  bl(x, y, z, r, col, sy = 1, n = 7) {
    const g = new T.SphereGeometry(r, n, n < 6 ? 3 : max(4, n - 3));
    g.scale(1, sy, 1);
    this.geo(g, x, y, z, col);
  }
  // rectangle : coin en bas à gauche, vecteur horizontal, vecteur vertical, vus de face
  rect(p, d, h, col) {
    const [x, y, z] = p,
      k = C(col),
      o = this.P.length / 3,
      n = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]],
      l = hypot(...n) || 1;
    this.P.push(x, y, z, x + d[0], y + d[1], z + d[2], x + d[0] + h[0], y + d[1] + h[1], z + d[2] + h[2], x + h[0], y + h[1], z + h[2]);
    for (let i = 0; i < 4; i++) {
      this.N.push(n[0] / l, n[1] / l, n[2] / l);
      this.K.push(k.r, k.g, k.b);
    }
    this.I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  /* ---- ce qui arrête les balles ---- */
  // même repère que les formes ; dur : résiste aux explosions ; ry : tournée
  so(x, y, z, w, h, d, m = 'wood', dur = 0, ry = 0) {
    const {u, v, y: y0, a, c, s} = this.o,
      [X, Z] = this.monde(u + x * c + z * s, v - x * s + z * c),
      t = a + this.a + ry,
      droit = abs(sin(2 * t)) < 1e-6,
      croise = droit && abs(cos(t)) < 0.5,
      e = box(m, X, y0 + y + h / 2, Z, croise ? d : w, h, croise ? w : d, '#8a6238', {ghost: 1, yaw: droit ? 0 : t, br: dur ? 0 : 1});
    this.b.all.push(e);
    this.solides.push(e);
    return e;
  }
  // lie une boîte à tout ce qui a été dessiné depuis le sommet n° d
  lier(e, d) {
    const n = this.P.length / 3 - d;
    if (n > 0) this.liens.push([e, d, n]);
  }
  meuble(etage, nom, u, v, q, ...o) {
    this.meubleA(sol_(etage), nom, u, v, q, ...o);
  }
  // le même, à une hauteur quelconque
  meubleA(y, nom, u, v, q = 0, ...o) {
    const d = this.P.length / 3,
      i = this.I.length;
    this.solides = [];
    this.poser(u, v, q, y);
    MEUBLES[nom](this, ...o);
    // pour le contrôle des plans : quel meuble a dessiné quoi
    if (navigator.webdriver) (this.b.meubles ||= []).push({nom, r: this, i, j: this.I.length});
    const l = this.solides;
    for (const e of l) e.nom = nom;
    if (l.length) {
      this.lier(l[0], d);
      if (l.length > 1) for (const e of l) e.avec = l;
    }
  }
  /* ---- pièces ---- */
  piece(f, u0, v0, u1, v1, genre) {
    this.pieces.push({f, r: this.m > 0 ? [u0, v0, u1, v1] : [-u1, v0, -u0, v1], g: PIECES_[genre]});
  }
  // habille un pan de mur d'étage f, dans le plan p perpendiculaire à l'axe, tourné vers sens, entre a0 et a1, y0 et y1
  pan(f, axe, p, sens, a0, a1, y0, y1) {
    for (const {f: e, r, g} of this.pieces) {
      if (e !== f || !g) continue;
      const [lo, hi, bo, bh] = axe ? [r[1], r[3], r[0], r[2]] : [r[0], r[2], r[1], r[3]],
        q = p + sens * 0.05;
      if (q < bo || q > bh) continue;
      const a = max(a0, lo),
        b = min(a1, hi);
      if (b - a < 0.02) continue;
      const base = sol_(f),
        // vu de face, la droite du mur
        d = axe ? [0, 0, -sens] : [sens, 0, 0],
        coin = (t, y) => (axe ? [p, y, t] : [t, y, p]),
        bande = (t0, t1, h0, h1, col) => {
          h0 = max(h0 + base, y0);
          h1 = min(h1 + base, y1);
          if (h1 - h0 < 0.01) return;
          const l = t1 - t0,
            g_ = axe ? (sens > 0 ? t1 : t0) : sens > 0 ? t0 : t1;
          this.rect(coin(g_, h0), [d[0] * l, 0, d[2] * l], [0, h1 - h0, 0], col);
        };
      bande(a, b, 0, 0.13, g.pl);
      bande(a, b, 0.13, 0.92, g.bas);
      bande(a, b, 0.92, 0.99, g.pl);
      if (g.raies)
        for (let t = Math.ceil(a / 0.4 - 0.01) * 0.4 - 0.4, k = Math.round(t / 0.4); t < b; t += 0.4, k++) {
          const x = max(a, t),
            y = min(b, t + 0.4);
          if (y - x > 0.01) bande(x, y, 0.99, 3, k % 2 ? g.haut : g.raies);
        }
      else bande(a, b, 0.99, 3, g.haut);
    }
  }
  // sol d'un carré de deux mètres
  dalle(f, u, v, y, v0 = v - 1, v1 = v + 1) {
    const L = this.L - 0.4,
      D = this.D - 0.4;
    for (const {f: e, r, g} of this.pieces) {
      if (e !== f || !g) continue;
      const a = max(u - 1, r[0], -L),
        b = min(u + 1, r[2], L),
        c = max(v0, r[1], -D),
        d = min(v1, r[3], D);
      if (b - a < 0.02 || d - c < 0.02) continue;
      const [sorte, c1, c2] = g.sol,
        pas = sorte === 'bois' ? [2, 0.4] : sorte === 'carreau' ? [0.5, 0.5] : [2, 2];
      for (let i = 0; i < 2 / pas[0]; i++)
        for (let j = 0; j < 2 / pas[1] - 0.01; j++) {
          const x0 = max(a, u - 1 + i * pas[0]),
            x1 = min(b, u - 1 + (i + 1) * pas[0]),
            z0 = max(c, v - 1 + j * pas[1]),
            z1 = min(d, v - 1 + (j + 1) * pas[1]);
          if (x1 - x0 < 0.01 || z1 - z0 < 0.01) continue;
          const k = sorte === 'bois' ? hz(u, v, j) < 0.5 : (i + j + (((u + v) % 2) + 2)) % 2 < 1;
          this.rect([x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], k ? c1 : c2 || c1);
        }
    }
  }
  // cloison droite avec ses portes ; porte : position du milieu, ou [milieu, largeur] pour un passage sans porte
  cloison(f, u0, v0, u1, v1, ...portes) {
    const axe = u0 === u1 ? 1 : 0,
      m = this.m;
    let a0 = axe ? v0 : u0 * m,
      a1 = axe ? v1 : u1 * m;
    if (a0 > a1) [a0, a1] = [a1, a0];
    const p = axe ? u0 * m : v0,
      lim = (axe ? this.D : this.L) - 0.4,
      y0 = sol_(f),
      y1 = f * 3 + 2.98,
      trous = portes
        .map(q => (Array.isArray(q) ? {a: axe ? q[0] : q[0] * m, l: q[1], nu: 1} : {a: axe ? q : q * m, l: 1.4}))
        .sort((x, y) => x.a - y.a);
    a0 = max(a0, -lim);
    a1 = min(a1, lim);
    this.poser(0, 0);
    const pan = (a, b, h0, h1) => {
      if (b - a < 0.03) return;
      const n = Math.ceil((b - a) / 2.2);
      for (let i = 0; i < n; i++) {
        const s = lerp(a, b, i / n),
          t = lerp(a, b, (i + 1) / n),
          d = this.P.length / 3,
          c = (s + t) / 2,
          e = axe ? this.so(p * 1, h0, c, ENDUIT * 2, h1 - h0, t - s, 'mur') : this.so(c, h0, p, t - s, h1 - h0, ENDUIT * 2, 'mur');
        for (const sens of [-1, 1]) this.pan(f, axe, p + sens * ENDUIT, sens, s, t, h0, h1);
        this.lier(e, d);
      }
    };
    let a = a0;
    const cadre = '#7a5434';
    for (const t of trous) {
      const g = t.a - t.l / 2,
        d = t.a + t.l / 2,
        ht = y0 + 2.12;
      pan(a, g, y0, y1);
      pan(g, d, ht, y1);
      // chambranle
      const bo = (x, y, w, h, e, col) => (axe ? this.bo(p, y, x, e, h, w, col) : this.bo(x, y, p, w, h, e, col));
      for (const x of [g, d]) bo(x, y0, 0.1, 2.2, ENDUIT * 2 + 0.08, cadre);
      bo(t.a, ht, t.l + 0.1, 0.1, ENDUIT * 2 + 0.08, cadre);
      if (!t.nu) {
        // elle s'ouvre vers la pièce, pas vers le couloir, et se rabat du côté du mur le plus proche
        const cote = (u, v) => this.pieces.find(({f: e, r}) => e === f && u > r[0] && u < r[2] && v > r[1] && v < r[3]),
          [s0, s1] = [-0.5, 0.5].map(q => (axe ? cote(p + q, t.a) : cote(t.a, p + q))),
          couloir = s => s && (s.g === PIECES_.hall || s.g === PIECES_.poste),
          sens = couloir(s0) ? 1 : couloir(s1) ? -1 : hz(p, t.a, f) < 0.5 ? -1 : 1,
          // sur la face de la cloison, pour pouvoir se plaquer contre elle
          q = p + sens * 0.18,
          [X, Z] = this.monde(axe ? q : t.a, axe ? t.a : q),
          dir = (u, v) => [u * this.c + v * this.s, -u * this.s + v * this.c];
        porte(
          this.b,
          X,
          y0 + 0.01,
          Z,
          axe ? dir(0, 1) : dir(1, 0),
          axe ? dir(sens, 0) : dir(0, sens),
          // elle recouvre son chambranle : fermée, on ne voit pas le jour autour
          t.l + 0.02,
          2.14,
          1,
          t.a - a0 < a1 - t.a ? -1 : 1,
          ['#a8794c', '#6f8f86', '#b9a98a', '#8a5c3a'][floor(hz(this.b.x, p, t.a) * 4)]
        );
      }
      a = d;
    }
    pan(a, a1, y0, y1);
  }
  /* ---- montage ---- */
  // murs : boîtes des murs extérieurs, avec leur côté, leur panneau et leur hauteur ; planchers : carrés de deux mètres
  habille(murs, planchers) {
    this.poser(0, 0);
    for (const e of murs) {
      const {f, r, i, y0, y1, u = 0, l = 1} = e.pan_,
        n = r % 2 ? this.D : this.L,
        // milieu du panneau, ou du bout de mur qu'il en reste à côté d'une fenêtre
        t = (i - (n - 1) / 2) * 2 + u,
        // côtés : 0 devant, 1 droite, 2 derrière, 3 gauche, panneaux comptés de gauche à droite vus de dehors
        a = r === 0 ? t : r === 1 ? -t : r === 2 ? -t : t,
        p = (r % 2 ? this.L : this.D) - 0.408,
        d = this.P.length / 3,
        sens = r === 0 || r === 1 ? -1 : 1,
        lim = (r % 2 ? this.D : this.L) - 0.4;
      this.pan(f, r % 2, -sens * p, sens, max(a - l, -lim), min(a + l, lim), y0, y1);
      this.lier(e, d);
    }
    for (const {f, u, v, e, v0, v1} of planchers) {
      const d = this.P.length / 3;
      this.dalle(f, u, v, sol_(f) + 0.008, v0, v1);
      if (e) this.lier(e, d);
    }
  }
  fin(groupe) {
    if (!this.I.length) return null;
    const g = geom(this.P, this.N, this.K);
    g.setIndex(this.P.length / 3 > 65535 ? new T.Uint32BufferAttribute(this.I, 1) : new T.Uint16BufferAttribute(this.I, 1));
    let m;
    // le mobilier de la rue s'étend sur toute la carte : un morceau par quartier, qui disparaît hors champ
    for (const q of this.b.L ? [g] : quartiers(g, 60)) {
      m = new T.Mesh(q, meubleM);
      m.position.set(this.b.x, 0, this.b.z);
      m.rotation.y = this.a;
      m.receiveShadow = true;
      groupe.add(m);
    }
    for (const [e, a, n] of this.liens) (e.mg || (e.mg = [])).push({g, a, n});
    this.b.inter = m;
    return m;
  }
}
// hauteur du plancher d'un étage
const sol_ = f => (f ? f * 3 + 0.2 : 0.06);

/* ---------- les meubles ---------- */
// chaque fonction dessine à partir de l'origine : x à droite, z vers l'avant ; un meuble contre un mur a son dos en z = 0
const BOIS = '#94643c',
  BOISF = '#6b4527',
  BOISC = '#b98d5c',
  FER = '#3c4144',
  EMAIL = '#e9e4d3',
  LIVRES = ['#8c3b2e', '#3f5f74', '#6d7a3f', '#b98a3a', '#5a3f5c', '#d8cba8'],
  // couleur stable tirée de l'endroit où l'on est
  au = (m, l, k = 0) => l[floor(hz(m.b.x + m.o.u, m.b.z + m.o.v, m.o.y + k) * l.length)];
const clair = (col, k = 1.25) => '#' + C(col).multiplyScalar(k).convertLinearToSRGB().getHexString();
const pieds = (m, w, d, h, col, e = 0.07) => {
  for (const s of [-1, 1]) for (const t of [-1, 1]) m.bo(s * (w / 2 - e), 0, t * (d / 2 - e), e, h, e, col);
};
// ce qu'on range sur une planche de largeur w
const RANGE = {
  livres(m, y, w, d, k) {
    for (let x = -w / 2 + 0.05, i = 0; x < w / 2 - 0.08; i++) {
      const l = 0.05 + hz(k, i, m.b.x) * 0.06,
        h = 0.2 + hz(k, i, 5) * 0.09;
      if (hz(k, i, 9) > 0.12) m.bo(x + l / 2, y, d * 0.45, l * 0.92, h, d * 0.62, LIVRES[floor(hz(k, i, m.b.z) * 6)], 0, 0, 0, 1);
      x += l;
    }
  },
  bocaux(m, y, w, d, k) {
    for (let x = -w / 2 + 0.13, i = 0; x < w / 2 - 0.1; x += 0.21, i++)
      if (hz(k, i, m.b.x) > 0.2)
        m.cy(
          x,
          y,
          d * 0.5,
          0.07,
          0.13 + hz(k, i) * 0.1,
          ['#c9803a', '#8f3a2c', '#b9b07a', '#6f7f4a', '#d8cba8'][floor(hz(k, i, 3) * 5)],
          0.07,
          6
        );
  },
  bouteilles(m, y, w, d, k) {
    for (let x = -w / 2 + 0.09, i = 0; x < w / 2 - 0.05; x += 0.13, i++)
      if (hz(k, i, m.b.x) > 0.15) {
        const c = ['#3d5a34', '#6b3a22', '#a9772f', '#5f7f86', '#7d2f2a'][floor(hz(k, i, 3) * 5)];
        m.cy(x, y, d * 0.5, 0.036, 0.19, c, 0.036, 5, 1);
        m.cy(x, y + 0.19, d * 0.5, 0.034, 0.1, c, 0.013, 5, 1);
      }
  },
  pains(m, y, w, d, k) {
    for (let x = -w / 2 + 0.16, i = 0; x < w / 2 - 0.1; x += 0.27, i++)
      if (hz(k, i, 1) < 0.5) m.bl(x, y + 0.08, d * 0.5, 0.13, ['#c98a45', '#b97636'][i % 2], 0.6, 7);
      else for (const t of [-0.05, 0.05]) m.rond(x + t, y + 0.05, d * 0.5, 0.038, d * 0.8, '#d39a52', 1, 6);
  },
  boites(m, y, w, d, k) {
    for (let x = -w / 2 + 0.14, i = 0; x < w / 2 - 0.1; x += 0.25, i++) {
      const h = 0.12 + hz(k, i) * 0.16;
      if (hz(k, i, 7) > 0.15)
        m.bo(x, y, d * 0.5, 0.2, h, d * 0.66, ['#b9905c', '#8f9a86', '#a65f43', '#c9b98f', '#6f8496'][floor(hz(k, i, 3) * 5)], 0, 0, 0, 1);
    }
  },
  linge(m, y, w, d, k) {
    for (let x = -w / 2 + 0.2, i = 0; x < w / 2 - 0.1; x += 0.36, i++)
      for (let j = 0; j < 2 + (hz(k, i) > 0.5); j++)
        m.bo(
          x,
          y + j * 0.07,
          d * 0.5,
          0.31,
          0.062,
          d * 0.72,
          ['#e8e0cc', '#a9bcc4', '#c98f7c', '#d9c48f'][floor(hz(k, i, j) * 4)],
          0,
          0,
          0,
          1
        );
  }
};
const MEUBLES = {
  /* salon et salle à manger */
  table(m, w = 1.6, d = 0.85, col = BOIS, garni = 1) {
    m.bo(0, 0.7, 0, w, 0.06, d, col);
    m.bo(0, 0.62, 0, w - 0.16, 0.08, d - 0.16, BOISF);
    pieds(m, w, d, 0.62, BOISF);
    m.so(0, 0.62, 0, w, 0.14, d);
    if (!garni) return;
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * w * 0.3,
        z = (i % 2 ? -1 : 1) * d * 0.22;
      m.cy(x, 0.76, z, 0.12, 0.015, EMAIL, 0.13);
      m.cy(x + 0.17, 0.76, z * 0.7, 0.032, 0.09, '#9fb6b4', 0.036, 7);
    }
    m.cy(0.1, 0.76, 0.02, 0.04, 0.2, '#3d5a34', 0.04, 7);
    m.cy(0.1, 0.96, 0.02, 0.038, 0.1, '#3d5a34', 0.014, 7);
    m.bl(-w * 0.16, 0.82, -0.03, 0.12, '#c98a45', 0.55);
  },
  chaise(m, col = BOIS) {
    m.bo(0, 0.42, 0, 0.42, 0.05, 0.42, col);
    pieds(m, 0.42, 0.42, 0.42, BOISF, 0.045);
    for (const s of [-1, 1]) m.bo(s * 0.18, 0.47, -0.19, 0.045, 0.5, 0.04, BOISF);
    for (const y of [0.62, 0.84]) m.bo(0, y, -0.19, 0.36, 0.09, 0.03, col);
    m.so(0, 0, 0, 0.4, 0.46, 0.4);
  },
  banc(m, w = 1.5, col = BOIS) {
    m.bo(0, 0.4, 0, w, 0.06, 0.32, col);
    for (const s of [-1, 1]) m.bo(s * (w / 2 - 0.15), 0, 0, 0.07, 0.4, 0.28, BOISF);
    m.so(0, 0, 0, w, 0.46, 0.32);
  },
  canape(m, w = 1.7, col = '#7d4a3a') {
    const cl = clair(col);
    m.bo(0, 0.1, 0.45, w, 0.2, 0.8, col);
    m.bo(0, 0.1, 0.13, w, 0.76, 0.26, col);
    for (const s of [-1, 1]) {
      m.bo(s * (w / 2 - 0.1), 0.1, 0.45, 0.2, 0.5, 0.82, col);
      m.bo((s * (w - 0.4)) / 4, 0.3, 0.55, (w - 0.44) / 2, 0.16, 0.62, cl);
      m.bo((s * (w - 0.4)) / 4, 0.44, 0.29, (w - 0.44) / 2, 0.4, 0.13, cl, 0, -0.16);
    }
    m.bo(w * 0.24, 0.46, 0.42, 0.34, 0.3, 0.1, '#d8b25a', 0.2, -0.35);
    m.so(0, 0, 0.13, w, 0.86, 0.26, 'bag');
    m.so(0, 0, 0.56, w, 0.46, 0.6, 'bag');
  },
  fauteuil(m, col = '#5f7358') {
    const cl = clair(col);
    m.bo(0, 0.1, 0.4, 0.82, 0.2, 0.72, col);
    m.bo(0, 0.1, 0.12, 0.82, 0.85, 0.22, col);
    for (const s of [-1, 1]) m.bo(s * 0.34, 0.1, 0.42, 0.16, 0.48, 0.74, col);
    m.bo(0, 0.3, 0.46, 0.52, 0.16, 0.56, cl);
    m.so(0, 0, 0.12, 0.82, 0.95, 0.24, 'bag');
    m.so(0, 0, 0.5, 0.82, 0.46, 0.55, 'bag');
  },
  tableBasse(m, w = 0.95, d = 0.5) {
    m.bo(0, 0.34, 0, w, 0.05, d, BOIS);
    pieds(m, w, d, 0.34, BOISF, 0.05);
    m.bo(-0.18, 0.39, 0.02, 0.26, 0.03, 0.19, '#3f5f74', 0, 0, 0.3);
    m.cy(0.24, 0.39, -0.04, 0.045, 0.08, EMAIL, 0.05, 8);
    m.so(0, 0, 0, w, 0.4, d);
  },
  tapis(m, w = 2, d = 1.4, c1 = '#8c3f33', c2 = '#d8b98a') {
    m.bo(0, 0.004, 0, w, 0.014, d, c2);
    m.bo(0, 0.008, 0, w - 0.18, 0.014, d - 0.18, c1);
    m.bo(0, 0.011, 0, w * 0.52, 0.014, d * 0.5, c2);
    m.bo(0, 0.014, 0, w * 0.44, 0.014, d * 0.4, c1);
  },
  cheminee(m, w = 1.6) {
    const p = '#b8a888',
      p2 = '#a39273';
    m.bo(0, 0, 0.32, w + 0.3, 0.07, 0.75, p2);
    for (const s of [-1, 1]) m.bo(s * (w / 2 - 0.17), 0.07, 0.24, 0.34, 1.05, 0.48, p);
    m.bo(0, 0.07, 0.05, w - 0.6, 1.05, 0.1, '#241d18');
    m.bo(0, 0.86, 0.24, w - 0.6, 0.26, 0.46, p2);
    m.bo(0, 1.12, 0.27, w + 0.24, 0.12, 0.58, BOISF);
    m.bo(0, 1.24, 0.2, w * 0.74, 1.7, 0.4, '#d9cba8');
    for (let i = 0; i < 3; i++) m.rond(0, 0.14 + (i > 1 ? 0.12 : 0), 0.2 + (i % 2) * 0.13, 0.06, w * 0.4, i % 2 ? '#4a3323' : '#5a3d28');
    m.bo(0, 0.08, 0.26, w * 0.34, 0.05, 0.26, '#e2632a');
    m.feu?.(0, 0.3, 0.42, 'atre');
    m.cy(-w * 0.34, 1.24, 0.34, 0.05, 0.16, '#a4553d', 0.035, 8);
    m.bo(w * 0.05, 1.24, 0.42, 0.2, 0.24, 0.07, BOISC);
    m.cy(w * 0.36, 1.24, 0.34, 0.025, 0.2, '#d8b25a', 0.02, 6);
    m.so(0, 0, 0.26, w, 1.24, 0.52, 'stone', 1);
    m.so(0, 1.24, 0.2, w * 0.74, 1.7, 0.4, 'stone', 1);
  },
  // le conduit de l'âtre d'en dessous
  conduit(m, w = 1) {
    m.bo(0, 0, 0.2, w, 2.92, 0.4, '#d9cba8');
    m.bo(0, 0, 0.21, w + 0.06, 0.13, 0.42, BOISF);
    m.so(0, 0, 0.2, w, 2.9, 0.4, 'stone', 1);
  },
  buffet(m, w = 1.4, haut = 0, col = BOIS) {
    m.bo(0, 0.06, 0.22, w, 0.84, 0.42, col);
    m.bo(0, 0.9, 0.23, w + 0.06, 0.05, 0.48, BOISF);
    const n = Math.round(w / 0.5);
    for (let i = 0; i < n; i++) {
      const x = ((i - (n - 1) / 2) * w) / n;
      m.bo(x, 0.14, 0.435, w / n - 0.07, 0.48, 0.02, BOISC);
      m.bo(x, 0.68, 0.435, w / n - 0.07, 0.16, 0.02, BOISC);
      m.bl(x, 0.76, 0.46, 0.022, '#d8b25a', 1, 4);
      m.bl(x + w / n / 2 - 0.1, 0.4, 0.46, 0.022, '#d8b25a', 1, 4);
    }
    m.so(0, 0, 0.22, w, haut ? 1.95 : 0.95, 0.44);
    if (!haut) {
      m.cy(-w * 0.3, 0.95, 0.24, 0.09, 0.2, au(m, ['#6f8f9c', '#a4553d', '#d8cba8']), 0.05, 9);
      m.bo(w * 0.2, 0.95, 0.24, 0.42, 0.24, 0.2, BOISF);
      m.bo(w * 0.2 - 0.07, 0.99, 0.345, 0.2, 0.16, 0.01, '#d8c79a');
      m.cy(w * 0.2 + 0.12, 1.1, 0.33, 0.035, 0.02, '#d8b25a', 0.035, 8);
      return;
    }
    m.bo(0, 0.95, 0.03, w, 1, 0.04, BOISF);
    for (const s of [-1, 1]) m.bo(s * (w / 2 - 0.03), 0.95, 0.15, 0.05, 1, 0.26, col);
    for (const y of [1.28, 1.62]) m.bo(0, y, 0.15, w, 0.035, 0.26, col);
    m.bo(0, 1.95, 0.17, w + 0.08, 0.07, 0.34, BOISF);
    for (const y of [0.95, 1.315, 1.655])
      for (let x = -w / 2 + 0.2; x < w / 2 - 0.1; x += 0.27)
        m.geo(new T.CircleGeometry(0.11, 9), x, y + 0.13, 0.085, au(m, [EMAIL, '#c9d6d6'], x * 9), -0.18);
  },
  etagere(m, w = 1.2, sorte = 'livres', h = 1.9, d = 0.32, col = BOISF) {
    m.bo(0, 0, 0.02, w, h, 0.03, col);
    for (const s of [-1, 1]) m.bo(s * (w / 2 - 0.02), 0, d / 2, 0.04, h, d, col);
    const n = Math.round(h / 0.42);
    for (let i = 0; i <= n; i++) {
      const y = 0.06 + (i * (h - 0.1)) / n;
      m.bo(0, y, d / 2, w - 0.06, 0.03, d, col);
      if (i < n) RANGE[sorte](m, y + 0.03, w - 0.1, d, i + 1);
    }
    m.so(0, 0, d / 2, w, h, d);
  },
  horloge(m) {
    m.bo(0, 0, 0.15, 0.46, 0.5, 0.3, BOISF);
    m.bo(0, 0.5, 0.15, 0.34, 0.95, 0.24, BOIS);
    m.bo(0, 1.45, 0.15, 0.48, 0.5, 0.3, BOISF);
    m.bo(0, 0.62, 0.275, 0.2, 0.7, 0.01, '#3a2a1c');
    m.cy(0, 0.72, 0.285, 0.05, 0.04, '#d8b25a', 0.05, 8);
    m.geo(new T.CylinderGeometry(0.16, 0.16, 0.02, 14), 0, 1.7, 0.305, EMAIL, PI / 2);
    m.bo(0, 1.7, 0.32, 0.015, 0.11, 0.01, '#222');
    m.bo(0.035, 1.695, 0.32, 0.08, 0.015, 0.01, '#222');
    m.so(0, 0, 0.15, 0.46, 1.95, 0.3);
  },
  tableau(m, w = 0.7, h = 0.5, y = 1.55) {
    const s = au(m, [0, 1, 2]);
    m.bo(0, y, 0.02, w, h, 0.04, au(m, [BOISF, '#b98a3a', '#3f3a34'], 3));
    m.bo(0, y + 0.05, 0.042, w - 0.1, h - 0.1, 0.006, ['#a9c4cc', '#d9b98a', '#8fa3a8'][s]);
    m.bo(0, y + 0.05, 0.046, w - 0.1, h * 0.32, 0.006, ['#6f8a4c', '#8c5a3a', '#4f6f78'][s]);
    m.bo(-w * 0.12, y + 0.05 + h * 0.24, 0.05, w * 0.2, h * 0.22, 0.006, ['#e8dcc0', '#c9803a', '#e8e0d0'][s]);
  },
  miroir(m, w = 0.5, h = 0.8, y = 1.2) {
    m.bo(0, y, 0.02, w, h, 0.04, '#b98a3a');
    m.bo(0, y + 0.05, 0.042, w - 0.1, h - 0.1, 0.008, '#bccdd0');
  },
  lampe(m, col = '#d9a24a') {
    m.bo(0, 2.45, 0, 0.02, 0.5, 0.02, '#2a2622');
    m.cy(0, 2.22, 0, 0.24, 0.22, col, 0.09, 12);
    m.bl(0, 2.22, 0, 0.07, '#fff1c4', 1, 8);
    m.feu?.(0, 2.21, 0, 'plafond');
  },
  // lanterne à poser, h au-dessus du sol
  lanterne(m, h = 0) {
    m.cy(0, h, 0, 0.085, 0.05, FER, 0.075, 8);
    m.cy(0, h + 0.05, 0, 0.055, 0.15, '#ffdc7a', 0.055, 8);
    m.cy(0, h + 0.2, 0, 0.08, 0.06, FER, 0.03, 8);
    for (const s of [-1, 1]) m.bo(s * 0.068, h + 0.05, 0, 0.012, 0.15, 0.012, FER);
    m.bo(0, h + 0.26, 0, 0.09, 0.012, 0.012, FER);
    m.feu?.(0, h + 0.125, 0, 'lanterne');
  },
  plante(m, h = 0.7) {
    m.cy(0, 0, 0, 0.13, 0.26, '#a4553d', 0.18, 10);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      m.bo(
        cos(a) * 0.13,
        0.2,
        sin(a) * 0.13,
        0.09,
        h * (0.7 + 0.3 * hz(i, 2)),
        0.02,
        i % 2 ? '#5f8a4a' : '#4c7540',
        -cos(a) * 0.4,
        sin(a) * 0.4,
        a
      );
    }
  },
  piano(m) {
    m.bo(0, 0, 0.22, 1.45, 1.2, 0.42, '#3a2620');
    m.bo(0, 0.68, 0.52, 1.4, 0.08, 0.3, '#3a2620');
    m.bo(0, 0.76, 0.55, 1.28, 0.02, 0.2, EMAIL);
    for (let i = 0; i < 9; i++) m.bo(-0.56 + i * 0.14, 0.78, 0.5, 0.05, 0.015, 0.11, '#1c1a1a');
    for (const s of [-1, 1]) m.bo(s * 0.62, 0, 0.56, 0.08, 0.68, 0.08, '#3a2620');
    m.bo(0, 0.98, 0.44, 0.5, 0.26, 0.02, '#e8dfc4', 0, -0.2);
    m.so(0, 0, 0.3, 1.45, 1.2, 0.56);
  },
  /* cuisine */
  plan(m, w = 0.9, garni = 1) {
    m.bo(0, 0.08, 0.28, w, 0.78, 0.54, au(m, ['#9fb3a4', '#b9a98a', '#c9bb98'], m.b.x));
    m.bo(0, 0, 0.26, w, 0.08, 0.46, '#4b4238');
    m.bo(0, 0.86, 0.29, w, 0.05, 0.6, '#d9cbb0');
    const n = max(1, Math.round(w / 0.48));
    for (let i = 0; i < n; i++) {
      const x = ((i - (n - 1) / 2) * w) / n;
      m.bo(x, 0.14, 0.555, w / n - 0.06, 0.46, 0.015, EMAIL);
      m.bo(x, 0.66, 0.555, w / n - 0.06, 0.15, 0.015, EMAIL);
      m.bo(x, 0.72, 0.575, 0.13, 0.02, 0.02, FER);
    }
    m.so(0, 0, 0.29, w, 0.91, 0.58);
    if (!garni) return;
    m.cy(-w * 0.25, 0.91, 0.2, 0.07, 0.17, au(m, ['#a4553d', '#6f8f9c', '#b98a3a']), 0.06, 8);
    m.bo(w * 0.18, 0.91, 0.32, 0.3, 0.025, 0.2, BOISC);
    m.bl(w * 0.14, 0.97, 0.32, 0.07, '#c98a45', 0.6, 7);
  },
  evier(m, w = 1.2) {
    MEUBLES.plan(m, w, 0);
    m.bo(0, 0.905, 0.3, w * 0.52, 0.012, 0.42, EMAIL);
    m.bo(0, 0.91, 0.3, w * 0.44, 0.012, 0.32, '#8d948f');
    m.cy(0, 0.91, 0.08, 0.018, 0.24, '#b9bdb8', 0.018, 6);
    m.rond(0, 1.14, 0.16, 0.016, 0.18, '#b9bdb8', 1, 6);
    m.cy(w * 0.36, 0.91, 0.2, 0.045, 0.16, '#7fa08a', 0.04, 7);
  },
  cuisiniere(m) {
    m.bo(0, 0.06, 0.29, 0.9, 0.8, 0.56, EMAIL);
    m.bo(0, 0.86, 0.29, 0.94, 0.05, 0.6, '#2c2e30');
    m.bo(-0.14, 0.2, 0.575, 0.5, 0.42, 0.02, '#c9c4b2');
    m.bo(-0.14, 0.58, 0.6, 0.44, 0.03, 0.03, FER);
    m.bo(0.3, 0.2, 0.575, 0.22, 0.42, 0.02, '#c9c4b2');
    for (let i = 0; i < 4; i++) m.geo(new T.CylinderGeometry(0.026, 0.026, 0.03, 7), -0.3 + i * 0.16, 0.76, 0.585, FER, PI / 2);
    for (const s of [-1, 1]) m.cy(s * 0.22, 0.91, 0.32, 0.12, 0.012, '#4a4d50', 0.12, 12);
    m.cy(-0.22, 0.92, 0.32, 0.13, 0.17, '#a65f43', 0.13, 12);
    m.cy(0.22, 0.92, 0.32, 0.11, 0.1, FER, 0.12, 12);
    m.rond(0.22, 0.98, 0.52, 0.015, 0.26, FER, 1, 6);
    m.cy(0.3, 0.9, 0.08, 0.075, 2.04, '#33373a', 0.075, 9);
    m.so(0, 0, 0.29, 0.92, 0.91, 0.58, 'steel');
  },
  frigo(m) {
    m.bo(0, 0.05, 0.3, 0.66, 1.5, 0.58, '#dfe5da');
    m.bo(0, 1.55, 0.3, 0.6, 0.05, 0.52, '#dfe5da');
    m.bo(0, 1.12, 0.592, 0.62, 0.02, 0.01, '#8f9a94');
    m.bo(0.25, 0.8, 0.62, 0.03, 0.24, 0.04, '#b9bdb8');
    m.bo(0.25, 1.2, 0.62, 0.03, 0.16, 0.04, '#b9bdb8');
    m.so(0, 0, 0.3, 0.66, 1.6, 0.6, 'steel');
  },
  // planche au mur avec crochets et casseroles
  batterie(m, w = 1.1) {
    const n = w < 0.7 ? 2 : 4;
    m.bo(0, 1.72, 0.1, w, 0.035, 0.2, BOISF);
    RANGE.bocaux(m, 1.755, w, 0.2, n);
    for (let i = 0; i < n; i++) {
      const x = ((i - (n - 1) / 2) * w * 1.04) / n,
        r = 0.07 + (i % 3) * 0.02;
      m.bo(x, 1.5, 0.06, 0.02, 0.2, 0.02, FER);
      m.geo(new T.CylinderGeometry(r, r, 0.05, 10), x, 1.46, 0.07, i % 2 ? '#a65f43' : FER, PI / 2);
    }
  },
  /* chambres et salle d'eau */
  lit(m, w = 1.4, col = '#6f8a9c', bois = BOIS) {
    m.bo(0, 0, 0.04, w + 0.06, 1.05, 0.07, bois);
    m.bo(0, 0, 2.02, w + 0.06, 0.62, 0.06, bois);
    for (const s of [-1, 1]) m.bo((s * w) / 2, 0.18, 1.03, 0.05, 0.2, 1.95, bois);
    m.bo(0, 0.26, 1.03, w - 0.04, 0.2, 1.92, EMAIL);
    m.bo(0, 0.42, 1.28, w + 0.06, 0.1, 1.42, col);
    m.bo(0, 0.44, 0.64, w + 0.07, 0.1, 0.2, EMAIL);
    for (const s of w > 1.1 ? [-1, 1] : [0]) m.bo((s * w) / 4, 0.45, 0.31, min(0.6, w * 0.7), 0.13, 0.34, '#f1ead8', 0, 0.12);
    m.so(0, 0, 1.03, w, 0.54, 2.02, 'bag');
    m.so(0, 0, 0.04, w, 1.05, 0.08);
  },
  chevet(m, lampe = 1) {
    m.bo(0, 0, 0.19, 0.42, 0.52, 0.36, BOIS);
    m.bo(0, 0.52, 0.2, 0.46, 0.03, 0.4, BOISF);
    m.bo(0, 0.3, 0.375, 0.34, 0.16, 0.015, BOISC);
    m.bl(0, 0.38, 0.39, 0.02, '#d8b25a', 1, 4);
    m.so(0, 0, 0.2, 0.42, 0.55, 0.38);
    if (!lampe) return;
    m.cy(0, 0.55, 0.18, 0.05, 0.16, '#a4553d', 0.025, 8);
    m.cy(0, 0.7, 0.18, 0.13, 0.15, '#f0dca4', 0.08, 10);
    m.feu?.(0, 0.77, 0.18, 'chevet');
  },
  armoire(m, w = 1.35, col = BOIS) {
    m.bo(0, 0.08, 0.29, w, 1.92, 0.54, col);
    m.bo(0, 0, 0.28, w - 0.08, 0.08, 0.48, BOISF);
    m.bo(0, 2, 0.31, w + 0.12, 0.09, 0.64, BOISF);
    for (const s of [-1, 1]) {
      m.bo((s * w) / 4, 0.2, 0.565, w / 2 - 0.08, 0.72, 0.02, BOISC);
      m.bo((s * w) / 4, 1.02, 0.565, w / 2 - 0.08, 0.86, 0.02, BOISC);
      m.bl(s * 0.06, 1.0, 0.59, 0.026, '#d8b25a', 1, 4);
    }
    m.so(0, 0, 0.29, w, 2.08, 0.58);
  },
  commode(m, w = 1.05, glace = 1) {
    m.bo(0, 0.08, 0.24, w, 0.74, 0.44, BOIS);
    m.bo(0, 0.82, 0.25, w + 0.05, 0.04, 0.5, BOISF);
    for (let i = 0; i < 3; i++) {
      m.bo(0, 0.13 + i * 0.23, 0.465, w - 0.08, 0.19, 0.015, BOISC);
      for (const s of [-1, 1]) m.bl(s * w * 0.26, 0.22 + i * 0.23, 0.48, 0.022, '#d8b25a', 1, 4);
    }
    pieds(m, w, 0.44, 0.08, BOISF, 0.06);
    m.so(0, 0, 0.24, w, 0.86, 0.48);
    m.cy(-w * 0.32, 0.86, 0.22, 0.06, 0.18, '#6f8f9c', 0.04, 8);
    if (glace) MEUBLES.miroir(m, 0.55, 0.75, 1.1);
  },
  coffre(m, col = '#6f5136') {
    m.bo(0, 0, 0.24, 0.95, 0.4, 0.46, col);
    m.bo(0, 0.4, 0.24, 0.98, 0.1, 0.49, BOISF);
    for (const s of [-1, 1]) m.bo(s * 0.34, 0, 0.24, 0.06, 0.505, 0.5, FER);
    m.bo(0, 0.34, 0.48, 0.12, 0.13, 0.03, '#b98a3a');
    m.so(0, 0, 0.24, 0.95, 0.5, 0.46);
  },
  bureau(m, w = 1.25, lampe = 1) {
    m.bo(0, 0.7, 0.32, w, 0.05, 0.64, BOIS);
    for (const s of [-1, 1]) m.bo(s * (w / 2 - 0.19), 0, 0.32, 0.36, 0.7, 0.56, BOISF);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) m.bo(s * (w / 2 - 0.19), 0.08 + i * 0.21, 0.605, 0.3, 0.17, 0.015, BOISC);
    m.bo(-0.1, 0.75, 0.36, 0.3, 0.012, 0.22, '#efe6cc', 0, 0, 0.2);
    m.bo(0.18, 0.75, 0.3, 0.2, 0.05, 0.15, LIVRES[1]);
    m.so(0, 0, 0.32, w, 0.76, 0.62);
    if (!lampe) return;
    m.cy(w * 0.36, 0.75, 0.18, 0.07, 0.02, '#3f5a44', 0.07, 9);
    m.cy(w * 0.36, 0.77, 0.18, 0.012, 0.28, '#b98a3a', 0.012, 6);
    m.cy(w * 0.36, 1.02, 0.18, 0.12, 0.1, '#3f6a4c', 0.05, 10);
  },
  baignoire(m) {
    m.bo(0, 0.12, 0.38, 1.6, 0.46, 0.72, '#eeece0');
    m.bo(0, 0.56, 0.38, 1.68, 0.05, 0.8, '#f6f3e8');
    m.bo(0, 0.605, 0.38, 1.4, 0.012, 0.52, '#8fb8bd');
    for (const s of [-1, 1]) for (const t of [0.14, 0.62]) m.bo(s * 0.6, 0, t, 0.08, 0.13, 0.08, '#b98a3a');
    m.cy(0.72, 0.6, 0.38, 0.018, 0.2, '#b9bdb8', 0.018, 6);
    m.rond(0.65, 0.79, 0.38, 0.016, 0.16, '#b9bdb8', 0, 6);
    m.so(0, 0, 0.38, 1.66, 0.62, 0.76, 'stone');
  },
  lavabo(m) {
    m.cy(0, 0, 0.22, 0.09, 0.72, '#eeece0', 0.07, 9);
    m.bo(0, 0.72, 0.24, 0.56, 0.13, 0.42, '#f3f0e5');
    m.bo(0, 0.846, 0.26, 0.42, 0.01, 0.28, '#b9c4c0');
    m.cy(0, 0.85, 0.07, 0.016, 0.14, '#b9bdb8', 0.016, 6);
    m.so(0, 0, 0.23, 0.56, 0.86, 0.42, 'stone');
    MEUBLES.miroir(m, 0.46, 0.6, 1.2);
  },
  wc(m) {
    m.bo(0, 0.42, 0.1, 0.42, 0.36, 0.17, '#f3f0e5');
    m.cy(0, 0, 0.42, 0.14, 0.38, '#eeece0', 0.2, 10);
    m.cy(0, 0.38, 0.42, 0.22, 0.04, BOIS, 0.22, 12);
    m.so(0, 0, 0.32, 0.42, 0.5, 0.6, 'stone');
  },
  /* entrée */
  patere(m, w = 1) {
    m.bo(0, 1.6, 0.02, w, 0.12, 0.035, BOISF);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * w * 0.25;
      m.bo(x, 1.6, 0.07, 0.025, 0.04, 0.08, '#b98a3a');
      if (hz(m.b.x, m.b.z, i) < 0.7) {
        const c = ['#5a4636', '#4f5f6c', '#7d4a3a', '#6d6a48'][i];
        m.bo(x, 0.78, 0.1, 0.24, 0.82, 0.09, c);
        m.bo(x + 0.12, 0.92, 0.1, 0.08, 0.6, 0.07, c, 0.12);
      }
    }
    m.cy(w * 0.3, 1.68, 0.12, 0.12, 0.08, '#3f4a4c', 0.1, 10);
    for (const s of [-0.12, 0.05]) m.bo(s, 0, 0.16, 0.1, 0.24, 0.24, '#3a2a20');
  },
  console(m, w = 0.8) {
    m.bo(0, 0.74, 0.14, w, 0.04, 0.26, BOIS);
    pieds(m, w, 0.52, 0.74, BOISF, 0.04);
    m.cy(0, 0.78, 0.14, 0.07, 0.17, '#6f8f9c', 0.045, 9);
    for (let i = 0; i < 4; i++)
      m.bl(cos(i * 1.6) * 0.07, 1.02 + (i % 2) * 0.05, 0.14 + sin(i * 1.6) * 0.06, 0.05, i % 2 ? '#d8a23a' : '#b9584a', 1, 6);
    m.so(0, 0.6, 0.14, w, 0.18, 0.26);
  },
  balai(m) {
    m.bo(0, 0.2, 0.08, 0.03, 1.2, 0.03, BOISC, 0, -0.08);
    m.bo(0, 0, 0.15, 0.24, 0.22, 0.06, '#c9a04a', 0, -0.08);
    m.cy(0.3, 0, 0.17, 0.12, 0.24, '#7d8486', 0.15, 10);
  },
  /* réserve, atelier, grenier */
  tonneau(m, h = 0.86) {
    m.cy(0, 0, 0, 0.27, h / 2, BOIS, 0.33, 12);
    m.cy(0, h / 2, 0, 0.33, h / 2, BOIS, 0.27, 12);
    for (const y of [0.1, h - 0.14]) m.cy(0, y, 0, 0.3, 0.05, FER, 0.3, 12);
    m.cy(0, h - 0.015, 0, 0.25, 0.02, BOISF, 0.25, 12);
    m.so(0, 0, 0, 0.6, h, 0.6);
  },
  caisse(m, s = 0.6, plein = 0) {
    m.bo(0, 0, 0, s, s * 0.72, s * 0.8, BOISC);
    for (const y of [0.06, s * 0.36]) m.bo(0, y, 0, s + 0.03, 0.09, s * 0.8 + 0.03, BOIS);
    m.bo(0, s * 0.72, 0, s - 0.08, 0.01, s * 0.8 - 0.08, plein ? '#4a3a26' : BOISF);
    if (plein)
      for (let i = 0; i < 9; i++)
        m.bl(
          ((i % 3) - 1) * s * 0.27,
          s * 0.74,
          (floor(i / 3) - 1) * s * 0.22,
          s * 0.12,
          ['#b9432f', '#c98a35', '#6f8a4c', '#8f5a7c', '#d9b04a'][(plein - 1) % 5],
          1,
          5
        );
    m.so(0, 0, 0, s, s * 0.74, s * 0.8);
  },
  sacs(m, n = 3) {
    for (let i = 0; i < n; i++) {
      const y = i > 1 ? 0.24 : 0,
        x = i > 1 ? 0 : (i - 0.5) * 0.52;
      m.geo(new T.SphereGeometry(0.3, 9, 6).scale(0.95, 0.5, 1.25), x, y + 0.14, 0.4, i % 2 ? '#d8c9a4' : '#c9b88f', 0, i * 0.3);
    }
    m.so(0, 0, 0.4, n > 1 ? 1.05 : 0.55, n > 2 ? 0.5 : 0.28, 0.74, 'bag');
  },
  etabli(m, w = 2.2) {
    m.bo(0, 0.8, 0.35, w, 0.09, 0.7, BOIS);
    for (const s of [-1, 1]) m.bo(s * (w / 2 - 0.12), 0, 0.35, 0.12, 0.8, 0.6, BOISF);
    m.bo(0, 0.2, 0.35, w - 0.2, 0.04, 0.56, BOISF);
    m.bo(0, 1.15, 0.02, w, 0.85, 0.03, '#a98a5c');
    for (let i = 0; i < 7; i++) {
      const x = ((i - 3) * w) / 8;
      m.bo(x, 1.3 + (i % 2) * 0.1, 0.05, 0.035, 0.4, 0.025, i % 3 ? BOISF : FER);
      m.bo(x, 1.66 + (i % 2) * 0.1, 0.05, i % 2 ? 0.16 : 0.08, 0.07, 0.03, FER);
    }
    m.bo(w * 0.36, 0.89, 0.5, 0.14, 0.16, 0.3, '#4f6f78');
    m.bo(-w * 0.2, 0.89, 0.3, 0.4, 0.16, 0.2, '#a4412f');
    m.so(0, 0, 0.35, w, 0.89, 0.7);
  },
  pneus(m, n = 4) {
    for (let i = 0; i < n; i++) m.geo(new T.TorusGeometry(0.26, 0.095, 7, 14), (i % 2) * 0.03, 0.1 + i * 0.19, 0, '#26282a', PI / 2);
    m.so(0, 0, 0, 0.7, n * 0.19, 0.7, 'bag');
  },
  matelas(m, col = '#b9a98f') {
    m.bo(0, 0, 0, 0.9, 0.16, 1.9, col);
    for (let i = 0; i < 5; i++) m.bo(-0.36 + i * 0.18, 0.005, 0, 0.05, 0.16, 1.91, '#8a7a74');
    m.bo(0.05, 0.16, 0.2, 0.86, 0.05, 1.2, '#7d6a4a', 0, 0, 0.12);
    m.so(0, 0, 0, 0.9, 0.18, 1.9, 'bag');
  },
  foin(m, h = 1) {
    for (let k = 0; k < h; k++) {
      m.bo(0, k * 0.45, 0, 1.1, 0.45, 0.6, k % 2 ? '#d3a843' : '#dcb452', 0, 0, (k % 2) * 0.08);
      for (const s of [-1, 1]) m.bo(s * 0.28, k * 0.45, 0, 0.03, 0.46, 0.62, '#8a6a2c', 0, 0, (k % 2) * 0.08);
    }
    m.so(0, 0, 0, 1.1, h * 0.45, 0.6, 'bag');
  },
  /* boutiques et café */
  comptoir(m, w = 2.2, col = '#6f3d2a', haut = BOISC, h = 1.02) {
    m.bo(0, 0, 0.27, w, h - 0.06, 0.5, col);
    m.bo(0, h - 0.06, 0.29, w + 0.08, 0.06, 0.64, haut);
    m.bo(0, 0.12, 0.6, w, 0.03, 0.03, '#b98a3a');
    const n = Math.round(w / 0.7);
    for (let i = 0; i < n; i++) m.bo(((i - (n - 1) / 2) * w) / n, 0.22, 0.525, w / n - 0.14, h - 0.42, 0.02, clair(col, 1.35));
    m.so(0, 0, 0.29, w, h, 0.6);
  },
  caisseEnr(m, y = 1.02) {
    m.bo(0, y, 0.24, 0.36, 0.14, 0.34, '#7d2f2a');
    m.bo(0, y + 0.14, 0.17, 0.34, 0.2, 0.18, '#7d2f2a');
    m.bo(0, y + 0.24, 0.265, 0.26, 0.08, 0.01, EMAIL);
    for (let i = 0; i < 6; i++) m.bo(-0.1 + (i % 3) * 0.1, y + 0.13, 0.3 + floor(i / 3) * 0.06, 0.05, 0.03, 0.03, EMAIL);
  },
  tabouret(m, h = 0.72, col = '#a4412f') {
    m.cy(0, h - 0.07, 0, 0.17, 0.07, col, 0.18, 12);
    m.cy(0, 0.03, 0, 0.022, h - 0.1, '#b9bdb8', 0.022, 6);
    m.cy(0, 0, 0, 0.17, 0.03, FER, 0.15, 10);
    m.so(0, 0, 0, 0.28, min(h, 0.46), 0.28, 'steel');
  },
  gueridon(m, garni = 1, col = '#d9d2c0') {
    m.cy(0, 0.7, 0, 0.36, 0.04, col, 0.36, 16);
    m.cy(0, 0.03, 0, 0.035, 0.68, FER, 0.035, 8);
    m.cy(0, 0, 0, 0.22, 0.03, FER, 0.2, 10);
    m.so(0, 0.55, 0, 0.6, 0.19, 0.6, 'stone');
    if (!garni) return;
    m.cy(0.1, 0.74, 0.06, 0.032, 0.1, '#c98a35', 0.036, 7);
    m.cy(-0.12, 0.74, -0.05, 0.034, 0.07, EMAIL, 0.04, 8);
  },
  billard(m) {
    m.bo(0, 0.62, 0, 2.3, 0.18, 1.25, '#5a2f1f');
    m.bo(0, 0.795, 0, 2.06, 0.012, 1.02, '#3f7a4c');
    pieds(m, 2.1, 1.1, 0.62, '#5a2f1f', 0.13);
    for (let i = 0; i < 6; i++) m.bl(0.3 + (i % 3) * 0.09, 0.84, ((i * 7) % 5) * 0.11 - 0.2, 0.034, LIVRES[i], 1, 7);
    m.bo(-0.4, 0.81, 0.1, 1.3, 0.022, 0.022, BOISC, 0, 0, 0.35);
    m.so(0, 0.3, 0, 2.3, 0.5, 1.25);
  },
  banquette(m, w = 2, col = '#8c3b2e') {
    m.bo(0, 0, 0.26, w, 0.34, 0.48, BOISF);
    m.bo(0, 0.34, 0.28, w, 0.12, 0.5, col);
    m.bo(0, 0.5, 0.07, w, 0.52, 0.12, col);
    m.bo(0, 1.02, 0.07, w, 0.06, 0.14, BOISF);
    m.so(0, 0, 0.27, w, 0.46, 0.5, 'bag');
  },
  jukebox(m) {
    m.bo(0, 0, 0.26, 0.85, 1.15, 0.5, '#7d2f2a');
    m.geo(new T.CylinderGeometry(0.425, 0.425, 0.5, 18, 1, false, 0, PI), 0, 1.15, 0.26, '#7d2f2a', PI / 2, 0, PI / 2);
    m.bo(0, 0.72, 0.52, 0.62, 0.42, 0.02, '#f0c45a');
    for (let i = 0; i < 5; i++) m.bo(-0.26 + i * 0.13, 0.12, 0.52, 0.06, 0.5, 0.02, i % 2 ? '#d9d2c0' : '#c9803a');
    m.so(0, 0, 0.26, 0.85, 1.5, 0.5, 'steel');
  },
  four(m) {
    const b1 = '#a9604a',
      b2 = '#93503c';
    m.bo(0, 0, 0.75, 2, 0.85, 1.5, b1);
    m.bo(0, 0.85, 0.75, 2.1, 0.08, 1.6, '#c9b590');
    m.bo(0, 0.93, 0.72, 1.9, 1.1, 1.4, b2);
    m.bo(0, 2.03, 0.6, 1.2, 0.95, 1, b1);
    m.bo(0, 1.02, 1.425, 0.86, 0.5, 0.03, '#1f1814');
    m.geo(new T.CylinderGeometry(0.43, 0.43, 0.03, 16, 1, false, 0, PI), 0, 1.52, 1.425, '#1f1814', PI / 2, 0, PI / 2);
    m.bo(0, 1.02, 1.445, 0.5, 0.08, 0.02, '#e2632a');
    for (const s of [-1, 1]) m.bo(s * 0.5, 0.98, 1.43, 0.12, 0.6, 0.06, '#c9b590');
    m.bo(-0.66, 0.2, 1.51, 0.4, 0.4, 0.03, '#1f1814');
    m.bo(0.95, 0, 1.62, 0.04, 1.9, 0.04, BOISC, 0, -0.06);
    m.so(0, 0, 0.75, 2, 2.05, 1.5, 'stone', 1);
    m.so(0, 2.05, 0.6, 1.2, 0.92, 1, 'stone', 1);
  },
  petrin(m) {
    MEUBLES.table(m, 1.7, 0.75, BOISC, 0);
    for (let i = 0; i < 4; i++) m.bl(-0.6 + i * 0.3, 0.79, (i % 2) * 0.2 - 0.1, 0.11, '#ecdcb4', 0.6, 8);
    m.rond(0.55, 0.8, 0.05, 0.035, 0.42, BOIS, 1, 8);
    m.cy(0.7, 0.76, -0.18, 0.11, 0.16, '#d8c9a4', 0.09, 9);
  },
  // étal en pente devant une vitrine
  etal(m, w = 1.8) {
    m.bo(0, 0, 0.3, w, 0.4, 0.5, BOISF);
    const n = Math.round(w / 0.45);
    for (let i = 0; i < n; i++) {
      const x = ((i - (n - 1) / 2) * w) / n;
      m.bo(x, 0.42, 0.3, w / n - 0.04, 0.12, 0.52, BOISC, 0, 0.25);
      for (let j = 0; j < 6; j++)
        m.bl(
          x + ((j % 2) - 0.5) * 0.18,
          0.6 - floor(j / 2) * 0.05,
          0.14 + floor(j / 2) * 0.16,
          0.075,
          ['#b9432f', '#c98a35', '#6f8a4c', '#d9b04a', '#8f5a7c'][(i + (m.b.x & 3)) % 5],
          1,
          5
        );
    }
    m.so(0, 0, 0.3, w, 0.6, 0.55);
  },
  /* école, dispensaire, gendarmerie */
  pupitre(m) {
    m.bo(0, 0.66, 0, 1.05, 0.04, 0.42, BOISC, 0, 0.1);
    m.bo(0, 0.5, -0.02, 1, 0.14, 0.34, BOIS);
    m.bo(0, 0.38, -0.48, 1.05, 0.04, 0.26, BOIS);
    for (const s of [-1, 1]) {
      m.bo(s * 0.46, 0, -0.02, 0.05, 0.52, 0.3, BOISF);
      m.bo(s * 0.46, 0, -0.48, 0.05, 0.38, 0.2, BOISF);
      m.bo(s * 0.46, 0.05, -0.25, 0.04, 0.05, 0.4, BOISF);
    }
    if (hz(m.o.u, m.o.v) < 0.6) m.bo(-0.2, 0.715, 0, 0.24, 0.015, 0.18, au(m, ['#a4412f', '#3f5f74', '#efe6cc']), 0, 0.1);
    m.so(0, 0.36, 0, 1.05, 0.34, 0.42);
    m.so(0, 0, -0.48, 1.05, 0.42, 0.26);
  },
  tableauNoir(m, w = 3) {
    m.bo(0, 0.95, 0.03, w, 1.25, 0.05, BOISF);
    m.bo(0, 1.01, 0.058, w - 0.12, 1.12, 0.006, '#2f4a3e');
    m.bo(0, 0.93, 0.09, w - 0.2, 0.03, 0.1, BOIS);
    for (let i = 0; i < 4; i++) m.bo(-w * 0.2, 1.86 - i * 0.19, 0.063, w * (0.42 - hz(i, 3) * 0.16), 0.035, 0.004, '#c9d6c8');
    m.bo(w * 0.27, 1.35, 0.063, 0.44, 0.44, 0.004, '#c9d6c8');
    m.bo(w * 0.27, 1.38, 0.066, 0.38, 0.38, 0.004, '#2f4a3e');
  },
  carte(m, w = 1.1, h = 0.8, y = 1.25) {
    m.bo(0, y, 0.015, w, h, 0.02, '#e6dab8');
    m.bo(-w * 0.05, y + h * 0.18, 0.028, w * 0.5, h * 0.6, 0.004, '#a9b98a');
    m.bo(w * 0.12, y + h * 0.35, 0.03, w * 0.3, h * 0.36, 0.004, '#c9a86a');
    m.bo(-w * 0.1, y + h * 0.1, 0.032, 0.02, h * 0.74, 0.004, '#6f9ab0', 0.5);
    for (const t of [0, h]) m.rond(0, y + t, 0.03, 0.02, w + 0.08, BOISF, 0, 6);
  },
  globe(m, y = 0.76) {
    m.cy(0, y, 0, 0.08, 0.03, BOISF, 0.06, 9);
    m.cy(0, y, 0, 0.012, 0.16, '#b98a3a', 0.012, 6);
    m.bl(0, y + 0.27, 0, 0.14, '#6f9ab0', 1, 12);
    m.bl(0.03, y + 0.29, 0.02, 0.13, '#a9b06a', 0.8, 7);
  },
  poele(m) {
    m.cy(0, 0.12, 0.35, 0.24, 0.8, '#2c2e30', 0.22, 12);
    m.cy(0, 0.92, 0.35, 0.27, 0.05, '#3c4144', 0.27, 12);
    for (let i = 0; i < 3; i++) m.bo(cos(i * 2.1) * 0.18, 0, 0.35 + sin(i * 2.1) * 0.18, 0.05, 0.13, 0.05, '#2c2e30');
    m.bo(0, 0.32, 0.585, 0.24, 0.22, 0.03, '#e2632a');
    m.cy(0, 0.95, 0.35, 0.065, 2.0, '#33373a', 0.065, 9);
    m.bo(0, 0, 0.4, 0.95, 0.03, 0.95, '#8a857a');
    m.so(0, 0, 0.35, 0.5, 0.97, 0.5, 'steel');
  },
  litSoins(m, draps = '#dfe8e4') {
    for (const z of [0.05, 1.95]) {
      for (const s of [-1, 1]) m.cy(s * 0.42, 0, z, 0.022, z < 1 ? 1.1 : 0.85, EMAIL, 0.022, 6);
      m.bo(0, z < 1 ? 1.02 : 0.78, z, 0.88, 0.035, 0.035, EMAIL);
      m.bo(0, 0.7, z, 0.88, 0.03, 0.03, EMAIL);
    }
    m.bo(0, 0.42, 1, 0.86, 0.06, 1.9, '#b9bdb8');
    m.bo(0, 0.48, 1, 0.84, 0.13, 1.86, '#f1eee2');
    m.bo(0, 0.6, 1.25, 0.88, 0.04, 1.3, draps);
    m.bo(0, 0.6, 0.26, 0.6, 0.11, 0.34, '#fbf8ee');
    m.so(0, 0.2, 1, 0.88, 0.45, 1.96, 'bag');
  },
  paravent(m, w = 1.5) {
    for (let i = 0; i < 3; i++) {
      const x = ((i - 1) * w) / 3;
      m.bo(x, 0.16, 0, w / 3 - 0.05, 1.5, 0.02, '#cfdfd8', 0, 0, i % 2 ? 0.35 : -0.35);
      m.bo(x + (w / 3 - 0.03) / 2, 0, 0, 0.03, 1.74, 0.03, EMAIL);
    }
    m.bo(-w / 2, 0, 0, 0.03, 1.74, 0.03, EMAIL);
    m.so(0, 0.1, 0, w, 1.6, 0.14, 'bag');
  },
  pharmacie(m, w = 1.1) {
    MEUBLES.etagere(m, w, 'bocaux', 1.95, 0.34, '#e6e9de');
    m.bo(0, 1.95, 0.17, 0.3, 0.3, 0.05, EMAIL);
    m.bo(0, 2.06, 0.2, 0.2, 0.07, 0.02, '#a4412f');
    m.bo(0, 1.995, 0.2, 0.07, 0.2, 0.02, '#a4412f');
  },
  casiers(m, n = 3) {
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.42;
      m.bo(x, 0, 0.23, 0.4, 1.8, 0.44, '#6f8496');
      for (let k = 0; k < 3; k++) m.bo(x, 1.4 + k * 0.08, 0.455, 0.22, 0.025, 0.01, '#4a5a68');
      m.bo(x + 0.13, 0.95, 0.46, 0.03, 0.1, 0.03, '#c9ccc6');
    }
    m.so(0, 0, 0.23, n * 0.42, 1.8, 0.46, 'steel');
  },
  // poteau d'angle : ferme le bout d'une cloison qui ne touche pas de mur
  poteau(m) {
    m.bo(0, 0, 0, 0.27, 2.92, 0.27, '#7a5434');
    m.so(0, 0, 0, 0.27, 2.92, 0.27, 'wood', 1);
  },
  // grille : on ne passe pas, mais les balles filent entre les barreaux
  grille(m, w = 2) {
    const n = Math.round(w / 0.22);
    for (let i = 0; i <= n; i++) {
      const x = -w / 2 + (i * w) / n;
      m.bo(x, 0, 0, 0.035, 2.9, 0.035, '#3a3f42');
      m.so(x, 0, 0, 0.05, 2.9, 0.05, 'steel', 1);
    }
    for (const y of [0.1, 1.1, 2.1]) m.bo(0, y, 0, w, 0.05, 0.05, '#3a3f42');
  },
  affiches(m, w = 1.3) {
    m.bo(0, 1.2, 0.02, w, 0.85, 0.03, '#b98d5c');
    for (let i = 0; i < 6; i++)
      m.bo(
        ((i % 3) - 1) * w * 0.3,
        1.28 + floor(i / 3) * 0.38,
        0.04,
        0.22 + hz(i, 1) * 0.08,
        0.28 + hz(i, 2) * 0.05,
        0.006,
        ['#efe6cc', '#e2d3a4', '#d8e0d8', '#e6c9b4'][i % 4],
        (hz(i, 4) - 0.5) * 0.12
      );
  },
  drapeau(m) {
    m.cy(0, 0, 0, 0.13, 0.05, '#b98a3a', 0.11, 9);
    m.cy(0, 0.05, 0, 0.018, 2.15, '#b98a3a', 0.018, 6);
    ['#2f4a86', '#ece6d4', '#a4382c'].forEach((c, i) => m.bo(0.1 + i * 0.13, 1.25, 0.02 * (i % 2), 0.14, 0.85, 0.03, c, 0.06));
  },
  coffreFort(m) {
    m.bo(0, 0, 0.32, 0.7, 1, 0.6, '#4a5a4c');
    m.bo(0, 0.1, 0.63, 0.58, 0.8, 0.02, '#5a6c5c');
    m.geo(new T.CylinderGeometry(0.09, 0.09, 0.05, 12), 0.1, 0.55, 0.66, '#c9ccc6', PI / 2);
    m.bo(-0.16, 0.48, 0.66, 0.04, 0.16, 0.04, '#c9ccc6');
    m.so(0, 0, 0.32, 0.7, 1, 0.62, 'steel');
  },
  /* église, garage, jardin */
  autel(m) {
    m.bo(0, 0, 0, 3.4, 0.14, 2.2, '#c9bea4');
    m.bo(0, 0.14, 0, 2.1, 0.86, 0.75, '#d9cfb6');
    m.bo(0, 1, 0, 2.3, 0.08, 0.95, '#efe6cc');
    m.bo(0, 0.5, 0.385, 0.8, 0.5, 0.02, '#8c3b2e');
    for (const s of [-1, 1]) {
      m.cy(s * 0.85, 1.08, 0, 0.06, 0.12, '#b98a3a', 0.04, 8);
      m.cy(s * 0.85, 1.2, 0, 0.028, 0.26, '#f3ecd8', 0.028, 7);
      m.bl(s * 0.85, 1.5, 0, 0.03, '#ffcf6a', 1.8, 6);
      m.feu?.(s * 0.85, 1.5, 0, 'cierge');
    }
    m.bo(0, 1.08, -0.1, 0.34, 0.04, 0.26, '#7d2f2a', 0, 0.2);
    m.so(0, 0.14, 0, 2.2, 0.95, 0.85, 'stone', 1);
  },
  bancEglise(m, w = 2) {
    m.bo(0, 0.4, 0, w, 0.05, 0.38, BOIS);
    m.bo(0, 0.45, -0.18, w, 0.48, 0.05, BOIS, 0, -0.1);
    m.bo(0, 0.9, -0.21, w + 0.04, 0.06, 0.1, BOISF);
    for (const s of [-1, 1]) {
      m.bo(s * (w / 2 - 0.03), 0, -0.02, 0.06, 0.95, 0.42, BOISF);
    }
    m.so(0, 0, 0, w, 0.45, 0.4);
    m.so(0, 0.45, -0.2, w, 0.5, 0.08);
  },
  vitrail(m, w = 1.1, h = 1.7, y = 2) {
    const l = ['#a4382c', '#d8a23a', '#3f6f9c', '#5f8a4a', '#7d4f86'];
    m.bo(0, y, 0.03, w, h, 0.05, '#4a4640');
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 5; j++)
        m.bo((i - 1) * w * 0.3, y + 0.06 + (j * (h - 0.1)) / 5, 0.06, w * 0.27, h / 5 - 0.05, 0.01, l[(i * 2 + j * 3) % 5]);
  },
  moteur(m) {
    m.bo(0, 0.45, 0, 0.7, 0.4, 0.45, '#5a6266');
    m.bo(0, 0.85, 0, 0.5, 0.12, 0.3, '#8c3b2e');
    for (let i = 0; i < 4; i++) m.cy(-0.22 + i * 0.15, 0.97, 0, 0.03, 0.08, '#c9ccc6', 0.03, 6);
    for (const s of [-1, 1]) for (const t of [-1, 1]) m.bo(s * 0.3, 0, t * 0.2, 0.05, 0.46, 0.05, '#a4412f', s * 0.12);
    m.so(0, 0, 0, 0.7, 0.98, 0.46, 'steel');
  },
  // mailles en losange tendues sous une perche, avec ses flotteurs
  filet(m, w = 1.6, h = 1.1, y = 1.15) {
    const f = '#a8976c';
    m.bo(0, y + h, 0.05, w + 0.24, 0.05, 0.05, BOISF);
    for (const s of [-1, 1])
      for (let c = 0.2; c < w + h - 0.1; c += 0.2) {
        // la diagonale u + t = c, coupée aux bords du filet
        const a = max(0, c - h),
          b = min(w, c),
          u = (a + b) / 2;
        m.bo(s * (u - w / 2), y + h - (c - u) - ((b - a) * Math.SQRT2) / 2, 0.05, 0.012, (b - a) * Math.SQRT2, 0.012, f, (-s * PI) / 4);
      }
    for (const s of [-1, 1]) m.bo((s * w) / 2, y, 0.05, 0.02, h, 0.02, f);
    m.bo(0, y, 0.05, w, 0.02, 0.02, f);
    for (let i = 0; i < 5; i++) m.bl(((i - 2) * w) / 4.4, y + h - 0.03, 0.09, 0.055, i % 2 ? '#c98a35' : '#a4412f', 1, 8);
  },
  cannes(m) {
    for (let i = 0; i < 4; i++) m.bo(i * 0.14, 0, 0.14, 0.022, 2.1, 0.022, i % 2 ? BOISC : BOIS, 0.05 * (i - 1.5), -0.06);
  },
  // étal de marché avec sa toile rayée
  marche(m, col = '#a4412f', p = 1) {
    m.bo(0, 0.72, 0, 2.5, 0.06, 1, BOISC);
    m.bo(0, 0.3, 0.48, 2.5, 0.42, 0.03, col);
    for (const s of [-1, 1]) for (const t of [-1, 1]) m.bo(s * 1.2, 0, t * 0.52, 0.07, t < 0 ? 2.35 : 2.1, 0.07, BOIS);
    for (let i = 0; i < 7; i++) m.bo(-1.2 + i * 0.4, 2.2, 0.06, 0.4, 0.035, 1.5, i % 2 ? '#ece2c8' : col, 0, 0.17);
    for (let i = 0; i < 4; i++) {
      const x = -0.93 + i * 0.62;
      m.bo(x, 0.78, 0.05, 0.54, 0.14, 0.66, BOIS, 0, 0.12);
      for (let j = 0; j < 9; j++)
        m.bl(
          x + ((j % 3) - 1) * 0.16,
          0.95 - floor(j / 3) * 0.02,
          -0.15 + floor(j / 3) * 0.2,
          0.085,
          ['#b9432f', '#c98a35', '#6f8a4c', '#d9b04a', '#8f5a7c'][(i + p) % 5],
          1,
          5
        );
    }
    m.so(0, 0, 0, 2.5, 0.8, 1);
    m.so(0, 2.18, 0.06, 2.8, 0.1, 1.5, 'bag');
  },
  // l'étal du marchand : comptoir, râtelier d'armes, caisses, une lanterne et sa pièce d'or qu'on voit de loin
  marchand(m) {
    const B = '#35506e',
      E = '#ece2c8',
      FER = '#3a4048';
    m.bo(0, 0, 0.45, 3, 0.94, 0.5, BOIS);
    m.bo(0, 0.94, 0.45, 3.2, 0.07, 0.72, BOISC);
    for (let i = 0; i < 6; i++) m.bo(-1.25 + i * 0.5, 0.1, 0.715, 0.5, 0.76, 0.03, i % 2 ? E : B);
    for (const s of [-1, 1]) {
      m.bo(s * 1.56, 0, 0.74, 0.09, 2.22, 0.09, BOISF);
      m.bo(s * 1.56, 0, -1.2, 0.09, 2.66, 0.09, BOISF);
      m.bo(s * 1.56, 0.94, -0.24, 0.06, 0.07, 1.9, BOISF);
    }
    for (let i = 0; i < 8; i++) m.bo(-1.4 + i * 0.4, 2.42, -0.16, 0.4, 0.04, 2.42, i % 2 ? E : B, 0, 0.21);
    for (let i = 0; i < 8; i++) m.bo(-1.4 + i * 0.4, 2.02, 1.03, 0.4, 0.17, 0.025, i % 2 ? E : B);
    // au fond, trois fusils accrochés
    m.bo(0, 0.45, -1.21, 3.06, 1.75, 0.05, BOISC);
    for (const [y, l, x] of [
      [1.92, 1.05, -0.7],
      [1.62, 0.8, -0.8],
      [1.9, 0.9, 0.75],
      [1.58, 1.1, 0.68]
    ]) {
      m.bo(x, y, -1.15, l, 0.045, 0.05, FER);
      m.bo(x - l * 0.2, y - 0.03, -1.15, l * 0.34, 0.11, 0.06, FER);
      m.bo(x - l * 0.44, y - 0.07, -1.15, l * 0.26, 0.13, 0.05, BOIS);
      m.bo(x - l * 0.08, y - 0.17, -1.15, 0.07, 0.16, 0.05, FER);
    }
    // sur le comptoir : une balance, des boîtes, des grenades dans leur caisse
    m.bo(-1.05, 1.01, 0.42, 0.66, 0.16, 0.44, '#5d6847');
    for (let i = 0; i < 6; i++) m.bl(-1.26 + (i % 3) * 0.21, 1.19, 0.32 + floor(i / 3) * 0.2, 0.075, '#4a5236', 1.1, 7);
    for (const [x, z, c] of [
      [0.95, 0.36, '#a4412f'],
      [1.22, 0.36, '#c9803a'],
      [1.08, 0.36, '#4f7a5c']
    ])
      m.bo(x, c === '#4f7a5c' ? 1.13 : 1.01, z, 0.24, 0.12, 0.17, c);
    m.bo(-1.2, 0, -0.75, 0.7, 0.55, 0.55, '#5d6847');
    m.bo(1.15, 0, -0.75, 0.75, 0.5, 0.6, BOIS);
    m.bo(1.1, 0.5, -0.75, 0.55, 0.4, 0.5, BOISC);
    // la pièce d'or, au-dessus de l'auvent
    m.bo(0, 2.5, -0.2, 0.07, 0.5, 0.07, BOISF);
    m.geo(new T.CylinderGeometry(0.36, 0.36, 0.09, 22).rotateX(PI / 2), 0, 3.3, -0.2, '#b57f22');
    m.geo(new T.CylinderGeometry(0.29, 0.29, 0.115, 22).rotateX(PI / 2), 0, 3.3, -0.2, '#e8b03c');
    m.bo(-0.06, 3.14, -0.2, 0.065, 0.33, 0.14, '#8a5c1a');
    m.bo(0.03, 3.4, -0.2, 0.18, 0.065, 0.14, '#8a5c1a');
    m.bo(0.01, 3.27, -0.2, 0.14, 0.06, 0.14, '#8a5c1a');
    // la lanterne, au bout de l'auvent
    m.bo(0.62, 1.94, 0.86, 0.02, 0.2, 0.02, FER);
    m.bo(0.62, 1.7, 0.86, 0.17, 0.03, 0.17, FER);
    m.bo(0.62, 1.73, 0.86, 0.12, 0.17, 0.12, '#f0d9a0');
    m.bo(0.62, 1.9, 0.86, 0.18, 0.04, 0.18, FER);
    m.feu?.(0.62, 1.81, 0.86, 'lanterne');
    m.so(0, 0, 0.45, 3.2, 1.01, 0.7, 'wood', 1);
    m.so(0, 0, -1.21, 3.2, 2.5, 0.12, 'wood', 1);
    for (const s of [-1, 1]) m.so(s * 1.56, 0, -0.24, 0.1, 1, 1.9, 'wood', 1);
    m.so(0, 0, -0.35, 0.62, 1.8, 0.5, 'bag', 1);
    m.so(0, 2.4, -0.16, 3.2, 0.12, 2.4, 'bag');
  },
  parasol(m, col = '#a4412f') {
    m.cy(0, 0, 0, 0.025, 2.35, BOISC, 0.025, 6);
    for (let i = 0; i < 8; i++) {
      const g = new T.CylinderGeometry(0.06, 1.25, 0.42, 2, 1, true, (i * PI) / 4, PI / 4);
      m.geo(g, 0, 2.28, 0, i % 2 ? '#ece2c8' : col);
      m.geo(
        new T.CylinderGeometry(1.25, 0.06, 0.42, 2, 1, true, (i * PI) / 4, PI / 4).scale(1, -1, 1),
        0,
        2.27,
        0,
        i % 2 ? '#d3c8ac' : '#7d3024'
      );
    }
  },
  lavoir(m) {
    m.bo(0, 0, 0, 5, 0.55, 3, '#b8a888');
    m.bo(0, 0.56, 0, 4.3, 0.012, 2.3, '#6fa3a8');
    for (const s of [-1, 1]) for (const t of [-1, 1]) m.bo(s * 2.35, 0, t * 1.35, 0.18, 2.5, 0.18, BOISF);
    for (const t of [-1, 1]) m.bo(0, 2.95, t * 0.95, 5.6, 0.1, 2.15, '#96573f', 0, t * 0.5);
    m.bo(0, 2.45, 1.35, 5, 0.16, 0.16, BOISF);
    m.bo(0, 2.45, -1.35, 5, 0.16, 0.16, BOISF);
    m.so(0, 0, 0, 5, 0.56, 3, 'stone', 1);
    for (const t of [-1, 1]) m.so(0, 2.6, t * 0.95, 5.6, 0.7, 1.9, 'stone', 1);
    for (const s of [-1, 1]) for (const t of [-1, 1]) m.so(s * 2.35, 0.56, t * 1.35, 0.2, 2, 0.2, 'wood', 1);
  },
  // appentis à bois
  bucher(m, w = 2.4) {
    for (const s of [-1, 1]) m.bo((s * w) / 2, 0, 0.7, 0.1, 1.8, 0.1, BOISF);
    m.bo(0, 1.85, 0.4, w + 0.4, 0.07, 1.15, '#8a5640', 0, 0.22);
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < Math.round(w / 0.26) - (j % 2); i++)
        m.rond(
          -w / 2 + 0.16 + i * 0.26 + (j % 2) * 0.13,
          0.14 + j * 0.23,
          0.36,
          0.12,
          0.62,
          ['#7a5434', '#8f6640', '#6b4a30'][(i + j) % 3],
          1,
          7
        );
    m.so(0, 0, 0.36, w, 1.25, 0.64);
  }
};
