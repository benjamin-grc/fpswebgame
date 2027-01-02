// Contrôle des maisons et des autres bâtiments du village, dans la page du jeu : entrées, passages, fenêtres et escaliers dégagés, meubles qui ne se
// rentrent pas dedans, pièces toutes accessibles à pied. Renvoie la liste des problèmes, vide si tout va bien.
export const plans = () => {
  const g = window.__g,
    pb = [],
    // demi-largeur d'un passage où l'on court sans s'accrocher ; les épaules du joueur font 34 cm
    AISE = 0.45,
    sol = f => base + (f ? f * 3 + 0.2 : 0.06),
    dans = (e, x, z, r = 0) => {
      const dx = x - e.x,
        dz = z - e.z;
      return Math.abs(dx * e.c - dz * e.s) < e.hx + r && Math.abs(dx * e.s + dz * e.c) < e.hz + r;
    };
  // à la montagne, chaque maison a son propre niveau
  let base = 0;
  for (const b of g.blds) {
    if (!b.etages) continue;
    base = b.base || 0;
    const {L, D} = b.etages[0],
      nb = b.F,
      cloi = [0, 1, 2, 3].map(r => b.etages.flatMap(e => g.refends({L, D, cloisons: e.cloisons})[r])),
      dit = (f, ...a) => pb.push([b.nom, b.x, b.z, 'étage ' + f, ...a].join(' ')),
      // obstacles d'un étage entre deux hauteurs
      entre = (f, h0, h1) =>
        b.all.filter(e => e.on && !e.porte && !(e.wall && !e.nom) && e.y + e.hy > sol(f) + h0 && e.y - e.hy < sol(f) + h1),
      zone = (l, u0, v0, u1, v1) => {
        const vus = new Set();
        for (let u = u0; u <= u1 + 1e-6; u += 0.1)
          for (let v = v0; v <= v1 + 1e-6; v += 0.1) {
            const [x, z] = b.monde(u, v);
            for (const e of l) if (!vus.has(e) && dans(e, x, z)) vus.add(e);
          }
        return [...vus].map(e => e.nom || e.m);
      };
    for (let f = 0; f < nb; f++) {
      const p = b.etages[f],
        bas = entre(f, 0.25, 1.7),
        haut = entre(f, 1.15, 2.05),
        buts = [];
      if (p) {
        // portes et fenêtres des façades
        p.ouv.forEach((t, r) =>
          [...t].forEach((s, i) => {
            // une fenêtre n'est pas toujours au milieu de son panneau
            const q =
                (i - (t.length - 1) / 2) * 2 +
                (s === 'f'
                  ? g.calage(
                      b.etages.map(e => e.ouv[r]),
                      cloi[r],
                      i
                    )
                  : 0),
              [u, v] = [
                [q, D],
                [L, -q],
                [-q, -D],
                [-L, q]
              ][r],
              [du, dv] = [
                [0, -1],
                [-1, 0],
                [0, 1],
                [1, 0]
              ][r],
              rect = (l, large, a, c) => {
                const x0 = u + du * a,
                  x1 = u + du * c,
                  z0 = v + dv * a,
                  z1 = v + dv * c;
                return zone(
                  l,
                  Math.min(x0, x1) - (du ? 0 : large),
                  Math.min(z0, z1) - (dv ? 0 : large),
                  Math.max(x0, x1) + (du ? 0 : large),
                  Math.max(z0, z1) + (dv ? 0 : large)
                );
              };
            if (s === 'P') {
              const o = rect(bas, 0.8, 0.45, 1.7);
              if (o.length) dit(f, 'entrée gênée', u, v, o);
              buts.push([u + du * 0.9, v + dv * 0.9, 'porte ' + u + ',' + v]);
            }
            if (s === 'f' || s === 'V') {
              const o = rect(haut, s === 'f' ? 0.55 : 0.75, 0.45, 0.9);
              if (o.length) dit(f, 'fenêtre bouchée', u, v, o);
            }
          })
        );
        for (const [u0, v0, u1, v1, ...portes] of p.cloisons)
          for (const q of portes) {
            const [a, l] = Array.isArray(q) ? q : [q, 1.4],
              axe = u0 === u1,
              w = l / 2 - 0.1,
              o = axe ? zone(bas, u0 - 1.2, a - w, u0 + 1.2, a + w) : zone(bas, a - w, v0 - 1.2, a + w, v0 + 1.2);
            if (o.length) dit(f, 'passage gêné', axe ? u0 : a, axe ? a : v0, o);
            for (const s of [-0.7, 0.7]) buts.push(axe ? [u0 + s, a, 'passage ' + u0 + ',' + a] : [a, v0 + s, 'passage ' + a + ',' + v0]);
          }
      }
      // escalier : départ, arrivée, et rien en travers à hauteur d'homme
      const E = b.vol,
        // milieu de la marche k, et sa hauteur
        marche = k => [E.v0 - (k + 0.5) * E.g, sol(f) + ((sol(f + 1) - sol(f)) * (k + 1)) / E.n];
      if (f < nb - 1) {
        const o = zone(bas, E.bord - 1, E.v0 + 0.15, E.bord + E.l - 0.1, E.v0 + 1.1);
        if (o.length) dit(f, 'départ d’escalier gêné', o);
        buts.push([E.u, E.v0 + 0.6, 'escalier']);
        for (let k = 0; k < E.n; k++) {
          const [v, t] = marche(k),
            [x, z] = b.monde(E.u, v);
          for (const u of [-0.55, 0, 0.55]) {
            const [X, Z] = b.monde(E.u + u, v);
            for (const d of g.cur.vis) {
              const c = Math.cos(d[7]),
                q = Math.sin(d[7]),
                x = X - d[0],
                y = Z - d[2];
              if (
                Math.abs(x * c - y * q) < d[3] / 2 &&
                Math.abs(x * q + y * c) < d[5] / 2 &&
                d[1] + d[4] / 2 > t + 0.1 &&
                d[1] - d[4] / 2 < t + 1.8
              )
                dit(f, 'poutre en travers de l’escalier, marche', k);
            }
          }
          for (const e of b.all)
            if (e.on && !e.porte && dans(e, x, z, 0.34) && e.y + e.hy > t + 0.52 && e.y - e.hy < t + 1.8)
              dit(f, 'escalier bouché, marche', k, e.nom || e.m);
        }
      }
      if (f) {
        const o = zone(bas, E.bord - 0.9, E.v1 + 0.1, E.bord - 0.15, E.v1 + 0.9);
        if (o.length) dit(f, 'arrivée d’escalier gênée', o);
        buts.push([E.bord - 0.6, E.v1 + 0.5, 'arrivée']);
      }
      // meubles les uns dans les autres, ou dans un mur
      const l = b.all.filter(e => e.on && e.y - e.hy > sol(f) - 0.15 && e.y - e.hy < sol(f) + 2.6 && !e.porte);
      for (const e of l) {
        if (!e.nom || e.nom === 'poteau') continue;
        for (const q of l) {
          if (q === e || (q.nom && l.indexOf(q) < l.indexOf(e)) || (e.avec && e.avec.includes(q)) || (q.avec && q.avec === e.avec))
            continue;
          if (e.y - e.hy > q.y + q.hy - 0.04 || q.y - q.hy > e.y + e.hy - 0.04) continue;
          let n = 0;
          for (let i = -4; i <= 4; i++)
            for (let j = -4; j <= 4; j++) {
              const x = (i / 4) * (e.hx - 0.06),
                z = (j / 4) * (e.hz - 0.06);
              if (e.hx > 0.06 && e.hz > 0.06 && dans(q, e.x + x * e.c + z * e.s, e.z - x * e.s + z * e.c, -0.02)) n++;
            }
          if (n)
            dit(
              f,
              e.nom,
              'dans',
              q.nom || q.m,
              [e.x - b.x, e.z - b.z].map(a => +a.toFixed(1))
            );
        }
      }
      // à pied, d'une porte à l'autre : grille de 20 cm, largeur d'épaules comprise ; on ne compte pas sur le saut
      const P = 0.2,
        nu = Math.round((2 * L) / P),
        nv = Math.round((2 * D) / P),
        ko = new Uint8Array(nu * nv);
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          const u = -L + (i + 0.5) * P,
            v = -D + (j + 0.5) * P,
            [x, z] = b.monde(u, v);
          if (bas.some(e => dans(e, x, z, AISE)) || (f && u > E.bord && v > E.v1 - 0.1 && v < E.t0)) ko[j * nu + i] = 1;
        }
      // les murs extérieurs, à part
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          const u = -L + (i + 0.5) * P,
            v = -D + (j + 0.5) * P;
          if (Math.abs(u) > L - 0.4 - AISE || Math.abs(v) > D - 0.4 - AISE) ko[j * nu + i] = 1;
        }
      const cas = ([u, v]) => Math.floor((v + D) / P) * nu + Math.floor((u + L) / P),
        vu = new Uint8Array(nu * nv),
        pile = [];
      const d0 = buts.find(q => /escalier|arrivée/.test(q[2])) || buts[0];
      if (!d0) continue;
      pile.push(cas(d0));
      vu[pile[0]] = 1;
      while (pile.length) {
        const c = pile.pop(),
          i = c % nu;
        for (const [q, ok] of [
          [c - 1, i > 0],
          [c + 1, i < nu - 1],
          [c - nu, c >= nu],
          [c + nu, c < nu * nv - nu]
        ])
          if (ok && !vu[q] && !ko[q]) {
            vu[q] = 1;
            pile.push(q);
          }
      }
      for (const q of buts) if (!vu[cas(q)]) dit(f, 'inaccessible :', q[2], q[0].toFixed(1), q[1].toFixed(1));
      let libre = 0,
        perdu = 0;
      for (let c = 0; c < ko.length; c++)
        if (!ko[c]) {
          libre++;
          if (!vu[c]) perdu++;
        }
      if (perdu / libre > 0.06) dit(f, 'recoins perdus', Math.round((perdu / libre) * 100) + ' %');
    }
  }
  // tous les bâtiments, avec ou sans plan : du mur à chaque angle, à hauteur d'œil ; une fenêtre ou une porte ne touche jamais le coin
  for (const b of g.blds)
    for (let f = 0; f < b.F; f++) {
      const murs = b.w.filter(e => e.on && e.y - e.hy < (b.base || 0) + f * 3 + 1.6 && e.y + e.hy > (b.base || 0) + f * 3 + 1.6);
      if (!murs.length) continue;
      for (const s of [-1, 1])
        for (const t of [-1, 1])
          for (const d of [0.1, 0.45])
            for (const [x, z] of [
              [b.x + s * (b.nx - 0.2), b.z + t * (b.nz - d)],
              [b.x + s * (b.nx - d), b.z + t * (b.nz - 0.2)]
            ])
              if (!murs.some(e => dans(e, x, z, 0.01)))
                pb.push([b.nom || 'bâtiment', b.x, b.z, 'étage ' + f, 'ouverture dans un angle', x.toFixed(1), z.toFixed(1)].join(' '));
    }
  // ce que chaque meuble dessine, triangle par triangle : rien d'accroché devant une fenêtre, rien sur le chemin d'une porte
  const traces = new Map(),
    trace = b => {
      if (!traces.has(b))
        traces.set(
          b,
          (b.meubles || []).map(({nom, r, i, j}) => {
            const t = [];
            for (let k = i; k < j; k += 3) {
              const q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
              for (let e = 0; e < 3; e++) {
                const n = r.I[k + e] * 3,
                  [x, z] = r.monde(r.P[n], r.P[n + 2]);
                [x, r.P[n + 1] + (b.base || 0), z].forEach((v, a) => {
                  q[a] = Math.min(q[a], v);
                  q[a + 3] = Math.max(q[a + 3], v);
                });
              }
              t.push(q);
            }
            return {nom, t};
          })
        );
      return traces.get(b);
    };
  for (const b of g.blds)
    for (const [x, y, z, ox, oz, large] of b.baies || []) {
      const l = large / 2 - 0.03,
        entre_ = (a, c) => [Math.min(a, c), Math.max(a, c)],
        [x0, x1] = ox ? entre_(x - ox * 0.2, x - ox * 0.75) : [x - l, x + l],
        [z0, z1] = oz ? entre_(z - oz * 0.2, z - oz * 0.75) : [z - l, z + l];
      for (const {nom, t} of trace(b)) {
        const v = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9],
          r = [x0, y - 0.45, z0, x1, y + 0.55, z1];
        for (const q of t)
          if ([0, 1, 2].every(k => q[k] < r[k + 3] && q[k + 3] > r[k]))
            for (let k = 0; k < 3; k++) {
              v[k] = Math.min(v[k], Math.max(q[k], r[k]));
              v[k + 3] = Math.max(v[k + 3], Math.min(q[k + 3], r[k + 3]));
            }
        const aire = Math.max(0, ox ? v[5] - v[2] : v[3] - v[0]) * Math.max(0, v[4] - v[1]);
        if (aire > 0.08)
          pb.push([b.nom || 'bâtiment', b.x, b.z, nom, 'devant une fenêtre', x.toFixed(1), y.toFixed(1), z.toFixed(1)].join(' '));
      }
    }
  for (const p of g.portes) {
    const vus = new Set();
    for (const e of p.v) {
      const [x, z, s, w] = e.gond;
      for (let a = 0.1; a <= e.angle + 0.001; a += 0.09) {
        const dx = -s * p.tx * Math.cos(a) + p.nx * Math.sin(a),
          dz = -s * p.tz * Math.cos(a) + p.nz * Math.sin(a);
        for (let k = 0.12; k < w; k += 0.05) {
          const X = x + dx * k,
            Z = z + dz * k;
          for (const {nom, t} of trace(p.b))
            if (nom !== 'tapis' && t.some(q => X > q[0] && X < q[3] && Z > q[2] && Z < q[5] && q[4] > p.y + 0.05 && q[1] < p.y + 2.05))
              vus.add(nom);
        }
      }
    }
    if (vus.size)
      pb.push(
        [p.b.nom || 'bâtiment', p.b.x, p.b.z, 'porte qui traverse', p.x.toFixed(1), p.y.toFixed(1), p.z.toFixed(1), ...vus].join(' ')
      );
  }
  // derrière chaque porte d'entrée : la place d'entrer, et des battants qui ne restent pas en travers
  for (const p of g.portes) {
    if (p.v.length < 2) continue;
    const vus = new Set();
    for (let d = 0.1; d < 1.5; d += 0.15)
      for (let t = -0.75; t <= 0.76; t += 0.15)
        for (const e of p.b.all)
          if (
            e.on &&
            !e.porte &&
            e.y + e.hy > p.y + 0.3 &&
            e.y - e.hy < p.y + 1.7 &&
            dans(e, p.x + p.nx * d + p.tx * t, p.z + p.nz * d + p.tz * t)
          )
            vus.add(e.nom || e.m);
    if (vus.size) pb.push([p.b.nom || 'bâtiment', p.b.x, p.b.z, 'entrée encombrée', p.x.toFixed(1), p.z.toFixed(1), ...vus].join(' '));
  }
  // dehors, devant chaque porte d'entrée : deux mètres libres
  for (const p of g.portes) {
    if (p.v.length < 2) continue;
    const vus = new Set();
    for (let d = 0.6; d < 1.95; d += 0.15)
      for (let t = -0.6; t <= 0.6; t += 0.2) {
        const x = p.x - p.nx * d + p.tx * t,
          z = p.z - p.nz * d + p.tz * t,
          h = g.H(x, z);
        for (const e of g.cur.bx)
          if (e.on && !e.porte && e.y + e.hy > h + 0.55 && e.y - e.hy < h + 1.7 && dans(e, x, z)) vus.add(e.nom || e.m);
      }
    if (vus.size) pb.push([p.b.nom, p.b.x, p.b.z, 'étage 0 seuil encombré', p.x.toFixed(1), p.z.toFixed(1), ...vus].join(' '));
  }
  return pb;
};
