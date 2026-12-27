/* ---------- carte « centre-ville » du mode Dernier debout ---------- */
// une carte = son décor, ses collisions, ses bâtiments, son sol ; useMap change toutes les références d'un coup
const MA = {
  g: WG,
  bx,
  cells,
  blds,
  barrels,
  smokes,
  hf: null,
  map: null,
  poi: [...SITES, ...FARMS],
  sun: [-0.62, 0.42, -0.5],
  fog: [45, 330]
};
let cur = MA,
  mapS = null;
function useMap(m) {
  cur = m;
  MA.g.visible = m === MA;
  MB.g.visible = m === MB;
  MC.g.visible = m === MC;
  bx = m.bx;
  cells = m.cells;
  blds = m.blds;
  barrels = m.barrels;
  smokes = m.smokes;
  HF = m.hf;
  if (m.map) mapS = m.map;
  SUN.set(...m.sun).normalize();
  scene.fog.near = m.fog[0];
  scene.fog.far = m.fog[1];
  const fc = m.fogC || '#cfe3e8',
    z = m.zen || [0.2, 0.57, 0.9],
    h = m.hemi || ['#cfe0ff', '#c4a684', 0.8];
  scene.fog.color.set(fc);
  sky.material.uniforms.f.value.set(fc);
  sky.material.uniforms.zn.value.set(...z);
  sun.color.copy(C(m.sunC || '#ffe0b0'));
  sun.intensity = m.sunI || 2.45;
  hemi.color.copy(C(h[0]));
  hemi.groundColor.copy(C(h[1]));
  hemi.intensity = h[2];
  lumiere();
}
let carGeo = null;
const MB = {
  g: new T.Group(),
  bx: [],
  cells: Array.from({length: CN * CN}, () => []),
  blds: [],
  barrels: [],
  smokes: [],
  hf: null,
  map: null,
  poi: [],
  sun: [-0.5, 0.86, -0.42],
  fog: [70, 300]
};
scene.add(MB.g);
const cityH = (() => {
  // trame : axes des rues, demi-largeurs, îlots surélevés d'un trottoir
  const SX = [
      [-72, 6],
      [-30, 6],
      [4, 8],
      [44, 6],
      [84, 6]
    ],
    SZ = [
      [-78, 6],
      [-42, 6],
      [-4, 8],
      [36, 6],
      [76, 6]
    ],
    E = 110,
    iv = a => {
      const o = [];
      let p = -E;
      for (const [c, h] of a) {
        o.push([p, c - h]);
        p = c + h;
      }
      o.push([p, E]);
      return o;
    };
  const g = new Uint8Array(480 * 480),
    X = iv(SX),
    Z = iv(SZ);
  for (const [a, b] of X)
    for (const [c, d] of Z)
      for (let j = Math.ceil((c + 120) * 2); j < (d + 120) * 2; j++)
        for (let i = Math.ceil((a + 120) * 2); i < (b + 120) * 2; i++) g[j * 480 + i] = 1;
  return {SX, SZ, X, Z, f: (x, z) => (g[clamp(floor((z + 120) * 2), 0, 479) * 480 + clamp(floor((x + 120) * 2), 0, 479)] ? 0.14 : 0)};
})();
const MC = {
  g: new T.Group(),
  bx: [],
  cells: Array.from({length: CN * CN}, () => []),
  blds: [],
  barrels: [],
  smokes: [],
  hf: null,
  map: null,
  poi: [],
  pk: [],
  tours: [],
  sun: [-0.66, 0.62, -0.42],
  fog: [80, 340],
  fogC: '#cfe6ee',
  zen: [0.16, 0.56, 0.93],
  sunC: '#ffe0ae',
  sunI: 2.5,
  hemi: ['#cfe0ff', '#d0a884', 0.86]
};
scene.add(MC.g);
MB.hf = cityH.f;
useMap(MB);
WG = MB.g;
{
  const G = MB.g,
    q = V(),
    mats = {},
    vis = {};
  // éléments seulement visuels, regroupés par matière
  const deco = (m, x, y, z, w, h, d, c, yaw = 0) => (vis[m] || (vis[m] = [])).push([x, y, z, w, h, d, C(c), yaw]);
  const FAC = ['#c9b394', '#b08a6c', '#9c5a43', '#d2c9b6', '#98a1a1', '#c2a27f', '#86624e', '#b7ada0'],
    pick = a => a[floor(R() * a.length)];
  /* sol, marquages */
  {
    const p = new T.Mesh(new T.PlaneGeometry(520, 520), mat({color: C('#4b4e50')}, 'dirt'));
    p.rotation.x = -PI / 2;
    p.receiveShadow = true;
    G.add(p);
    for (const [a, b] of cityH.X)
      for (const [c, d] of cityH.Z) {
        deco('stone', (a + b) / 2, 0.02, (c + d) / 2, b - a, 0.24, d - c, '#77756e');
        deco('stone', (a + b) / 2, 0.03, (c + d) / 2, b - a + 0.3, 0.21, d - c + 0.3, '#96938a');
      }
    const mk = [],
      line = (x, z, w, d, c = '#d9d7cd') => mk.push([x, z, w, d, c]);
    const cr = (v, s) => s.some(([c, h]) => abs(v - c) < h + 3.6);
    for (const [c, h] of cityH.SX) {
      for (let z = -108; z < 108; z += 4.5)
        if (!cr(z, cityH.SZ)) {
          if (h > 7) {
            line(c - 0.16, z, 0.13, 4.5, '#d8b23c');
            line(c + 0.16, z, 0.13, 4.5, '#d8b23c');
            line(c - 3.1, z, 0.11, 1.9);
            line(c + 3.1, z, 0.11, 1.9);
          } else line(c, z, 0.13, 2.1);
        }
      for (const [k, e] of cityH.SZ)
        for (const s of [-1, 1]) for (let i = -h + 1; i < h - 0.4; i += 1.05) line(c + i, k + s * (e + 1.9), 0.52, 2.6);
    }
    for (const [c, h] of cityH.SZ) {
      for (let x = -108; x < 108; x += 4.5)
        if (!cr(x, cityH.SX)) {
          if (h > 7) {
            line(x, c - 0.16, 4.5, 0.13, '#d8b23c');
            line(x, c + 0.16, 4.5, 0.13, '#d8b23c');
            line(x, c - 3.1, 1.9, 0.11);
            line(x, c + 3.1, 1.9, 0.11);
          } else line(x, c, 2.1, 0.13);
        }
      for (const [k, e] of cityH.SX)
        for (const s of [-1, 1]) for (let i = -h + 1; i < h - 0.4; i += 1.05) line(k + s * (e + 1.9), c + i, 2.6, 0.52);
    }
    const pg = new T.PlaneGeometry(1, 1);
    pg.rotateX(-PI / 2);
    const im = new T.InstancedMesh(pg, mat({polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}, 'stone'), mk.length);
    mk.forEach(([x, z, w, d, c], i) => {
      _o.position.set(x, 0.012, z);
      _o.rotation.set(0, 0, 0);
      _o.scale.set(w, 1, d);
      _o.updateMatrix();
      im.setMatrixAt(i, _o.matrix);
      im.setColorAt(i, C(c).multiplyScalar(1.15));
    });
    im.receiveShadow = true;
    im.frustumCulled = false;
    G.add(im);
  }
  /* enseignes */
  const NAMES = [
      'BOULANGERIE',
      'PHARMACIE',
      'CAFÉ DU COIN',
      'LIBRAIRIE',
      'ÉPICERIE',
      'LAVERIE',
      'COIFFEUR',
      'QUINCAILLERIE',
      'HÔTEL CENTRAL',
      'SUPERMARCHÉ',
      'PRESSE',
      'PIZZERIA'
    ],
    SC = [
      '#8c3b2a',
      '#1f6b4a',
      '#3b2a20',
      '#24476b',
      '#5b6b24',
      '#2f6f86',
      '#6b2450',
      '#7a5a1c',
      '#22303c',
      '#a8321f',
      '#20508a',
      '#8a2f1f'
    ];
  const at = new T.CanvasTexture(
    (() => {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 1536;
      const g = c.getContext('2d');
      NAMES.forEach((n, i) => {
        g.fillStyle = SC[i];
        g.fillRect(0, i * 128, 1024, 128);
        g.strokeStyle = 'rgba(255,255,255,.35)';
        g.lineWidth = 5;
        g.strokeRect(10, i * 128 + 10, 1004, 108);
        g.fillStyle = '#f3ead6';
        g.font = '700 78px "Saira Semi Condensed","Arial Narrow",sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(n, 512, i * 128 + 68, 960);
      });
      return c;
    })()
  );
  at.encoding = T.sRGBEncoding;
  at.anisotropy = 8;
  const sm = new T.MeshStandardMaterial({map: at, roughness: 0.7});
  function sign(i, x, y, z, w, yaw) {
    const g = new T.PlaneGeometry(w, w / 8),
      u = g.attributes.uv;
    for (let k = 0; k < 4; k++) u.setY(k, 1 - (i + (1 - u.getY(k))) / 12);
    const m = new T.Mesh(g, sm);
    m.position.set(x, y, z);
    m.rotation.y = yaw;
    G.add(m);
    deco('steel', x - sin(yaw) * 0.06, y, z - cos(yaw) * 0.06, w + 0.12, w / 8 + 0.12, 0.08, '#2a2c2e', yaw);
  }
  /* escalier droit de 10 marches, parallèle à z */
  function stairs(b, x, z, y0, y1, w = 1.35, run = 0.37) {
    for (let k = 0; k < 10; k++) {
      const t = y0 + ((y1 - y0) * (k + 1)) / 10;
      const s = box('stone', x, t - 0.17, z + k * run, w, 0.34, run + 0.03, '#8f8c84', {br: 1, hard: 1});
      b && b.all.push(s);
    }
  }
  let nS = 0;
  /* immeuble : tuiles de 2 m, étages de 3 m. front : côté rue (0 = +z, 2 = -z) */
  function immeuble(x, z, nx, nz, F, o = {}) {
    const col = o.col || pick(FAC),
      b = {w: [], all: [], n: 0, x, z, col, nx, nz, F, stairs: 0, city: 1, st: []};
    blds.push(b);
    const y = 0.09,
      fr = o.front ?? 0,
      bk = (fr + 2) % 4,
      sg = fr === 0 ? 1 : -1,
      di = floor(nx / 2),
      fl = f => (f ? y + f * 3 + 0.21 : 0.14);
    const add = (...a) => {
      const e = box(...a);
      b.all.push(e);
      return e;
    };
    for (let f = 0; f < F; f++)
      for (let s = 0; s < 4; s++) {
        const n = s % 2 ? nz : nx,
          L = s % 2 ? nx : nz;
        for (let i = 0; i < n; i++) {
          const u = (i - (n - 1) / 2) * 2,
            px = s % 2 ? x + (s === 1 ? 1 : -1) * (L - 0.15) : x + u,
            pz = s % 2 ? z + u : z + (s === 0 ? 1 : -1) * (L - 0.15);
          const door = !f && ((s === fr && i === di) || (s === bk && i === nx - 1) || (o.side && s === 1 && i === floor(nz / 2))),
            shop = !f && s === fr && o.shop !== undefined && !door && i % 4 !== (di + 2) % 4,
            win =
              !door && !shop && (s % 2 ? i % 2 === 1 && !o.blind && !(s === 3 && i > 0 && i < 3) : (i + (o.ph || 0)) % 2 === 0 || nx < 5);
          for (const [r, y0, h] of [
            [0, 0, shop ? 0.45 : 1.05],
            [1, 1.05, 1.15],
            [2, 2.2, 0.8]
          ]) {
            if ((door && r < 2) || ((win || shop) && r === 1)) continue;
            const e = box('mur', px, y + f * 3 + y0 + h / 2, pz, s % 2 ? 0.3 : 2, h, s % 2 ? 2 : 0.3, shop && !r ? '#4b4038' : col, {
              bld: b,
              wall: 1,
              key: f + '_' + s + '_' + i,
              row: r,
              br: 1
            });
            b.w.push(e);
            b.all.push(e);
          }
          const ox = s === 1 ? 1 : s === 3 ? -1 : 0,
            oz = s === 0 ? 1 : s === 2 ? -1 : 0;
          if (win) {
            deco('stone', px + ox * 0.12, y + f * 3 + 1.06, pz + oz * 0.12, s % 2 ? 0.34 : 1.5, 0.09, s % 2 ? 1.5 : 0.34, '#d9d3c4');
            for (const t of [-1, 1])
              deco(
                'wood',
                px + ox * 0.05 + (s % 2 ? 0 : t * 0.96),
                y + f * 3 + 1.62,
                pz + oz * 0.05 + (s % 2 ? t * 0.96 : 0),
                s % 2 ? 0.22 : 0.09,
                1.16,
                s % 2 ? 0.09 : 0.22,
                '#e4ddcc'
              );
          }
          if (f && s === fr && win && o.balc && (i + f) % 2 === 0) {
            const zz = pz + oz * 0.62;
            add('stone', px, y + f * 3 + 0.14, zz, 1.96, 0.14, 1.0, '#b8b2a4', {br: 1});
            add('steel', px, y + f * 3 + 0.66, zz + oz * 0.46, 1.96, 0.9, 0.05, '#2e3336', {br: 1});
            for (const t of [-1, 1]) add('steel', px + t * 0.96, y + f * 3 + 0.66, zz, 0.05, 0.9, 0.96, '#2e3336', {br: 1});
          }
        }
      }
    deco(
      o.shop !== undefined ? 'stone' : 'wood',
      x,
      0.1,
      z,
      nx * 2 - 0.5,
      0.1,
      nz * 2 - 0.5,
      o.rack ? '#a7a59c' : o.shop !== undefined ? pick(['#8c6f58', '#7d7f7c', '#8a4f3c']) : '#6f4f32'
    );
    // bandeau d'étage et corniche
    for (let f = 1; f <= F; f++)
      for (const s of [-1, 1])
        deco('stone', x, y + f * 3 + 0.04, z + s * (nz + 0.03), nx * 2 + 0.24, f === F ? 0.3 : 0.16, f === F ? 0.42 : 0.14, '#cfc7b5');
    const hasS = o.st !== false && nz >= 4 && nx >= 3,
      X0 = x - nx + 1.02,
      Z0 = z - nz + 2.3;
    for (let f = 1; f <= F; f++)
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) {
          if (hasS && i === 0 && (j === 1 || j === 2)) continue;
          add(
            'stone',
            x + (i - (nx - 1) / 2) * 2,
            y + f * 3 + 0.1,
            z + (j - (nz - 1) / 2) * 2,
            2,
            0.22,
            2,
            f === F ? '#5e5c57' : '#8f887a',
            {bld: b, br: 1, roof: f === F}
          );
        }
    if (hasS)
      for (let f = 0; f < F; f++) {
        stairs(b, X0, Z0, fl(f), fl(f + 1));
        add('steel', x - nx + 2, fl(f + 1) + 0.5, z - nz + 4, 0.06, 0.95, 3.9, '#3a4044', {br: 1});
        if (f === F - 1) add('steel', X0, fl(f + 1) + 0.5, z - nz + 2.0, 1.9, 0.95, 0.06, '#3a4044', {br: 1});
      }
    for (let s = 0; s < 4; s++) {
      const n = s % 2 ? nz : nx,
        L = s % 2 ? nx : nz;
      for (let i = 0; i < n; i += 3) {
        const m = min(3, n - i),
          u = (i + (m - n) / 2) * 2;
        add(
          'mur',
          s % 2 ? x + (s === 1 ? 1 : -1) * (L - 0.12) : x + u,
          y + F * 3 + 0.5,
          s % 2 ? z + u : z + (s === 0 ? 1 : -1) * (L - 0.12),
          s % 2 ? 0.24 : m * 2,
          0.62,
          s % 2 ? m * 2 : 0.24,
          col,
          {bld: b, br: 1}
        );
      }
    }
    // cloisons, meubles
    for (let f = 0; f < F; f++) {
      const base = fl(f),
        cuts = o.hall ? [] : nx >= 8 ? [floor(nx * 0.4), floor(nx * 0.72)] : nx >= 5 ? [floor(nx * 0.55)] : [];
      for (const [ci, c] of cuts.entries())
        for (let j = 0; j < nz; j++) {
          if (j === ((f + ci) % 2 ? 1 : nz - 2)) continue;
          add('mur', x - nx + c * 2, base + 1.4, z + (j - (nz - 1) / 2) * 2, 0.16, 2.78, 2, '#d8d0c0', {br: 1});
        }
      if (o.rack !== undefined && !f) {
        for (let i = 2; i < nx - 1; i += 2)
          for (let j = 1; j < nz - 2; j += 1) {
            if (j === floor(nz / 2)) continue;
            const e = x + (i - (nx - 1) / 2) * 2;
            add('wood', e, base + 0.95, z + (j - (nz - 1) / 2) * 2, 0.55, 1.9, 1.98, j % 2 ? '#8f959a' : '#7d868c', {br: 1});
            if (R() < 0.8)
              deco(
                'bag',
                e,
                base + rnd_(1, 1.6),
                z + (j - (nz - 1) / 2) * 2,
                0.62,
                0.25,
                1.5,
                pick(['#b5482f', '#3f7f9a', '#c9a13f', '#5c8a4a'])
              );
          }
        continue;
      }
      const n = o.hall ? (nx * nz) / 7 : (nx * nz) / 5;
      for (let k = 0; k < n; k++) {
        const i = 1 + floor(R() * (nx - 1)),
          j = floor(R() * nz);
        if (
          ((j === 0 || j === nz - 1) && (i === di || i === nx - 1)) ||
          (!f && j === floor(nz / 2)) ||
          cuts.some((c, ci) => (i === c || i === c - 1) && j === ((f + ci) % 2 ? 1 : nz - 2)) ||
          (i === 1 && j < 4)
        )
          continue;
        const px = x + (i - (nx - 1) / 2) * 2 + (i % 2 ? 0.42 : -0.42),
          pz = z + (j - (nz - 1) / 2) * 2 + (j % 2 ? -0.4 : 0.4),
          t = R(),
          yw = R() < 0.5 ? 0 : PI / 2;
        if (t < 0.2) add('wood', px, base + 0.38, pz, 1.3, 0.76, 0.8, '#8a6238', {br: 1, yaw: yw});
        else if (t < 0.4) add('wood', px, base + 0.95, pz, 0.5, 1.9, 1.1, '#6b4a2c', {br: 1, yaw: yw});
        else if (t < 0.6) {
          add('bag', px, base + 0.24, pz, 1.6, 0.48, 0.8, pick(['#7a4438', '#44596b', '#6b6a4c']), {br: 1, yaw: yw});
          deco('bag', px + (yw ? -0.34 : 0), base + 0.55, pz + (yw ? 0 : -0.34), yw ? 0.2 : 1.6, 0.55, yw ? 1.6 : 0.2, '#5d4238');
        } else if (t < 0.75) add('wood', px, base + 0.3, pz, 0.95, 0.6, 1.7, '#cfc8ba', {br: 1, yaw: yw});
        else if (t < 0.88) add('steel', px, base + 0.85, pz, 0.7, 1.7, 0.65, '#d5d8d6', {br: 1, yaw: yw});
        else crateY(px, pz, 0.8, base);
      }
      if (!f && o.shop !== undefined)
        add('wood', x + (di + 1.2 - (nx - 1) / 2) * 2, base + 0.52, z + sg * (nz - 4.6), 2.2, 1.04, 0.6, '#7a4f2b', {br: 1});
    }
    if (o.shop !== undefined) {
      const zz = z + sg * (nz + 0.12);
      sign(o.shop, x + (nx % 2 ? 0 : 1) * 0, y + 2.72, zz, min(6.4, nx * 1.3), sg > 0 ? 0 : PI);
      for (let i = 0; i < nx; i++)
        if (i !== di && i % 4 !== (di + 2) % 4)
          add('bag', x + (i - (nx - 1) / 2) * 2, y + 2.34, z + sg * (nz + 0.62), 1.94, 0.07, 1.2, i % 2 ? SC[o.shop] : '#e9e2d0', {br: 1});
    }
    // toit : climatiseurs, cheminées, antenne
    for (let k = 0; k < 1 + (nx * nz) / 14; k++) {
      const px = x + (R() - 0.2) * (nx - 2) * 1.3,
        pz = z + (R() - 0.5) * (nz - 2) * 1.6;
      if (R() < 0.6) add('steel', px, y + F * 3 + 0.62, pz, 1.1, 0.8, 0.9, '#b9bdbb', {br: 1});
      else add('mur', px, y + F * 3 + 0.85, pz, 0.7, 1.3, 0.7, '#8a5a45', {br: 1});
    }
    deco('steel', x + nx * 0.5, y + F * 3 + 2, z - nz * 0.4, 0.05, 3.6, 0.05, '#444');
    b.n = b.w.length;
    return b;
  }
  const rnd_ = (a, b) => a + R() * (b - a),
    crateY = (x, z, s, y) => box('wood', x, y + s / 2, z, s, s, s, '#a98a5c', {br: 1, yaw: R()});
  /* bâtiments fermés, façades vitrées */
  function solide(x0, z0, x1, z1, h, col) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2,
      w = x1 - x0,
      d = z1 - z0;
    h = floor(h / 3.1) * 3.1 + 0.1;
    box('fac', x, h / 2, z, w, h, d, col || pick(FAC));
    deco('stone', x, h + 0.15, z, w + 0.5, 0.4, d + 0.5, '#8f897b');
    deco('stone', x, 0.6, z, w + 0.16, 1.2, d + 0.16, '#8f887b');
    box('stone', x, h + 0.6, z, w * 0.5, 1, d * 0.4, '#8c8a84');
  }
  function bloc(x0, z0, x1, z1) {
    const w = x1 - x0,
      n = w > 20 ? 3 : 2;
    let p = x0;
    for (let i = 0; i < n; i++) {
      const e = i === n - 1 ? x1 : p + w / n + (R() - 0.5) * 3;
      solide(p, z0 + R() * 1.2, e, z1 - R() * 1.2, rnd_(10, 22));
      p = e;
    }
  }
  /* voitures */
  const cars = [],
    cg = (carGeo = (() => {
      const k = new Mk(),
        W1 = C('#ffffff'),
        g = C('#10161b'),
        t = C('#0c0d0e'),
        c = C('#8f9698'),
        l = C('#fff3cf'),
        r = C('#7d120c');
      k.add(rb(4.3, 0.52, 1.78, 0.14), 'c', 0, 0.56, 0, 0, 0, 0, W1).add(rb(4.1, 0.2, 1.66, 0.08), 'c', 0, 0.84, 0, 0, 0, 0, W1);
      const s = new T.Shape();
      s.moveTo(-1.55, 0);
      s.lineTo(-1.05, 0.56);
      s.lineTo(0.55, 0.58);
      s.lineTo(1.2, 0);
      const e = new T.ExtrudeGeometry(s, {depth: 1.42, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2});
      e.translate(0, 0, -0.71);
      k.add(e, 'c', -0.1, 0.9, 0, 0, 0, 0, g);
      k.add(rb(1.55, 0.07, 1.44, 0.03), 'c', -0.36, 1.49, 0, 0, 0, 0, W1);
      for (const z of [-0.72, 0.72])
        for (const x of [-1.0, -0.12, 0.55])
          k.add(rb(0.07, 0.56, 0.06, 0.01), 'c', x - 0.1, 1.2, z, 0, 0, x > 0.5 ? 0.55 : x < -0.5 ? -0.5 : 0, W1);
      for (const x of [-1.35, 1.33])
        for (const z of [-0.82, 0.82]) k.add(cy(0.33, 0.22), 'c', x, 0.33, z, 0, 0, 0, t).add(cy(0.19, 0.235), 'c', x, 0.33, z, 0, 0, 0, c);
      k.add(rb(0.1, 0.14, 0.4, 0.03), 'c', 2.13, 0.66, 0.58, 0, 0, 0, l)
        .add(rb(0.1, 0.14, 0.4, 0.03), 'c', 2.13, 0.66, -0.58, 0, 0, 0, l)
        .add(rb(0.1, 0.13, 0.36, 0.03), 'c', -2.13, 0.7, 0.6, 0, 0, 0, r)
        .add(rb(0.1, 0.13, 0.36, 0.03), 'c', -2.13, 0.7, -0.6, 0, 0, 0, r)
        .add(rb(0.12, 0.16, 1.7, 0.04), 'c', 2.14, 0.42, 0, 0, 0, 0, t)
        .add(rb(0.12, 0.16, 1.7, 0.04), 'c', -2.14, 0.42, 0, 0, 0, 0, t);
      return k.geo(k.m.get('c'));
    })());
  const CC = ['#b9bcbd', '#23282c', '#7e1f1a', '#2c4d6e', '#d9d6cc', '#4b5a48', '#8d8f8e', '#a8752a'];
  function car(x, z, yaw, o = {}) {
    const y = o.y ?? H(x, z);
    cars.push([x, y, z, yaw, o.burn ? '#2a211c' : pick(CC), o.burn]);
    const c = cos(yaw),
      s = sin(yaw);
    box('steel', x, y + 0.52, z, 4.3, 0.86, 1.76, '#000', {yaw, ghost: 1});
    box('steel', x - c * 0.25, y + 1.2, z + s * 0.25, 2.1, 0.6, 1.5, '#000', {yaw, ghost: 1});
    if (o.burn) smokes.push(V(x, y + 1.4, z));
  }
  function van(x, z, yaw, col) {
    const y = H(x, z),
      c = cos(yaw),
      s = sin(yaw),
      p = (u, v) => [x + c * u + s * v, z - s * u + c * v];
    box('steel', x, y + 1.35, z, 4.6, 2, 2.05, col, {yaw});
    const q = p(2.75, 0);
    box('steel', q[0], y + 0.95, q[1], 1.1, 1.3, 1.95, col, {yaw});
    const w = p(2.36, 0);
    deco('steel', w[0], y + 1.85, w[1], 0.5, 0.7, 1.85, '#12181c', yaw);
    for (const u of [-1.5, 2.4])
      for (const v of [-0.85, 0.85]) {
        const r = p(u, v);
        deco('steel', r[0], y + 0.36, r[1], 0.7, 0.7, 0.3, '#111', yaw);
      }
  }
  function bus(x, z, yaw) {
    const y = H(x, z),
      c = cos(yaw),
      s = sin(yaw);
    box('steel', x, y + 0.95, z, 11, 1.15, 2.5, '#c9c4b2', {yaw});
    box('steel', x, y + 2.75, z, 11, 0.35, 2.5, '#c9c4b2', {yaw});
    deco('steel', x, y + 1.2, z, 11.04, 0.28, 2.54, '#b0402c', yaw);
    for (let i = -3; i <= 3; i++)
      for (const v of [-1.18, 1.18])
        box('steel', x + c * i * 1.78 + s * v, y + 2.05, z - s * i * 1.78 + c * v, 0.16, 1.1, 0.1, '#5a5d5c', {yaw});
    for (const u of [-3.6, 3.4])
      for (const v of [-1.05, 1.05]) deco('steel', x + c * u + s * v, y + 0.45, z - s * u + c * v, 0.95, 0.9, 0.35, '#111', yaw);
  }
  /* mobilier urbain */
  const lampes = [];
  function lampe(x, z, yaw) {
    const y = H(x, z);
    box('steel', x, y + 2.6, z, 0.13, 5.2, 0.13, '#3b4346');
    deco('steel', x + cos(yaw) * 0.7, y + 5.2, z - sin(yaw) * 0.7, 1.5, 0.09, 0.09, '#3b4346', yaw);
    deco('steel', x + cos(yaw) * 1.35, y + 5.13, z - sin(yaw) * 1.35, 0.6, 0.1, 0.24, '#e8e2cc', yaw);
  }
  function feu(x, z, yaw) {
    const y = 0.14;
    box('steel', x, y + 1.6, z, 0.12, 3.2, 0.12, '#2f3436');
    deco('steel', x + sin(yaw) * 0.16, y + 2.9, z + cos(yaw) * 0.16, 0.3, 0.85, 0.24, '#1c1f20', yaw);
    ['#c22b1c', '#c98f1c', '#2c9a48'].forEach((c, i) =>
      deco('steel', x + sin(yaw) * 0.29, y + 3.16 - i * 0.26, z + cos(yaw) * 0.29, 0.17, 0.17, 0.03, c, yaw)
    );
  }
  const banc = (x, z, yaw) => {
    const y = H(x, z);
    box('wood', x, y + 0.43, z, 1.7, 0.09, 0.5, '#7c5a36', {yaw, br: 1});
    deco('wood', x - sin(yaw) * 0.24, y + 0.75, z - cos(yaw) * 0.24, 1.7, 0.4, 0.07, '#7c5a36', yaw);
    for (const t of [-0.65, 0.65]) deco('steel', x + cos(yaw) * t, y + 0.2, z - sin(yaw) * t, 0.08, 0.42, 0.46, '#2c3032', yaw);
  };
  const benne = (x, z, yaw) => {
    const y = H(x, z);
    box('metal', x, y + 0.65, z, 2, 1.15, 1.1, '#2f6b48', {yaw});
    deco('steel', x, y + 1.26, z, 2.06, 0.08, 1.16, '#1c3a2a', yaw);
  };
  const beton = (x, z, yaw, n = 1) => {
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * 2.15;
      box('stone', x + cos(yaw) * u, 0.45 + H(x, z), z - sin(yaw) * u, 2.05, 0.9, 0.5, i % 2 ? '#b7b2a5' : '#a9a498', {
        yaw: yaw + (R() - 0.5) * 0.12
      });
    }
  };
  const pots = [];
  const arbre = (x, z, s) => {
    pots.push([x, z, s || 0.75 + R() * 0.3]);
    box('wood', x, H(x, z) + 1.6, z, 0.3, 3.2, 0.3, '#6d5a44', {ghost: 1});
  };
  const abri = (x, z, yaw) => {
    const y = 0.14,
      c = cos(yaw),
      s = sin(yaw);
    box('steel', x, y + 2.45, z, 3.6, 0.1, 1.5, '#39464c', {yaw});
    for (const t of [-1.7, 1.7]) box('steel', x + c * t - s * 0.6, y + 1.2, z - s * t - c * 0.6, 0.09, 2.4, 0.09, '#39464c', {yaw});
    box('steel', x - s * 0.66, y + 0.55, z - c * 0.66, 3.4, 1, 0.06, '#7d98a3', {yaw});
    box('wood', x - s * 0.35, y + 0.45, z - c * 0.35, 2.4, 0.08, 0.4, '#7c5a36', {yaw});
  };
  /* parking à étage avec rampe */
  function parking(x0, z0, x1, z1) {
    const w = x1 - x0,
      d = z1 - z0,
      rx = x1 - 2.2,
      dk = x0 + (w - 4.6) / 2,
      dw = w - 4.6,
      y1 = 3.3;
    for (let i = 0; i < floor(dw / 4); i++)
      for (let j = 0; j < floor(d / 4); j++) {
        const a = dw / floor(dw / 4),
          b = d / floor(d / 4);
        box('stone', x0 + a * (i + 0.5), y1 - 0.16, z0 + b * (j + 0.5), a, 0.32, b, '#75736d');
        if (i && j) box('stone', x0 + a * i, 1.55, z0 + b * j, 0.45, 3.1, 0.45, '#b8b5ac');
      }
    for (let k = 0; k < 22; k++) box('stone', rx, 0.14 + ((k + 1) * (y1 - 0.14)) / 22 - 0.2, z0 + 1.2 + k * 0.66, 4.1, 0.4, 0.7, '#97958e');
    box(
      'stone',
      rx,
      y1 - 0.16,
      z0 + 1.2 + 22 * 0.66 + (z1 - z0 - 1.2 - 22 * 0.66) / 2 - 0.3,
      4.4,
      0.32,
      max(0.5, z1 - z0 - 1.2 - 22 * 0.66),
      '#a5a39c'
    );
    for (const [a, b, c, e] of [
      [dk, z0 + 0.1, dw, 0.2],
      [dk, z1 - 0.1, dw, 0.2]
    ]) {
      box('stone', a, y1 + 0.5, b, c, 1, e, '#b3b0a7');
    }
    box('stone', x0 + 0.1, y1 + 0.5, (z0 + z1) / 2, 0.2, 1, d, '#b3b0a7');
    box('stone', x1 - 0.05, 1.8, (z0 + z1) / 2, 0.2, 3.4, d, '#b3b0a7');
    box('stone', x0 + dw + 0.05, y1 + 0.5, z0 + d * 0.36, 0.2, 1, d * 0.66, '#b3b0a7');
    box('stone', x0 + dw * 0.3, 0.62, z0 + 0.1, dw * 0.5, 0.96, 0.2, '#b3b0a7');
    box('stone', x0 + dw * 0.7, 0.62, z1 - 0.1, dw * 0.4, 0.96, 0.2, '#b3b0a7');
    box('stone', x0 + 0.1, 0.62, (z0 + z1) / 2, 0.2, 0.96, d * 0.6, '#b3b0a7');
    for (let i = 0; i < 3; i++) {
      if (R() < 0.8) car(x0 + 3 + i * 5, z0 + 3.4, PI / 2);
      if (R() < 0.7) car(x0 + 3 + i * 5, z1 - 3.4, -PI / 2, {y: y1});
      if (R() < 0.5) car(x0 + 3 + i * 5, z1 - 3.6, PI / 2);
    }
    b_pk.push({x: dk, z: (z0 + z1) / 2, w: dw, d, y: y1});
    deco('steel', x0 + 1.2, 4.9, z1 + 0.1, 1.5, 1.5, 0.12, '#1f4f9a');
    deco('steel', x0 + 1.05, 4.9, z1 + 0.18, 0.2, 1, 0.05, '#fff');
    deco('steel', x0 + 1.3, 5.2, z1 + 0.18, 0.4, 0.16, 0.05, '#fff');
    deco('steel', x0 + 1.3, 4.9, z1 + 0.18, 0.4, 0.16, 0.05, '#fff');
    deco('steel', x0 + 1.48, 5.05, z1 + 0.18, 0.16, 0.4, 0.05, '#fff');
  }
  const b_pk = (MB.pk = []);
  /* chantier : ossature sans murs, échafaudage, grue */
  function chantier(x0, z0, x1, z1) {
    const nx = floor((x1 - x0 - 4) / 2),
      nz = min(8, floor((z1 - z0 - 2) / 2)),
      x = x0 + nx + 0.5,
      z = (z0 + z1) / 2,
      b = {w: [], all: [], n: 0, x, z, nx, nz, F: 2, city: 1, open: 1, stairs: 0};
    blds.push(b);
    const X0 = x - nx + 1.02,
      Z0 = z - nz + 2.3,
      fl = f => (f ? 0.3 + f * 3 : 0.14);
    for (let f = 1; f <= 3; f++)
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) {
          if ((i === 0 && (j === 1 || j === 2)) || (f === 3 && i + j > nx) || (f === 2 && R() < 0.05)) continue;
          b.all.push(
            box('stone', x + (i - (nx - 1) / 2) * 2, fl(f) - 0.13, z + (j - (nz - 1) / 2) * 2, 2, 0.26, 2, '#b0ada4', {br: 1, bld: b})
          );
        }
    for (let f = 0; f < 3; f++) {
      for (let i = 0; i <= nx; i += 3)
        for (let j = 0; j <= nz; j += nz / 2) {
          if (f === 2 && i > nx * 0.6) continue;
          b.all.push(
            box(
              'stone',
              x - nx + min(nx * 2 - 0.2, max(0.2, i * 2)),
              fl(f) + 1.42,
              z - nz + min(nz * 2 - 0.2, max(0.2, j * 2)),
              0.4,
              2.84,
              0.4,
              '#a3a097'
            )
          );
        }
      if (f < 2) stairs(b, X0, Z0, fl(f), fl(f + 1));
    }
    for (let f = 0; f < 2; f++)
      for (let i = 1; i < nx; i++)
        if (R() < 0.45)
          b.all.push(
            box('mur', x + (i - (nx - 1) / 2) * 2, fl(f) + 0.55, z + (R() < 0.5 ? 1 : -1) * (nz - 0.2), 2, 1.1, 0.3, '#a8654c', {br: 1})
          );
    for (let i = 0; i <= nx; i += 2)
      for (let f = 0; f < 2; f++) {
        deco('steel', x - nx + i * 2, 1.6 + f * 3, z + nz + 1.1, 0.07, 3.1, 0.07, '#b98a2a');
        if (i < nx) box('wood', x - nx + i * 2 + 2, fl(f + 1) - 0.05, z + nz + 0.65, 4, 0.07, 1.0, '#9a7a4a');
      }
    bags(x + nx + 1.6, z - 3, PI / 2, 4, 2);
    crate(x + nx + 1.4, z + 4, 1.2, 0.2);
    crate(x - 2, z0 + 1, 1.1);
    box('wood', x + 2, 0.14 + 0.35, z + nz - 2.4, 2.4, 0.7, 1.1, '#b39460', {br: 1});
    const gx = x1 - 1.6,
      gz = z1 - 2;
    for (let k = 0; k < 11; k++)
      for (const a of [-0.55, 0.55])
        for (const c of [-0.55, 0.55])
          k < 1
            ? box('steel', gx + a, 1.5, gz + c, 0.12, 3, 0.12, '#d29a22')
            : deco('steel', gx + a, 1.5 + k * 3, gz + c, 0.12, 3.05, 0.12, '#d29a22');
    for (let k = 0; k < 12; k++) deco('steel', gx, 2.9 + k * 2.9, gz, 1.2, 0.09, 1.2, '#d29a22');
    deco('steel', gx - 9, 33.6, gz, 32, 0.5, 0.8, '#d29a22');
    deco('stone', gx + 7, 32.6, gz, 2.6, 2.2, 1.6, '#8b8880');
    deco('steel', gx, 34.8, gz, 1.6, 2.4, 1.6, '#d29a22');
    deco('steel', gx - 14, 26, gz, 0.05, 15, 0.05, '#222');
    b.n = 1;
    b.w.length = 0;
  }
  function station(x0, z0, x1, z1) {
    const x = (x0 + x1) / 2,
      z = z1 - 6.2;
    box('stone', x, 4.7, z, min(16, x1 - x0 - 1), 0.5, 8, '#e2ddd0');
    deco('steel', x, 4.7, z, min(16, x1 - x0 - 1) + 0.1, 0.24, 8.1, '#b5321f');
    for (const a of [-5, 5]) for (const b of [-2.6, 2.6]) box('steel', x + a, 2.3, z + b, 0.3, 4.4, 0.3, '#d8d6cf');
    for (const a of [-5, 5]) {
      box('stone', x + a, 0.24, z, 1.3, 0.22, 4.2, '#b9b6ac');
      for (const b of [-1, 1]) {
        box('steel', x + a, 1.05, z + b, 0.6, 1.55, 0.85, '#d6d3ca');
        deco('steel', x + a, 1.5, z + b, 0.64, 0.4, 0.6, '#1a2126');
        barrel(x + a, z + b * 2.6, 1);
      }
    }
    car(x, z - 0.4, 0.05);
    immeuble(x, z0 + 4.2, min(8, floor((x1 - x0) / 2)), 4, 1, {shop: 4, front: 0, col: '#d8d3c4', hall: 1});
  }
  function place(x0, z0, x1, z1) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2;
    deco('stone', x, 0.08, z, x1 - x0, 0.2, z1 - z0, '#94876c');
    deco('bag', x - 4.4, 0.13, z + 5, 4.6, 0.24, 6, '#5f7a3c');
    deco('bag', x + 4.4, 0.13, z - 5, 4.6, 0.24, 6, '#5f7a3c');
    const fg = new Mk()
      .add(cy(3.1, 0.55), S('#b4ac9b', 0.9, 0), 0, 0.27, 0, PI / 2)
      .add(cy(2.7, 0.1), S('#3f7486', 0.12, 0.1), 0, 0.52, 0, PI / 2)
      .add(cy(0.5, 1.7), S('#b4ac9b', 0.9, 0), 0, 1.1, 0, PI / 2)
      .add(cy(1.2, 0.18), S('#b4ac9b', 0.9, 0), 0, 1.95, 0, PI / 2)
      .add(cy(0.24, 1.2), S('#b4ac9b', 0.9, 0), 0, 2.5, 0, PI / 2)
      .out();
    fg.position.set(x, 0.14, z);
    fg.traverse(o => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true;
    });
    G.add(fg);
    box('stone', x, 0.42, z, 5.6, 0.56, 3.2, '#000', {ghost: 1});
    box('stone', x, 0.42, z, 3.2, 0.56, 5.6, '#000', {ghost: 1});
    box('stone', x, 1.5, z, 1, 2.4, 1, '#000', {ghost: 1});
    for (const [a, b] of [
      [-5, 6],
      [-3.4, 3.6],
      [5, -6],
      [3.4, -3.6],
      [-5.6, -7],
      [5.6, 7]
    ])
      arbre(x + a, z + b, 1);
    banc(x - 3.6, z - 4, 0.4);
    banc(x + 3.6, z + 4, PI + 0.4);
    banc(x - 1, z + 7.6, PI);
    banc(x + 1, z - 7.6, 0);
    beton(x + 5, z + 1.5, PI / 2, 2);
    box('metal', x - 5.4, 1.4, z - 1.5, 2, 2.5, 1.8, '#2d5d4c');
    sign(10, x - 5.4, 2.35, z - 0.56, 1.8, 0);
  }
  /* affectation des îlots, du nord au sud */
  const PLAN = ['SbSaSS', 'aPbmbS', 'SbKhCa', 'amhbPS', 'SCbGab', 'bSaSbS'];
  let sh = 0;
  cityH.Z.forEach(([c, d], r) =>
    cityH.X.forEach(([a, b], k) => {
      const x0 = a + 2.6,
        x1 = b - 2.6,
        z0 = c + 2.6,
        z1 = d - 2.6,
        w = x1 - x0,
        D = z1 - z0,
        x = (x0 + x1) / 2,
        z = (z0 + z1) / 2,
        t = PLAN[r][k],
        nx = min(12, floor(w / 2));
      if (t === 'S') bloc(x0, z0, x1, z1);
      else if (t === 'P') parking(x0, z0, x1, z1);
      else if (t === 'C') chantier(x0, z0, x1, z1);
      else if (t === 'G') station(x0, z0, x1, z1);
      else if (t === 'K') place(x0, z0, x1, z1);
      else if (t === 'm') {
        immeuble(x, z, nx, min(9, floor(D / 2)), 1, {shop: 9, front: 1 && 0, rack: 1, hall: 1, side: 1, col: '#cfcabd', blind: 1});
      } else if (t === 'h')
        immeuble(x, z, nx, min(8, floor(D / 2)), r === 2 ? 4 : 3, {
          shop: r === 2 ? 8 : 2,
          front: r === 2 ? 0 : 2,
          side: 1,
          balc: 1,
          col: r === 2 ? '#b9a58a' : '#9c5a43'
        });
      else {
        const n1 = max(3, floor(nx * 0.5)),
          F = t === 'a' ? 3 : 2,
          q = 4;
        immeuble(x0 + nx, z1 - q, nx, q, F + (R() < 0.4 ? 1 : 0), {
          shop: t === 'b' ? [0, 1, 3, 5, 6, 7, 11, 4][sh++ % 8] : undefined,
          front: 0,
          balc: t === 'a',
          ph: r % 2
        });
        // seconde rangée au fond, cour entre les deux
        if (nx >= 9) {
          immeuble(x0 + n1, z0 + q, n1, q, F, {shop: t === 'b' ? [2, 10, 1, 11][sh % 4] : undefined, front: 2, balc: 1});
          if (R() < 0.5) solide(x0 + n1 * 2 + 1.4, z0, x1, z0 + 7, rnd_(7, 13));
        } else immeuble(x0 + nx, z0 + q, nx, q, F, {front: 2, balc: 1});
        const cz = (z0 + 2 * q + z1 - 2 * q) / 2;
        if (D > 18.5) {
          benne(x - w * 0.3, cz, 0);
          crate(x + w * 0.2, cz, 1, 0.3);
        }
      }
    })
  );
  /* rues : voitures, barrages, arbres d'alignement, lampadaires */
  const cr = (v, s, m = 5) => s.some(([c, h]) => abs(v - c) < h + m);
  for (const [c, h] of cityH.SX)
    for (let z = -104; z < 105; z += 6.2) {
      if (cr(z, cityH.SZ)) continue;
      const s = R() < 0.5 ? 1 : -1;
      if (R() < 0.36) car(c + s * (h - (h > 7 ? 1.2 : 1.1)), z, s > 0 ? PI / 2 : -PI / 2);
      if (R() < 0.4) arbre(c - s * (h + 1), z + 1.5);
      else if (R() < 0.4) lampe(c + s * (h + 0.6), z, s > 0 ? PI : 0);
    }
  for (const [c, h] of cityH.SZ)
    for (let x = -104; x < 105; x += 6.2) {
      if (cr(x, cityH.SX)) continue;
      const s = R() < 0.5 ? 1 : -1;
      if (R() < 0.36) car(x, c + s * (h - 1.1), s > 0 ? 0 : PI);
      if (R() < 0.35) arbre(x + 1.5, c - s * (h + 1));
      else if (R() < 0.4) lampe(x, c + s * (h + 0.6), s > 0 ? PI / 2 : -PI / 2);
    }
  for (const [a, h] of cityH.SX)
    for (const [b, e] of cityH.SZ)
      if (h > 7 || e > 7) {
        feu(a + h + 0.5, b + e + 0.5, 0);
        feu(a - h - 0.5, b - e - 0.5, PI);
      }
  bus(6.6, 22, PI / 2 + 0.12);
  bus(-52, -2.2, 0.2);
  van(43, -20, 1.4, '#c9c6ba');
  van(-31, 54, -1.5, '#38566b');
  van(66, 38, 0.15, '#a03a26');
  van(24, -44, 3.3, '#d3cfc2');
  for (const [x, z, y] of [
    [2, -30, 0.7],
    [-50, 38, 2.4],
    [42, 58, 1.1],
    [70, -3, 0.4],
    [-28, -60, 1.9]
  ])
    car(x, z, y, {burn: 1});
  beton(4, -62, 0, 5);
  beton(-52, -44, PI / 2, 3);
  beton(44, 8, 0.1, 4);
  beton(4, 56, 0, 5);
  beton(-86, -4, PI / 2, 5);
  beton(96, 36, PI / 2, 4);
  beton(24, -6, PI / 2, 2);
  beton(-72, 20, 0, 3);
  bags(8, -12, 0, 5);
  bags(-12, 2, PI / 2, 4);
  bags(40, -38, 0.5, 5);
  bags(-34, 32, 1.2, 4);
  bags(48, 72, 0, 5);
  bags(-68, -74, 0.8, 4);
  abri(13.4, 16, -PI / 2);
  abri(-46, 5.3, PI);
  abri(37, -13.4, 0);
  for (const [x, z] of [
    [9.8, -14.6],
    [-26, 34],
    [51.6, 29],
    [-37.4, -35],
    [14, 43.6],
    [77, -34]
  ])
    benne(x, z, R() < 0.5 ? 0 : PI / 2);
  for (const [x, z] of [
    [-8, -46],
    [47, -60],
    [-66, 26],
    [60, -1],
    [-20, 72]
  ]) {
    barrel(x, z, 1);
    barrel(x + 0.7, z + 0.3, 0);
  }
  /* pourtour : rues murées, immeubles et silhouette lointaine */
  for (const s of [-1, 1]) {
    for (const [c, h] of cityH.SX) {
      box('stone', c, 1.5, s * 111, h * 2 + 1, 3, 1, '#9b988f');
      beton(c, s * 108, 0, 3);
      solide(c - h, s > 0 ? 113 : -135, c + h, s > 0 ? 135 : -113, rnd_(12, 24));
    }
    for (const [c, h] of cityH.SZ) {
      box('stone', s * 111, 1.5, c, 1, 3, h * 2 + 1, '#9b988f');
      solide(s > 0 ? 113 : -135, c - h, s > 0 ? 135 : -113, c + h, rnd_(12, 24));
    }
    for (let i = 0; i < 9; i++) {
      const u = -126 + i * 28;
      solide(u, s > 0 ? 112.5 : -140, u + rnd_(18, 27), s > 0 ? 140 : -112.5, rnd_(12, 30));
      solide(s > 0 ? 112.5 : -140, u, s > 0 ? 140 : -112.5, u + rnd_(18, 27), rnd_(12, 30));
    }
  }
  for (let i = 0; i < 110; i++) {
    const a = R() * 6.283,
      r = rnd_(165, 330),
      h = rnd_(14, 34) + (R() < 0.16 ? rnd_(15, 45) : 0);
    deco('fac', cos(a) * r, h / 2, sin(a) * r, rnd_(14, 30), h, rnd_(14, 30), pick(FAC), R() * 0.4);
  }
  finish();
  finishBarrels();
  for (const k in vis) {
    const l = vis[k],
      im = new T.InstancedMesh(k === 'bag' ? new T.BoxGeometry(1, 1, 1) : new T.BoxGeometry(1, 1, 1), BM[k], l.length);
    l.forEach(([x, y, z, w, h, d, c, yaw], i) => {
      _o.position.set(x, y, z);
      _o.rotation.set(0, yaw, 0);
      _o.scale.set(w, h, d);
      _o.updateMatrix();
      im.setMatrixAt(i, _o.matrix);
      im.setColorAt(i, c);
    });
    im.castShadow = k !== 'fac';
    im.receiveShadow = true;
    im.frustumCulled = false;
    G.add(im);
  }
  {
    const m = brut(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.38, metalness: 0.25, envMapIntensity: 1}), 8),
      mb = brut(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.95}), 8);
    for (const [f, mt] of [
      [0, m],
      [1, mb]
    ]) {
      const l = cars.filter(c => !!c[5] === !!f),
        im = new T.InstancedMesh(cg, mt, l.length);
      l.forEach(([x, y, z, yaw, c], i) => {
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
  {
    const lg = new T.IcosahedronGeometry(1, 2),
      p = lg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        k = 0.74 + vn(x * 3 + 20, y * 3 + z * 3.1 + 20) * 0.5;
      p.setXYZ(i, x * k, y * k, z * k);
    }
    lg.computeVertexNormals();
    const K = 5,
      a = new T.InstancedMesh(new T.CylinderGeometry(0.08, 0.15, 3.4, 7), mat({color: C('#6d5a44')}, 'wood'), pots.length),
      b = new T.InstancedMesh(lg, mat({}, 'dirt'), pots.length * K);
    pots.forEach(([x, z, s], i) => {
      const y = H(x, z);
      _o.position.set(x, y + 1.7 * s, z);
      _o.rotation.set(0, R() * 6, 0);
      _o.scale.setScalar(s);
      _o.updateMatrix();
      a.setMatrixAt(i, _o.matrix);
      const c = C(['#6cc04a', '#93d050', '#4fb050'][i % 3]);
      for (let k = 0; k < K; k++) {
        const t = k * 2.4;
        _o.position.set(x + cos(t) * 0.6 * s * (k ? 1 : 0), y + (3.5 + (k % 3) * 0.55) * s, z + sin(t) * 0.6 * s * (k ? 1 : 0));
        _o.rotation.set(R() * 6, R() * 6, 0);
        _o.scale.setScalar(s * (0.85 + R() * 0.3));
        _o.updateMatrix();
        b.setMatrixAt(i * K + k, _o.matrix);
        b.setColorAt(i * K + k, c.clone().multiplyScalar(0.8 + R() * 0.4));
      }
    });
    for (const m of [a, b]) {
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      G.add(m);
    }
    ARB.push([a, b, G]);
  }
  /* carte vue de dessus */
  const cm = (MB.map = document.createElement('canvas'));
  cm.width = cm.height = 1024;
  const g = cm.getContext('2d'),
    k = 1024 / 240,
    u = v => (v + 120) * k;
  g.fillStyle = '#3b4246';
  g.fillRect(0, 0, 1024, 1024);
  g.fillStyle = '#667073';
  for (const [a, b] of cityH.X) for (const [c, d] of cityH.Z) g.fillRect(u(a), u(c), (b - a) * k, (d - c) * k);
  for (const b of bx) {
    if (b.m === 'bag' || (b.y > 8 && b.m !== 'fac')) continue;
    const en = b.bld || b.wall;
    g.save();
    g.translate(u(b.x), u(b.z));
    g.rotate(-b.yaw);
    g.fillStyle = b.m === 'fac' ? '#8d959a' : b.roof ? '#d9cfba' : b.ghost ? '#7f8b90' : en ? '#e6dcc6' : '#a9b0b0';
    if (!en || b.roof || b.wall) g.fillRect(-b.hx * k, -b.hz * k, b.hx * 2 * k, b.hz * 2 * k);
    g.restore();
  }
  for (const b of blds) MB.poi.push({x: b.x, z: b.z});
  for (const p of b_pk) MB.poi.push({x: p.x, z: p.z});
  MB.poi.push({x: -14, z: -24}, {x: 4, z: -4});
}
