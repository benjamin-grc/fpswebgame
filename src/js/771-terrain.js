/* ---------- 5 contre 5 : le terrain ---------- */
// Un drapeau au cœur de chaque carte, deux camps à la même distance à pied, et de quoi s'abriter autour. Une carte de plus dans CARTES
// (467-nuit.js), c'est une ligne de plus ici.
// camps : [x, z] ; abris : [dx, dz, angle, 1 s'il cache un homme debout], depuis le drapeau ; sorte : ce qui sert d'abri
const RAYON_DRAPEAU = 7.5,
  RAYON_CAMP = 5.5,
  TERRAINS = [
    {
      x: 0.5,
      z: -17,
      sorte: 'foin',
      camps: [
        [47.5, -28.5],
        [-46.5, -6.5]
      ],
      abris: [
        [-4.4, -5.6, 0.5, 1],
        [-5, 0.4, 1.5],
        [-3.2, 5.2, -0.45, 1],
        [1.4, 4.2, 0.15],
        [4.6, -4.4, -0.6]
      ]
    },
    {
      x: 4,
      z: 12,
      sorte: 'caisses',
      camps: [
        [-40.5, -8.5],
        [51.5, 37.5]
      ],
      abris: [
        [-4.4, -3.4, 0.6, 1],
        [4.3, 4.8, 0.6, 1],
        [-3.3, 4.6, -0.6],
        [3.2, -4.5, -0.6],
        [-6.9, 1, 1.5],
        [7.4, -0.8, 1.5],
        [0.2, -7.4, 0.05, 1],
        [-0.2, 7.6, 0.05, 1]
      ]
    },
    {
      x: 1,
      z: -2,
      sorte: 'neige',
      camps: [
        [43.5, -20.5],
        [-38.5, 21.5]
      ],
      abris: [
        [4.6, -3.9, -0.6, 1],
        [-3.5, -4.7, 0.6],
        [4.3, 4.3, 0.6],
        [-1.2, 5.4, -0.2, 1],
        [7.3, 0.7, 1.5],
        [0.5, -7.5, 0.05]
      ]
    }
  ];
