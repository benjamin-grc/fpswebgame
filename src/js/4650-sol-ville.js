/* ---------- le sol d'une ville : rues, trottoirs, quais, sous-sols, par cases de cinquante centimètres ---------- */
// Tout est à angle droit. Chaque case a une sorte (ce qu'on voit) et une hauteur ; en dessous, il peut y avoir un sous-sol.
// Une rampe relie deux hauteurs en ligne droite, sous des marches. De là viennent le sol à dessiner, les murs des quais et des
// couloirs, et les boîtes invisibles qui empêchent de traverser une falaise.
const CASE = 0.5,
  NC_ = 480,
  BC_ = -120,
  // épaisseur de la dalle au-dessus d'un sous-sol
  DALLE = 0.35;
class Sol {
  // sortes : {nom: [matière, couleur]}
  constructor(sortes) {
    const n = NC_ * NC_;
    Object.assign(this, {
      sortes: Object.entries(sortes),
      s: new Uint8Array(n),
      h: new Float32Array(n),
      u: new Float32Array(n),
      r: new Uint8Array(n)
    });
    this.rampes = [null];
  }
  num(nom) {
    const k = this.sortes.findIndex(([n]) => n === nom);
    if (k < 0) throw new Error('sorte de sol inconnue : ' + nom);
    return k;
  }
  cases(x0, z0, x1, z1, f) {
    const a = v => Math.round((v - BC_) / CASE);
    for (let j = max(0, a(z0)); j < min(NC_, a(z1)); j++)
      for (let i = max(0, a(x0)); i < min(NC_, a(x1)); i++) f(j * NC_ + i, BC_ + (i + 0.5) * CASE, BC_ + (j + 0.5) * CASE);
  }
  // si : seulement les cases où si(x, z) est vrai
  rect(x0, z0, x1, z1, nom, h, si) {
    const k = this.num(nom);
    this.cases(x0, z0, x1, z1, (c, x, z) => {
      if (si && !si(x, z)) return;
      this.s[c] = k;
      if (h !== undefined) this.h[c] = h;
    });
  }
  sous(x0, z0, x1, z1, y) {
    this.cases(x0, z0, x1, z1, c => (this.u[c] = y));
  }
  // de y0 (en x0 ou z0) à y1 (en x1 ou z1), le long de l'axe donné
  rampe(x0, z0, x1, z1, axe, y0, y1) {
    this.rampes.push({x0, z0, x1, z1, axe, y0, y1, bas: min(y0, y1)});
    const n = this.rampes.length - 1;
    this.cases(x0, z0, x1, z1, c => (this.r[c] = n));
  }
  pente(n, x, z) {
    const r = this.rampes[n],
      t = r.axe === 'x' ? (x - r.x0) / (r.x1 - r.x0) : (z - r.z0) / (r.z1 - r.z0);
    return lerp(r.y0, r.y1, clamp(t, 0, 1));
  }
  case_(x, z) {
    const i = floor((x - BC_) / CASE),
      j = floor((z - BC_) / CASE);
    return i < 0 || j < 0 || i >= NC_ || j >= NC_ ? -1 : j * NC_ + i;
  }
  // où l'on marche : au fond du sous-sol s'il y en a un, car sa dalle, elle, est faite de boîtes
  haut(x, z) {
    const c = this.case_(x, z);
    if (c < 0) return 0;
    return this.r[c] ? this.pente(this.r[c], x, z) : this.u[c] || this.h[c];
  }
  // ce qu'on voit du ciel
  dessus(x, z) {
    const c = this.case_(x, z);
    return c < 0 ? 0 : this.r[c] ? this.pente(this.r[c], x, z) : this.h[c];
  }
  sorte(x, z) {
    const c = this.case_(x, z);
    return c < 0 ? '' : this.sortes[this.s[c]][0];
  }
  // plus grands rectangles de cases pareilles ; cle(c) : null là où il n'y a rien. pas : on coupe aux multiples de ce nombre de cases
  dalles(cle, pas, f) {
    const vu = new Uint8Array(NC_ * NC_);
    for (let J = 0; J < NC_; J += pas)
      for (let I = 0; I < NC_; I += pas)
        for (let j = J; j < J + pas; j++)
          for (let i = I; i < I + pas; i++) {
            const c = j * NC_ + i,
              k = vu[c] ? null : cle(c);
            if (k === null) continue;
            let a = i + 1,
              b = j + 1;
            while (a < I + pas && !vu[j * NC_ + a] && cle(j * NC_ + a) === k) a++;
            suite: for (; b < J + pas; b++) for (let q = i; q < a; q++) if (vu[b * NC_ + q] || cle(b * NC_ + q) !== k) break suite;
            for (let v = j; v < b; v++) vu.fill(1, v * NC_ + i, v * NC_ + a);
            f(c, BC_ + i * CASE, BC_ + j * CASE, BC_ + a * CASE, BC_ + b * CASE, I / pas + '_' + J / pas);
          }
  }
  // bords entre deux cases voisines : f(axe, position, début, fin, valeur), d'un seul tenant tant que juge(haute, basse) rend la même chose
  bords(juge, f) {
    for (const axe of ['x', 'z']) {
      const pas = axe === 'x' ? 1 : NC_,
        long = axe === 'x' ? NC_ : 1;
      for (let a = 1; a < NC_; a++)
        for (const sens of [1, -1]) {
          let d = 0,
            t = null;
          for (let k = 0; k <= NC_; k++) {
            const p = a * pas + k * long,
              v = k < NC_ ? (sens > 0 ? juge(p - pas, p) : juge(p, p - pas)) : null;
            if (v === t) continue;
            // la case haute est du côté des petits nombres quand sens vaut 1 : la face regarde vers les grands
            if (t !== null) f(axe, BC_ + a * CASE, BC_ + d * CASE, BC_ + k * CASE, t, sens);
            t = v;
            d = k;
          }
        }
    }
  }
  /* ---- à dessiner ---- */
  // lampes : [x, z] au plafond des sous-sols ; mur : couleur des quais
  dessiner(G, lampes) {
    const tas = new Map(),
      quad = (cle, a, b, c, d, n, col) => {
        if (!tas.has(cle)) tas.set(cle, [[], [], []]);
        const [P, N, K] = tas.get(cle);
        for (const p of [a, b, c, a, c, d]) {
          P.push(...p);
          N.push(...n);
          K.push(...(typeof col === 'function' ? col(p) : [col.r, col.g, col.b]));
        }
      },
      noms = this.sortes.map(([, [m, c]]) => [m, C(c)]);
    this.dalles(
      c => (this.r[c] ? null : this.s[c] * 1e4 + Math.round(this.h[c] * 100)),
      160,
      (c, x0, z0, x1, z1, q) => {
        const y = this.h[c],
          [m, col] = noms[this.s[c]];
        quad(m + '|' + q, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], col);
      }
    );
    // bordures, murs de quai, murs des escaliers ; au-dessus d'un sous-sol, seulement la tranche de la dalle
    const pied = c => (this.r[c] ? this.rampes[this.r[c]].bas : this.h[c]),
      face = (cle, axe, p, a, b, y0, y1, sens, col) => {
        const q = Math.floor((axe === 'x' ? p : (a + b) / 2) / 80) + '_' + Math.floor((axe === 'x' ? (a + b) / 2 : p) / 80),
          n = axe === 'x' ? [sens, 0, 0] : [0, 0, sens],
          pt = (t, y) => (axe === 'x' ? [p, y, t] : [t, y, p]),
          [u, v] = (axe === 'x') === sens > 0 ? [b, a] : [a, b];
        quad(cle + '|' + q, pt(u, y0), pt(v, y0), pt(v, y1), pt(u, y1), n, col);
      };
    const bassin = this.sortes.findIndex(([n]) => n === 'bassin'),
      kb = C('#cfc4ab'),
      kq = C('#b7a88c');
    this.bords(
      (h, b) => {
        if (this.r[h]) return null;
        const y1 = this.h[h],
          y0 = this.u[h] ? max(pied(b), y1 - DALLE) : pied(b);
        return y1 - y0 < 0.02 ? null : y0.toFixed(2) + ' ' + y1.toFixed(2) + (this.s[b] === bassin ? ' 1' : '');
      },
      (axe, p, a, b, v, sens) => {
        const [bas, haut, eau] = v.split(' ').map(Number);
        if (eau) return face('dalle', axe, p, a, b, bas, haut, sens, noms[bassin][1]);
        face(haut - bas < 0.4 && haut > -1 ? 'dalle' : 'pierre', axe, p, a, b, bas, haut, sens, haut - bas < 0.4 && haut > -1 ? kb : kq);
      }
    );
    // les sous-sols, plus clairs et plus chauds près des lampes
    const eclaire = col => p => {
        let e = 0;
        for (const [x, z] of lampes) e += 1 / (1 + (hypot(p[0] - x, p[1] + 0.5, p[2] - z) / 2.6) ** 2);
        return [col.r * (0.62 + e * 2.3), col.g * (0.62 + e * 2.1), col.b * (0.64 + e * 1.7)];
      },
      sol = eclaire(C('#8d8a82')),
      plaf = eclaire(C('#a5a196')),
      mur = eclaire(C('#b9b3a2')),
      bande = eclaire(C('#5f7a68'));
    this.dalles(
      c => (this.u[c] && !this.r[c] ? this.u[c] * 100 + this.h[c] : null),
      4,
      (c, x0, z0, x1, z1) => {
        const y = this.u[c],
          h = this.h[c] - DALLE;
        quad('sous', [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], sol);
        quad('sous', [x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], [0, -1, 0], plaf);
      }
    );
    this.bords(
      (h, b) => (this.u[b] && !this.r[b] && !this.u[h] && !this.r[h] && this.h[h] > this.u[b] + 0.05 ? this.u[b] : null),
      (axe, p, a, b, y, sens) => {
        for (let t = a; t < b - 0.01; t += 2) {
          const e = min(b, t + 2);
          face('sous', axe, p, t, e, y - 0.05, y + 1, sens, bande);
          face('sous', axe, p, t, e, y + 1, 0, sens, mur);
        }
      }
    );
    const sous = mat({vertexColors: true, abri: 1}, 'enduit'),
      mats = {};
    for (const [cle, l] of tas) {
      const n = cle.split('|')[0],
        m = new T.Mesh(
          geom(...l),
          n === 'sous' ? sous : (mats[n] ||= mat({vertexColors: true, roughness: n === 'asphalte' ? 0.86 : 0.94}, n))
        );
      m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      G.add(m);
    }
  }
  /* ---- à toucher ---- */
  boites() {
    const y = c => (this.r[c] ? 1e3 : this.u[c] || this.h[c]),
      rampeEn = (c, q) => {
        const i = c % NC_,
          j = (c - i) / NC_;
        return this.r[c] ? this.pente(this.r[c], BC_ + (i + 0.5) * CASE, BC_ + (j + 0.5) * CASE) : q;
      };
    this.bords(
      (h, b) => {
        // une rampe n'est jamais du côté haut : ce sont les murs autour d'elle qui retiennent
        if (this.r[h]) return null;
        const y1 = y(h),
          y0 = rampeEn(b, this.u[b] || this.h[b]);
        return y1 - y0 < 0.56 ? null : y0.toFixed(2) + ' ' + y1.toFixed(2);
      },
      (axe, p, a, b, v, sens) => {
        const [y0, y1] = v.split(' ').map(Number),
          q = p - sens * 0.25,
          h = y1 - y0 + 0.4;
        if (axe === 'x') box('pierre', q, y1 - h / 2, (a + b) / 2, 0.5, h, b - a, '#000', {ghost: 1, hard: 1});
        else box('pierre', (a + b) / 2, y1 - h / 2, q, b - a, h, 0.5, '#000', {ghost: 1, hard: 1});
      }
    );
    // les dalles, au-dessus de la tête
    this.dalles(
      c => (this.u[c] && !this.r[c] ? Math.round(this.h[c] * 100) : null),
      24,
      (c, x0, z0, x1, z1) =>
        box('stone', (x0 + x1) / 2, this.h[c] - DALLE / 2, (z0 + z1) / 2, x1 - x0, DALLE, z1 - z0, '#000', {ghost: 1, hard: 1})
    );
  }
}
