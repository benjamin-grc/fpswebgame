/* ---------- immeubles de ville : ceux où l'on n'entre pas, et les étages fermés au-dessus des maisons où l'on entre ---------- */
// Une seule boîte arrête les balles ; tout le reste est de l'ornement : fenêtres, balcons, devantures, corniches, toits de zinc et d'ardoise.
// A : l'atelier de la carte (4648-chantier.js)
const PIERRES = ['#e6d8ba', '#dccba8', '#e9dfc8', '#d6c5a4', '#e2cfae', '#d9cdb6'],
  CREPIS = ['#e3bd86', '#d79f7c', '#b3c0b0', '#e2b9a4', '#e9e0c8', '#a9b9c2', '#d8c08a', '#c98f74'],
  DEVANTURES = ['#7d2f2a', '#2f5560', '#3f5f45', '#8a6a34', '#4a4058', '#9a4a30', '#35506e', '#5d4a3a'],
  VOLETS = ['#7f9a94', '#9db0a2', '#8a9cab', '#b3a48a', '#6f7f6a'];
function immeubles(M, A) {
  const {deco, toit, FP} = A,
    YA = [0, PI / 2, PI, -PI / 2],
    NX = [0, 1, 0, -1],
    NZ = [1, 0, -1, 0],
    LX = [
      [1, 0],
      [0, -1],
      [-1, 0],
      [0, 1]
    ];
  M.pleins = [];
  M.vitres = [];
  // o : n, étages ; y0, pied ; f, les côtés qu'on voit ('seno') ; dos, ceux qui n'ont que de simples fenêtres ; nu, ceux dont le bas est aveugle ; m, matière ; col ;
  // toit : 'mansart', 'pente', 'plat' (acces : on y marche) ; rdc : 'boutique', 'porte', 'mur' ; sto, couleur des boutiques ; bal, balcons ; vol, volets
  return (x0, z0, x1, z1, o = {}) => {
    const cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2,
      w = x1 - x0,
      l = z1 - z0,
      k = q => hz(cx, cz, q),
      un = (t, q) => t[floor(k(q) * t.length)],
      n = o.n || 4,
      y0 = o.y0 || 0,
      h = n * 3,
      y1 = y0 + h,
      m = o.m || (k(1) < 0.66 ? 'enduit' : 'pierre'),
      col = o.col || (m === 'pierre' ? un(PIERRES, 2) : un(CREPIS, 2)),
      cadre = o.cadre || '#efe6d0',
      vus = [...(o.f ?? 'seno')].map(c => 'seno'.indexOf(c)),
      dos = [...(o.dos || '')].map(c => 'seno'.indexOf(c)),
      sorte = o.toit || 'mansart',
      rdc = y0 ? '' : o.rdc || (k(3) < 0.72 ? 'boutique' : 'porte'),
      sto = o.sto || un(DEVANTURES, 4),
      vol = o.vol ?? (m === 'enduit' && k(5) < 0.55 ? un(VOLETS, 6) : 0),
      bal = o.bal ?? k(7) < 0.7,
      b = {x: cx, z: cz, toits: []};
    box(m, cx, y0 + h / 2, cz, w, h, l, col, {hard: 1});
    M.pleins.push([x0, z0, x1, z1]);
    FP.push([x0, z0, x1, z1]);
    for (const s of [...vus, ...dos]) {
      const simple = dos.includes(s),
        q = s % 2,
        L = q ? l : w,
        R_ = (q ? w : l) / 2,
        // une boîte sur la façade : u de gauche à droite, vu de la rue
        p = (mt, u, y, a, e, d, out, c, rx = 0) =>
          deco(mt, cx + NX[s] * (R_ + out) + LX[s][0] * u, y, cz + NZ[s] * (R_ + out) + LX[s][1] * u, a, e, d, c, YA[s], rx),
        vitre = (u, y, a, e, out = 0.05) => {
          const r = R_ + out + 0.012;
          p('verre', u, y, a, e, 0.08, out, '#46566a');
          M.vitres.push([cx + NX[s] * r + LX[s][0] * u, y, cz + NZ[s] * r + LX[s][1] * u, a - 0.02, e - 0.02, YA[s]]);
        },
        nb = max(1, Math.round((L - 0.5) / 2.3)),
        pas = (L - 0.5) / nb,
        ou = i => (i - (nb - 1) / 2) * pas;
      for (let f = 0; f < n; f++) {
        const y = y0 + f * 3;
        if (!f && ((rdc && !simple) || (o.nu || '').includes('seno'[s]))) continue;
        const noble = !simple && bal && (f === 1 || f === n - 1) && n > 2 && !(y0 && f === 0 && n < 3),
          a = simple ? 0.9 : 1.05,
          e = simple ? 1.25 : 1.75,
          yc = simple ? y + 1.65 : y + 1.62;
        for (let i = 0; i < nb; i++) {
          const u = ou(i);
          p('stone', u, yc, a + 0.3, e + 0.28, 0.1, 0.02, cadre);
          vitre(u, yc, a, e);
          p('wood', u, yc, 0.07, e, 0.06, 0.085, '#efe8d6');
          if (simple) continue;
          p('wood', u, yc + 0.28, a, 0.06, 0.06, 0.085, '#efe8d6');
          p('stone', u, y + 0.68, a + 0.42, 0.1, 0.26, 0.08, cadre);
          if (vol && !noble) for (const t of [-1, 1]) p('wood', u + t * (a * 0.5 + 0.34), yc, 0.46, e, 0.07, 0.05, vol);
          // garde-corps de la fenêtre
          if (!noble) {
            p('steel', u, y + 1.22, a + 0.08, 0.05, 0.05, 0.13, '#2b323c');
            for (const t of [-0.3, 0, 0.3]) p('steel', u + t, y + 0.97, 0.035, 0.46, 0.035, 0.13, '#2b323c');
          }
        }
        if (noble) {
          // un balcon d'un bout à l'autre
          p('stone', 0, y + 0.42, L - 0.5, 0.16, 0.62, 0.3, cadre);
          for (let i = 0; i <= nb; i++) p('stone', (i - nb / 2) * pas * 0.94, y + 0.24, 0.16, 0.3, 0.4, 0.2, cadre);
          for (const v of [0.62, 1.32]) p('steel', 0, y + v, L - 0.56, 0.05, 0.05, 0.56, '#2b323c');
          for (let i = 0, c = Math.round(L / 0.42); i <= c; i++)
            p('steel', (i - c / 2) * ((L - 0.6) / c), y + 0.97, 0.035, 0.7, 0.035, 0.56, i % 6 ? '#2b323c' : '#20262e');
          for (const t of [-1, 1]) for (const v of [0.62, 1.32]) p('steel', t * (L / 2 - 0.28), y + v, 0.05, 0.05, 0.56, 0.28, '#2b323c');
        }
        if (f && !simple) p('stone', 0, y - 0.02, L, 0.12, 0.12, 0.03, cadre);
      }
      // le rez-de-chaussée
      if (rdc === 'boutique' && !simple) {
        const nm = max(1, Math.round(L / 5.6)),
          lm = L / nm;
        for (let i = 0; i < nm; i++) {
          const u = (i - (nm - 1) / 2) * lm,
            c = nm > 1 ? DEVANTURES[floor(hz(cx + i * 3, cz + s, 8) * DEVANTURES.length)] : sto,
            W = lm - 0.5,
            g = hz(cx + i, cz - s, 9) < 0.5 ? -1 : 1,
            lp = 1.05,
            lv = W - lp - 0.55;
          p('wood', u, 1.44, W, 2.88, 0.14, 0.03, c);
          vitre(u - (g * (lp + 0.2)) / 2, 1.5, lv, 1.78, 0.09);
          p('wood', u - (g * (lp + 0.2)) / 2, 1.5, 0.06, 1.78, 0.06, 0.14, c);
          p('wood', u - (g * (lp + 0.2)) / 2, 0.36, lv, 0.44, 0.06, 0.1, clair(c, 0.8));
          vitre(u + g * (W / 2 - lp / 2 - 0.14), 1.24, lp - 0.24, 2.0, 0.09);
          p('wood', u + g * (W / 2 - lp / 2 - 0.14), 0.24, lp - 0.2, 0.44, 0.07, 0.12, clair(c, 0.8));
          p('steel', u + g * (W / 2 - lp - 0.02), 1.15, 0.05, 0.3, 0.07, 0.14, '#c9a45a');
          p('wood', u, 2.66, W + 0.06, 0.46, 0.2, 0.09, clair(c, 0.86));
          p('stone', u, 2.93, W + 0.16, 0.1, 0.34, 0.14, cadre);
          if (hz(cx - i, cz + s, 10) < 0.55)
            for (let r = 0, t = Math.round(W / 0.45); r < t; r++)
              p('bag', (r - (t - 1) / 2) * (W / t) + u, 2.5, W / t, 0.05, 1.25, 0.66, r % 2 ? '#efe4ca' : c, 0.36);
        }
      } else if (rdc && !simple) {
        // porte cochère au milieu, fenêtres à barreaux de part et d'autre
        const mi = floor(nb / 2);
        for (let i = 0; i < nb; i++) {
          const u = ou(i);
          if (i === mi && rdc === 'porte') {
            p('stone', u, 1.35, 1.96, 2.7, 0.14, 0.03, cadre);
            p('wood', u, 1.24, 1.5, 2.48, 0.1, 0.07, sto);
            for (const t of [-1, 1]) for (const v of [0.6, 1.7]) p('wood', u + t * 0.37, v, 0.52, 0.8, 0.05, 0.12, clair(sto, 1.25));
            p('steel', u + 0.1, 1.15, 0.06, 0.24, 0.06, 0.15, '#c9a45a');
            p('stone', u, 0.05, 1.9, 0.12, 0.5, 0.2, cadre);
            continue;
          }
          if (rdc === 'mur' && i % 2) continue;
          p('stone', u, 1.7, 1.3, 1.5, 0.1, 0.02, cadre);
          vitre(u, 1.7, 1, 1.25);
          for (const t of [-0.3, 0, 0.3]) p('steel', u + t, 1.7, 0.035, 1.25, 0.035, 0.12, '#2b323c');
        }
        p('stone', 0, 0.22, L, 0.44, 0.12, 0.02, '#bfb096');
      }
      if (!simple) {
        if (!y0) p('stone', 0, 3.02, L + 0.06, 0.2, 0.22, 0.05, cadre);
        p('stone', 0, y1 - 0.16, L + 0.2, 0.32, 0.34, 0.1, cadre);
        if (y0 || n > 2) p('stone', 0, y1 - 0.42, L + 0.06, 0.12, 0.16, 0.04, cadre);
      }
    }
    if (sorte === 'mansart') {
      const H = o.comble || 2.5,
        r = 1.05,
        voit = c => vus.includes('seno'.indexOf(c)) || dos.includes('seno'.indexOf(c)),
        [a, c, d, e] = [x0 + (voit('o') ? r : 0), z0 + (voit('n') ? r : 0), x1 - (voit('e') ? r : 0), z1 - (voit('s') ? r : 0)],
        pans = new Mk(),
        haut = new Mk(),
        P = [],
        N = [],
        face = (p, q, t, u) => {
          const v = V()
            .crossVectors(V(...q).sub(V(...p)), V(...t).sub(V(...p)))
            .normalize();
          for (const i of [p, q, t, p, t, u]) {
            P.push(...i);
            N.push(v.x, v.y, v.z);
          }
        };
      // du côté des voisins, le pan est droit
      face([x0, y1, z1], [x1, y1, z1], [d, y1 + H, e], [a, y1 + H, e]);
      face([x1, y1, z0], [x0, y1, z0], [a, y1 + H, c], [d, y1 + H, c]);
      face([x1, y1, z1], [x1, y1, z0], [d, y1 + H, c], [d, y1 + H, e]);
      face([x0, y1, z0], [x0, y1, z1], [a, y1 + H, e], [a, y1 + H, c]);
      pans.add(geom(P, N), 'x');
      toit(k(11) < 0.62 ? 'ardoise' : 'zinc', b, pans, k(11) < 0.62 ? '#66748a' : '#8795a0');
      // le haut du toit, presque plat
      const mx = (a + d) / 2,
        mz = (c + e) / 2,
        t = d - a > e - c,
        F = 0.9,
        P2 = [],
        N2 = [],
        tri = (...pts) => {
          const v = V()
            .crossVectors(V(...pts[1]).sub(V(...pts[0])), V(...pts[2]).sub(V(...pts[0])))
            .normalize();
          for (let i = 2; i < pts.length; i++)
            for (const j of [pts[0], pts[i - 1], pts[i]]) {
              P2.push(...j);
              N2.push(v.x, v.y, v.z);
            }
        },
        Y = y1 + H;
      if (t) {
        tri([a, Y, e], [d, Y, e], [d, Y + F, mz], [a, Y + F, mz]);
        tri([d, Y, c], [a, Y, c], [a, Y + F, mz], [d, Y + F, mz]);
        tri([d, Y, e], [d, Y, c], [d, Y + F, mz]);
        tri([a, Y, c], [a, Y, e], [a, Y + F, mz]);
      } else {
        tri([d, Y, e], [d, Y, c], [mx, Y + F, c], [mx, Y + F, e]);
        tri([a, Y, c], [a, Y, e], [mx, Y + F, e], [mx, Y + F, c]);
        tri([a, Y, e], [d, Y, e], [mx, Y + F, e]);
        tri([d, Y, c], [a, Y, c], [mx, Y + F, c]);
      }
      haut.add(geom(P2, N2), 'x');
      toit('zinc', b, haut, '#8f9ba3');
      // lucarnes
      for (const s of vus) {
        const q = s % 2,
          L = q ? l : w,
          R_ = (q ? w : l) / 2 - 0.5,
          nb = max(1, Math.round((L - 0.5) / 2.3)),
          pas = (L - 0.5) / nb;
        for (let i = 0; i < nb; i++) {
          if (nb > 2 && (i + (nb % 2)) % 2) continue;
          const u = (i - (nb - 1) / 2) * pas,
            p = (mt, y, a, e_, d_, out, c_) =>
              deco(mt, cx + NX[s] * (R_ + out) + LX[s][0] * u, y1 + y, cz + NZ[s] * (R_ + out) + LX[s][1] * u, a, e_, d_, c_, YA[s]);
          p('zinc', 1.02, 1.3, 1.6, 1, 0.02, '#8f9ba3');
          p('stone', 0.98, 1.1, 1.42, 0.1, 0.52, cadre);
          p('verre', 0.98, 0.78, 1.12, 0.08, 0.56, '#46566a');
          p('wood', 0.98, 0.06, 1.12, 0.06, 0.59, '#efe8d6');
          p('zinc', 1.88, 1.5, 0.12, 1.24, 0.1, '#74828a');
          M.vitres.push([cx + NX[s] * (R_ + 0.572) + LX[s][0] * u, y1 + 0.98, cz + NZ[s] * (R_ + 0.572) + LX[s][1] * u, 0.76, 1.1, YA[s]]);
        }
      }
      // souches de cheminées, contre les murs mitoyens
      for (const g of k(12) < 0.5 ? [-1, 1] : [k(13) < 0.5 ? -1 : 1]) {
        const x = w > l ? cx + g * (w / 2 - 0.5) : cx,
          z = w > l ? cz : cz + g * (l / 2 - 0.5);
        deco('brique', x, y1 + H + 0.5, z, w > l ? 0.7 : 2.2, 2.8, w > l ? 2.2 : 0.7, '#b07a5c');
        deco('stone', x, y1 + H + 1.93, z, w > l ? 0.84 : 2.34, 0.1, w > l ? 2.34 : 0.84, '#cbbd9d');
        for (const t of [-0.75, -0.25, 0.25, 0.75])
          deco('stone', x + (w > l ? 0 : t), y1 + H + 2.2, z + (w > l ? t : 0), 0.22, 0.46, 0.22, '#b5623f');
      }
    } else if (sorte === 'pente') {
      const ax = o.faite ? o.faite === 'x' : w >= l,
        S_ = (ax ? l : w) / 2,
        Lr = (ax ? w : l) / 2,
        sl = o.sl || 0.78,
        H = S_ * sl,
        an = Math.atan(sl),
        sL = hypot(S_ + 0.4, (S_ + 0.4) * sl),
        pans = new Mk(),
        pi = new Mk();
      for (const s of [-1, 1]) {
        const u = ((S_ + 0.4) / 2) * s;
        pans.add(
          new T.BoxGeometry(ax ? Lr * 2 + 0.7 : sL, 0.16, ax ? sL : Lr * 2 + 0.7),
          'x',
          ax ? cx : cx + u,
          y1 + (S_ - abs(u)) * sl + 0.08,
          ax ? cz + u : cz,
          ax ? s * an : 0,
          0,
          ax ? 0 : -s * an
        );
        const sh = new T.Shape();
        sh.moveTo(-S_, -0.05);
        sh.lineTo(S_, -0.05);
        sh.lineTo(0, H);
        pi.add(
          new T.ExtrudeGeometry(sh, {depth: 0.3, bevelEnabled: false}),
          'x',
          ax ? cx + s * (Lr - 0.15) - 0.15 : cx,
          y1,
          ax ? cz : cz + s * (Lr - 0.15) - 0.15,
          0,
          ax ? PI / 2 : 0
        );
      }
      pans.add(new T.CylinderGeometry(0.13, 0.13, Lr * 2 + 0.7, 7), 'x', cx, y1 + H + 0.16, cz, ax ? 0 : PI / 2, 0, ax ? PI / 2 : 0);
      toit(o.couv || 'tuile', b, pans, o.roof || un(['#c9694a', '#bd5f45', '#d0785a', '#b5583f'], 14));
      toit(m, b, pi, col);
      box('stone', cx, y1 + H * 0.35, cz, ax ? w : l * 0.5, H * 0.7, ax ? l * 0.5 : w, '#000', {ghost: 1, hard: 1});
      const x = ax ? cx + (Lr - 1) * (k(13) < 0.5 ? -1 : 1) : cx + S_ * 0.3,
        z = ax ? cz + S_ * 0.3 : cz + (Lr - 1) * (k(13) < 0.5 ? -1 : 1);
      deco('pierre', x, y1 + H + 0.1, z, 0.8, 2, 0.8, '#b09a78');
      deco('stone', x, y1 + H + 1.14, z, 0.94, 0.12, 0.94, '#8c6a50');
    } else {
      // toit plat, avec son parapet
      const pose = (...a) => (o.acces ? box(...a, {hard: 1}) : deco(...a)),
        H = o.acces ? 1.1 : 0.7;
      deco('stone', cx, y1 + 0.03, cz, w - 0.2, 0.08, l - 0.2, '#a39c8c');
      const coupe = (x, z, a, c) => {
        // interrompu devant les planches et les escaliers
        const q = a > c,
          t = (o.trous || []).filter(r => x + a / 2 > r[0] && x - a / 2 < r[2] && z + c / 2 > r[1] && z - c / 2 < r[3]);
        let l_ = [[q ? x - a / 2 : z - c / 2, q ? x + a / 2 : z + c / 2]];
        for (const r of t)
          l_ = l_.flatMap(([i, j]) => [
            [i, min(j, q ? r[0] : r[1])],
            [max(i, q ? r[2] : r[3]), j]
          ]);
        for (const [i, j] of l_) {
          if (j - i < 0.1) continue;
          const u = (i + j) / 2;
          pose(m, q ? u : x, y1 + H / 2, q ? z : u, q ? j - i : 0.3, H, q ? 0.3 : j - i, col);
          deco('stone', q ? u : x, y1 + H + 0.05, q ? z : u, q ? j - i : 0.44, 0.1, q ? 0.44 : j - i, '#d9ccb0');
        }
      };
      coupe(cx, z0 + 0.15, w, 0.3);
      coupe(cx, z1 - 0.15, w, 0.3);
      coupe(x0 + 0.15, cz, 0.3, l - 0.6);
      coupe(x1 - 0.15, cz, 0.3, l - 0.6);
      for (let i = 0; i < (o.gaines ?? 2); i++) {
        const x = cx + (hz(cx, cz, 20 + i) - 0.5) * (w - 3),
          z = cz + (hz(cx, cz, 30 + i) - 0.5) * (l - 3);
        pose('metal', x, y1 + 0.55, z, 1.4, 1, 1, '#a9b2b3');
        deco('steel', x, y1 + 1.08, z, 1.1, 0.08, 0.8, '#5a6166');
      }
    }
    return b;
  };
}