/* ce qui sert d'abri : une longueur de 2,2 m, à hauteur de taille, ou plus haut qu'un homme */
const REMPARTS = {
  foin(k, h, al) {
    const jaunes = ['#dcb452', '#d3a843', '#cfa03c'];
    for (let r = 0, n = h ? 4 : 2; r < n; r++)
      for (let i = 0; i < 2; i++) {
        const x = (i - 0.5) * 1.1 + (r % 2 ? 0.1 : -0.04),
          a = (al() - 0.5) * 0.07,
          y = 0.23 + r * 0.45;
        k.add(rb(1.08, 0.45, 0.82, 0.05), 'x', x, y, (al() - 0.5) * 0.06, 0, a, 0, C(jaunes[floor(al() * 3)]));
        for (const s of [-1, 1]) k.add(rb(0.03, 0.46, 0.84, 0.01), 'x', x + s * 0.28, y, 0, 0, a, 0, C('#8a6a2c'));
      }
    // quelques brins tombés au pied
    for (let i = 0; i < 16; i++)
      k.add(
        new T.BoxGeometry(0.28, 0.02, 0.03),
        'x',
        (al() - 0.5) * 2.8,
        0.03,
        (al() < 0.5 ? -1 : 1) * (0.5 + al() * 0.35),
        0,
        al() * 3,
        0,
        C('#dcb452')
      );
  },
  caisses(k, h, al) {
    const une = (x, y, z, a, t) => {
      const q = (w, e, d, px, py, pz, c) => {
        const u = cos(a) * px + sin(a) * pz,
          v = -sin(a) * px + cos(a) * pz;
        k.add(rb(w, e, d, 0.012), 'x', x + u, y + py, z + v, 0, a, 0, C(c));
      };
      q(1, 0.9, 0.86, 0, 0.45, 0, t);
      // le cadre et les planches
      for (const s of [-1, 1]) {
        for (const r of [-1, 1]) q(0.09, 0.92, 0.09, s * 0.485, 0.46, r * 0.415, '#8c6238');
        for (const e of [0.06, 0.86]) {
          q(1.02, 0.1, 0.05, 0, e, s * 0.435, '#9a6e40');
          q(0.05, 0.1, 0.88, s * 0.505, e, 0, '#9a6e40');
        }
        for (const e of [0.27, 0.46, 0.65]) q(0.9, 0.012, 0.03, 0, e, s * 0.425, '#6f4c2a');
      }
    };
    const tons = ['#c0935a', '#b5874d', '#c79d66'];
    for (let r = 0; r < (h ? 2 : 1); r++)
      for (let i = 0; i < 2; i++) une((i - 0.5) * 1.1, r * 0.92, (al() - 0.5) * 0.08, (al() - 0.5) * 0.12, tons[floor(al() * 3)]);
    // le marché n'est jamais loin : des pommes, sur les caisses basses
    if (!h)
      for (let i = 0; i < 22; i++)
        k.add(
          new T.SphereGeometry(0.062, 8, 6),
          'x',
          0.55 + (al() - 0.5) * 0.7,
          0.93 + al() * 0.05,
          (al() - 0.5) * 0.56,
          0,
          0,
          0,
          C(['#b8402c', '#c9662e', '#a9a23c'][floor(al() * 3)])
        );
  },
  neige(k, h, al) {
    for (let r = 0, n = h ? 4 : 2; r < n; r++)
      for (let i = 0; i < 3; i++) {
        const w = 0.74 + al() * 0.08;
        k.add(
          rb(w, 0.47, 0.84 - r * 0.04, 0.13),
          'x',
          (i - 1) * 0.73 + (r % 2 ? 0.14 : -0.1),
          0.22 + r * 0.44,
          (al() - 0.5) * 0.08,
          0,
          (al() - 0.5) * 0.1,
          0,
          C(['#eef3fa', '#e3ebf5', '#d6e0ee'][floor(al() * 3)])
        );
      }
    for (const s of [-1, 1]) k.add(cy(0.035, h ? 2 : 1.15), 'x', s * 1.16, (h ? 2 : 1.15) / 2, 0.1 * s, PI / 2, 0, 0, C('#7a5533'));
  }
};
// un grand carré de toile : l'épi de Tetrazz au milieu. Crème tant que personne ne tient le drapeau
const enCouleurs = t => ((t.encoding = T.sRGBEncoding), t);
const TOILES = ['#d9ceb4', '#3f6f9e', '#a8432f'].map(c =>
  brut(
    new T.MeshStandardMaterial({
      side: T.DoubleSide,
      roughness: 0.9,
      envMapIntensity: 0.5,
      map: enCouleurs(
        tex(256, g => {
          g.fillStyle = c;
          g.fillRect(0, 0, 256, 256);
          g.fillStyle = 'rgba(20,26,38,.16)';
          g.fillRect(0, 0, 256, 16);
          g.fillRect(0, 240, 256, 16);
          g.translate(128, 128);
          g.scale(0.62, 1);
          g.fillStyle = c === '#d9ceb4' ? '#8d7f5d' : '#f1ead9';
          g.fillRect(-4, -10, 8, 100);
          for (let i = 0; i < 5; i++)
            for (const s of [-1, 1]) {
              g.save();
              g.translate(s * 17, -66 + i * 27);
              g.rotate(s * 0.5);
              g.beginPath();
              g.ellipse(0, 0, 11, 21, 0, 0, 7);
              g.fill();
              g.restore();
            }
          g.beginPath();
          g.ellipse(0, -94, 11, 22, 0, 0, 7);
          g.fill();
        })
      )
    })
  )
);
const HAMPE = 7.6,
  TONS_EQ = [C('#d9ceb4'), C('#4f8fca'), C('#cf5138')];
// bâti une fois par carte, ajouté à son décor le temps d'une partie : {g : ce qu'on voit, bx : ce qui arrête les balles et les gens}
const bati_ = [];
function batirTerrain(v) {
  if (bati_[v]) return bati_[v];
  const {x, z, abris, sorte} = TERRAINS[v],
    g = new T.Group(),
    l = [],
    k = new Mk();
  let n = 11 + v * 7;
  const al = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const dur = (px, pz, w, h, d, yaw, m) => {
    const y = H(px, pz);
    l.push({
      m,
      x: px,
      y: y + h / 2 - 0.1,
      z: pz,
      hx: w / 2,
      hy: h / 2 + 0.1,
      hz: d / 2,
      yaw,
      c: cos(yaw),
      s: sin(yaw),
      on: true,
      st: 0,
      equipe: 1
    });
  };
  for (const [dx, dz, yaw, haut] of abris) {
    const px = x + dx,
      pz = z + dz,
      un = new Mk();
    REMPARTS[sorte](un, haut, al);
    const geo = un.geo(un.m.get('x'));
    k.add(geo, 'x', px, H(px, pz) - 0.03, pz, 0, yaw, 0);
    k.m.get('x').c.push(...geo.attributes.color.array);
    dur(px, pz, 2.24, haut ? 1.8 : 0.9, 0.86, yaw, sorte === 'caisses' ? 'wood' : sorte === 'foin' ? 'bag' : 'neige');
  }
  // le mât, sur son pied de pierre
  const y = H(x, z);
  k.add(new T.CylinderGeometry(0.34, 0.46, 0.34, 9), 'x', x, y + 0.14, z, 0, 0, 0, C('#a39a88'))
    .add(new T.CylinderGeometry(0.045, 0.07, HAMPE, 9), 'x', x, y + HAMPE / 2, z, 0, 0, 0, C('#6d4a2c'))
    .add(new T.SphereGeometry(0.12, 12, 9), 'x', x, y + HAMPE + 0.08, z, 0, 0, 0, C('#d0a044'));
  dur(x, z, 0.72, 0.34, 0.72, 0, 'stone');
  dur(x, z, 0.14, HAMPE, 0.14, 0, 'wood');
  const m = new T.Mesh(souder(k.geo(k.m.get('x'))), bm);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  // la toile, qui flotte
  const toile = new T.Mesh(new T.PlaneGeometry(2.3, 1.5, 12, 4).translate(1.15, 0, 0), TOILES[0]);
  toile.castShadow = true;
  toile.position.set(x + 0.05, y + 3, z);
  g.add(toile);
  // le cercle où l'on prend le drapeau : il se colore à mesure
  const P = [],
    I = [],
    N = 120;
  for (let i = 0; i < N; i++) {
    for (const [a, r] of [
      [i, RAYON_DRAPEAU - 0.2],
      [i, RAYON_DRAPEAU],
      [i + 1, RAYON_DRAPEAU - 0.2],
      [i + 1, RAYON_DRAPEAU]
    ]) {
      const t = (a / N) * 2 * PI - PI / 2,
        u = x + cos(t) * r,
        w = z + sin(t) * r;
      P.push(u, surface(u, w) + 0.07, w);
    }
    I.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3);
  }
  const rg = geom(P, null, new Array(N * 12).fill(1));
  rg.setIndex(I);
  const rond = new T.Mesh(
    rg,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      side: T.DoubleSide,
      toneMapped: false
    })
  );
  rond.renderOrder = 2;
  g.add(rond);
  return (bati_[v] = {g, bx: l, toile, rond, N, y, plis: toile.geometry.attributes.position.array.slice(), vu: ''});
}
let monte_ = null; // le terrain en place : {v, M}
function monterTerrain(v) {
  demonterTerrain();
  const t = batirTerrain(v),
    {M} = CARTES[v];
  M.g.add(t.g);
  for (const b of t.bx) {
    b.on = true;
    M.bx.push(b);
    const ex = abs(b.c) * b.hx + abs(b.s) * b.hz + 1.2,
      ez = abs(b.s) * b.hx + abs(b.c) * b.hz + 1.2,
      s = new Set();
    for (let x = b.x - ex; x < b.x + ex + CS; x += CS)
      for (let z = b.z - ez; z < b.z + ez + CS; z += CS) s.add(cid(min(x, b.x + ex), min(z, b.z + ez)));
    for (const c of s) M.cells[c].push(b);
  }
  monte_ = {...t, v, M};
  return monte_;
}
function demonterTerrain() {
  if (!monte_) return;
  const {M, g} = monte_,
    sans = l => {
      for (let i = l.length; i--;) if (l[i].equipe) l.splice(i, 1);
    };
  M.g.remove(g);
  sans(M.bx);
  M.cells.forEach(sans);
  monte_ = null;
}
// g : de -1 (tout à eux) à 1 (tout à nous)
function hisser(g, dt) {
  const t = monte_;
  if (!t) return;
  const q = abs(g),
    c = q < 0.02 ? 0 : g > 0 ? 1 : 2;
  if (t.toile.material !== TOILES[c]) t.toile.material = TOILES[c];
  t.toile.position.y = damp(t.toile.position.y, t.y + lerp(2.6, HAMPE - 0.85, q), 4, dt);
  if (hypot(cam.position.x - t.toile.position.x, cam.position.z - t.toile.position.z) < 90) {
    const p = t.toile.geometry.attributes.position,
      a = t.plis;
    for (let i = 0; i < p.count; i++) {
      const x = a[i * 3],
        k = x / 2.3;
      p.setXYZ(
        i,
        x * (1 - 0.05 * k),
        a[i * 3 + 1] - 0.16 * k * k + 0.05 * k * sin(tm * 3.1 - x * 2.2),
        k * (0.2 * sin(tm * 4.6 - x * 3.1) + 0.07 * sin(tm * 7.3 - x * 5 + a[i * 3 + 1] * 2))
      );
    }
    p.needsUpdate = true;
    // le vent est bon joueur : il la tourne toujours un peu vers nous
    const r = t.toile.rotation,
      u = angle(atan2(cam.position.x - t.toile.position.x, cam.position.z - t.toile.position.z) + 0.4 + 0.2 * sin(tm * 0.4) - r.y);
    r.y += (abs(u) > PI / 2 ? angle(u + PI) : u) * (1 - exp(-1.5 * dt));
  }
  const n = Math.round(q * t.N),
    vu = c + ':' + n;
  if (vu === t.vu) return;
  t.vu = vu;
  const k = t.rond.geometry.attributes.color;
  for (let i = 0; i < t.N; i++) {
    const o = TONS_EQ[i < n ? c : 0];
    for (let j = 0; j < 4; j++) k.setXYZ(i * 4 + j, o.r, o.g, o.b);
  }
  k.needsUpdate = true;
}
/* ---- les bons endroits, trouvés une fois pour toutes au début de la partie : où se poster, par où contourner, où se tenir ---- */
const plans_ = [];
function reperer(v) {
  const {x: X, z: Z, camps} = TERRAINS[v],
    c0 = (x, z) => cell(x, z),
    p = plans_[v] || {vers: new Uint16Array(NN * NN), de: [new Uint16Array(NN * NN), new Uint16Array(NN * NN)]},
    autour = (x, z) => {
      const l = [];
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) l.push(c0(x + i * 1.5, z + j * 1.5));
      return l;
    };
  inonde(p.vers, autour(X, Z));
  camps.forEach(([x, z], e) => inonde(p.de[e], autour(x, z)));
  if (plans_[v]) return p;
  const mur = c => {
      let n = 0;
      for (const d of [1, -1, NN, -NN, NN + 1, NN - 1, 1 - NN, -NN - 1]) n += blk[c + d];
      return n;
    },
    voit = (x, z) => {
      const o = V(x, surface(x, z) + 1.5, z);
      let n = 0;
      for (const [a, b] of [
        [0, 0],
        [4, 0],
        [-4, 0],
        [0, 4],
        [0, -4]
      ])
        n += los(o, V(X + a, surface(X + a, Z + b) + 1.2, Z + b));
      return n;
    },
    // les meilleurs d'abord, jamais deux au même endroit
    trier = (l, ecart, n) => {
      const r = [];
      l.sort((a, b) => b.n - a.n);
      for (const q of l) {
        if (r.length >= n) break;
        if (r.every(o => hypot(o.x - q.x, o.z - q.z) > ecart)) r.push(q);
      }
      return r;
    },
    postes = [[], []],
    flancs = [[], []],
    tenir = [];
  for (let j = 2; j < NN - 2; j++)
    for (let i = 2; i < NN - 2; i++) {
      const c = j * NN + i,
        x = i + N0 + 0.5,
        z = j + N0 + 0.5,
        d = hypot(x - X, z - Z);
      if (d > 46 || blk[c] || p.vers[c] === 65535) continue;
      if (d < RAYON_DRAPEAU - 1.4) {
        if (d > 1.6) tenir.push({x, z, n: min(3, mur(c)) + random() * 0.5});
        continue;
      }
      if ((i + j) % 2) continue;
      const a = p.de[0][c],
        b = p.de[1][c],
        e = a < b ? 0 : 1;
      if (d > 11 && d < 27 && abs(a - b) > 6) {
        const m = mur(c);
        if (m) {
          const u = voit(x, z);
          if (u > 1) postes[e].push({x, z, n: u + min(3, m) * 0.8 - abs(d - 17) * 0.08 + random()});
        }
      }
      if (d > 20 && p.vers[c] < 70)
        for (const k of [0, 1]) {
          // de côté, vu du camp : ni tout droit, ni chez eux
          const [u, w] = camps[k],
            l = hypot(u - X, w - Z),
            co = ((x - X) * (u - X) + (z - Z) * (w - Z)) / (d * l),
            de = p.de[k][c],
            tout = de + p.vers[c];
          if (abs(co) < 0.55 && tout < p.de[k][c0(X, Z)] * 1.75 && p.de[1 - k][c] > de - 8)
            flancs[k].push({x, z, n: 2 - abs(co) - abs(d - 29) * 0.05 + random() * 0.6});
        }
    }
  p.postes = postes.map(l => trier(l, 5, 9));
  p.flancs = flancs.map(l => trier(l, 16, 4));
  p.tenir = trier(tenir, 1.9, 14);
  // cinq places par camp, et vers où l'on regarde en arrivant : le début du chemin
  p.places = camps.map(([x, z]) => {
    const l = [];
    for (let k = 0; l.length < 5 && k < 300; k++) {
      const a = k * 2.4,
        r = 0.6 + (k % 60) * 0.075,
        u = x + cos(a) * r,
        w = z + sin(a) * r;
      if (free(u, w) && l.every(o => hypot(o.x - u, o.z - w) > 1.7 - k * 0.005)) l.push({x: u, z: w});
    }
    return l;
  });
  p.regard = camps.map(([x, z]) => {
    const q = V(x, 0, z),
      d = V();
    for (let i = 0; i < 14 && pente(p.vers, q.x, q.z, d); i++) q.add(d);
    return atan2(x - q.x, z - q.z);
  });
  return (plans_[v] = p);
}
