/* ---------- le couteau en main : trois coups, une façon de le sortir, une de le regarder ---------- */
// Un coup part à l'appui et porte un dixième de seconde plus tard, sur ce qui est alors devant la lame : un seul suffit.
// Mêmes partitions que les gestes des armes (755) ; d : durée en secondes, t : instant où le coup porte ;
// tour : le couteau tourne sur son doigt, pour ceux qui savent le faire
const ALLONGE = 2.15,
  // où il est au repos : tangage, lacet, roulis ; puis tenu lame en bas, comme une griffe
  TENUE = [0.52, 0.46, -0.1],
  TENUE_INV = [-0.5, 0.7, PI + 0.3],
  GARDE_G = [
    [0, 'libre', 'souple'],
    [0.26, 'ecarte', 'souple'],
    [0.62, 'ecarte', 'souple'],
    [1, 'libre', 'souple']
  ],
  ZERO = [0, 0, 0, 0, 0, 0];
const COUPS = {
  // de droite à gauche
  taille: {
    no: 'ct',
    d: 0.48,
    t: 0.24,
    G: GARDE_G,
    arme: [
      [0, ...ZERO],
      [0.12, 0.05, 0.06, 0.05, 0.1, -0.8, -0.9],
      [0.26, -0.07, 0.1, -0.13, -0.32, 0.25, -1.3],
      [0.38, -0.29, 0.03, -0.05, -0.5, 1.3, -1.45],
      [0.56, -0.28, -0.05, 0.03, -0.42, 1.25, -1.1],
      [1, ...ZERO]
    ]
  },
  // et retour
  revers: {
    no: 'cr',
    d: 0.48,
    t: 0.25,
    G: GARDE_G,
    arme: [
      [0, ...ZERO],
      [0.14, -0.22, 0.02, 0.02, -0.3, 1.1, 0.95],
      [0.27, -0.11, 0.055, -0.13, 0.02, 0.35, 1.15],
      [0.39, 0.07, 0.07, -0.07, 0.3, -0.75, 1.2],
      [0.58, 0.09, 0, 0.01, 0.2, -0.8, 0.85],
      [1, ...ZERO]
    ]
  },
  // droit devant, quand on a quelqu'un au bout de la lame
  estoc: {
    no: 'ce',
    d: 0.56,
    t: 0.19,
    G: GARDE_G,
    arme: [
      [0, ...ZERO],
      [0.09, 0.02, -0.01, 0.1, -0.05, -0.12, -0.3],
      [0.2, -0.1, 0.065, -0.24, -0.2, -0.2, 0.25],
      [0.34, -0.105, 0.05, -0.21, -0.24, -0.16, 0.5],
      [0.56, -0.03, 0.0, 0.05, -0.08, -0.08, 0.2],
      [1, ...ZERO]
    ]
  }
};
// la griffe : on accroche au lieu de trancher
const GRIFFES = {
  taille: {
    ...COUPS.taille,
    no: 'gt',
    arme: [
      [0, ...ZERO],
      [0.12, 0.08, 0.1, 0.03, 0.35, -0.7, 0.3],
      [0.26, -0.05, 0.13, -0.16, 0.5, 0.3, 0.9],
      [0.38, -0.27, 0.06, -0.06, 0.3, 1.25, 1.3],
      [0.56, -0.26, -0.03, 0.02, 0.2, 1.15, 1],
      [1, ...ZERO]
    ]
  },
  revers: {
    ...COUPS.revers,
    no: 'gr',
    arme: [
      [0, ...ZERO],
      [0.14, -0.22, 0.08, 0.03, 0.3, 1.1, -0.8],
      [0.27, -0.08, 0.13, -0.17, 0.5, 0.3, -1.1],
      [0.39, 0.1, 0.08, -0.06, 0.4, -0.75, -1.3],
      [0.58, 0.09, 0, 0.02, 0.25, -0.6, -0.9],
      [1, ...ZERO]
    ]
  },
  estoc: {
    ...COUPS.estoc,
    no: 'ge',
    arme: [
      [0, ...ZERO],
      [0.1, 0.02, 0.14, 0.06, 0.75, -0.2, 0],
      [0.21, -0.1, 0.08, -0.26, -0.15, -0.3, 0.2],
      [0.35, -0.11, 0.03, -0.24, -0.3, -0.25, 0.25],
      [0.56, -0.03, -0.01, 0.05, -0.05, -0.1, 0.1],
      [1, ...ZERO]
    ]
  }
};
const TOUR_SORTIE = [
    [0, 0],
    [0.1, 0],
    [0.62, 2 * PI],
    [1, 2 * PI]
  ],
  SORTIE = {
    no: 'cs',
    d: 0.62,
    t: 2,
    arme: [
      [0, 0.03, -0.03, 0.05, 0.5, -0.6, 0.5],
      [0.42, -0.02, 0.03, -0.03, -0.16, 0.22, -0.2],
      [0.72, 0.004, -0.004, 0, 0.03, -0.03, 0.03],
      [1, ...ZERO]
    ]
  },
  EXAMEN = {
    no: 'cx',
    arme: [
      [0, ...ZERO],
      [0.15, -0.12, 0.075, 0, -0.34, 0.86, 0.1],
      [0.4, -0.125, 0.08, 0, -0.26, 0.98, 0],
      [0.55, -0.12, 0.085, 0.01, -0.3, 0.9, 2.9],
      [0.8, -0.125, 0.08, 0.01, -0.36, 1, 3.1],
      [1, ...ZERO]
    ]
  },
  EXAMEN_INV = {
    no: 'cy',
    arme: [
      [0, ...ZERO],
      [0.15, -0.1, 0.1, 0, 0.5, 0.75, 0.1],
      [0.4, -0.105, 0.105, 0, 0.58, 0.9, 0.1],
      [0.55, -0.1, 0.11, 0.01, 0.55, 0.1, 0.05],
      [0.8, -0.1, 0.105, 0.01, 0.6, -0.1, 0.05],
      [1, ...ZERO]
    ]
  },
  TOUR_EXAMEN = [
    [0, 0],
    [0.36, 0],
    [0.55, 2 * PI],
    [0.74, 2 * PI],
    [0.94, 4 * PI],
    [1, 4 * PI]
  ];
const cout_ = {
  ges: null, // le geste en cours, et où il en est
  P: 0,
  porte: false, // le coup a déjà porté
  lache: 0, // les doigts s'ouvrent pendant qu'il tourne
  gel: 0, // un très court arrêt quand la lame touche
  main: false, // on l'avait déjà en main à l'image d'avant
  rang: 0
};
// on le rappelle tant que le joueur n'a pas sorti le couteau de lui-même, une fois pour toutes
let lameVue = false;
try {
  lameVue = !!localStorage.getItem('ldr-lame');
} catch (e) {}
const aideLame = () => (lameVue || isT || w_().melee ? '' : `${K('couteau')} pour sortir le couteau : on court plus vite`);
function lameApprise() {
  if (lameVue) return;
  lameVue = true;
  try {
    localStorage.setItem('ldr-lame', '1');
  } catch (e) {}
}
// ce qui se trouve devant la lame : l'ennemi le plus près du centre de la vue, à moins de R mètres, sans mur entre deux
const EVENTAIL = [
  [0, 0],
  [0.09, 0],
  [-0.09, 0],
  [0, -0.13],
  [0, 0.1],
  [0.2, -0.05],
  [-0.2, -0.05],
  [0.1, -0.3],
  [-0.1, -0.3],
  [0.32, -0.05],
  [-0.32, -0.05]
];
function devantLame(R) {
  const d = V();
  for (const [x, y] of EVENTAIL) {
    d.set(x, y, -1).normalize().transformDirection(cam.matrixWorld);
    const mur = castWorld(cam.position, d, R) ? hitR.t : R;
    let b = null;
    for (const e of bots) {
      if (e.dead || e.off || !foe(e, me)) continue;
      const h = hitBot(e, cam.position, d, b ? b.t : mur);
      if (h) b = {...h, e, d: d.clone()};
    }
    if (b) return b;
  }
  return null;
}
function coupDeCouteau(w) {
  me.cd += 60 / w.rpm;
  me.since = 0;
  gun.mc = 0;
  cout_.porte = false;
  const b = devantLame(3),
    jeu_ = w.g.inv ? GRIFFES : COUPS;
  me.pn = -(me.pn || -1);
  me.coup = b && b.t < ALLONGE + 0.2 ? jeu_.estoc : me.pn > 0 ? jeu_.taille : jeu_.revers;
  // un pas vers celui qu'on a presque
  if (b && b.t > 1.3 && me.ground && !me.co) {
    me.vel.x += b.d.x * 3.4;
    me.vel.z += b.d.z * 3.4;
  }
  sp.cz.v += me.pn * 0.16;
  A.souffleLame(me.coup.no[1] === 'e');
  if (jeu.multi) direCoup();
}
// la lame passe
function porterCoup(w) {
  const b = devantLame(ALLONGE),
    c = COUPS[me.coup.no[1] === 'e' ? 'estoc' : 'taille'],
    f = V(0, 0, -1).transformDirection(cam.matrixWorld);
  if (b) {
    cout_.gel = 0.055;
    A.planter(b.e.p);
    rumble(0.8, 0.5, 110);
    sp.cz.v += me.pn * 0.5;
    sp.dip.v -= 0.25;
    hurt(b.e, w.dmg, me, me.p, b.z === 'head', w.name, b.d.multiplyScalar(c === COUPS.estoc ? 5 : 4), b.t);
    return;
  }
  if (!castWorld(cam.position, f, ALLONGE * 0.82)) return;
  // le mur renvoie la lame
  _p.copy(cam.position).addScaledVector(f, hitR.t - 0.02);
  const m = hitR.m;
  A.mat(_p, m);
  cout_.gel = 0.04;
  sp.cz.v += 0.35 * me.pn;
  sp.z.v += 1.4;
  rumble(0.35, 0.3, 60);
  for (let i = 0; i < (m === 'metal' ? 9 : 4); i++)
    fire.add(
      _p,
      sr() * 2,
      rnd(0.4, 2.6),
      sr() * 2,
      rnd(0.12, 0.3),
      0.045,
      0.01,
      m === 'metal' ? [1, 0.78, 0.4] : [0.8, 0.74, 0.62],
      1.3,
      9,
      1
    );
}
// quel geste jouer, et où il en est ; appelé à chaque image tant qu'on l'a en main
function gesteCouteau(dt) {
  const q = cout_,
    w = W[FIST];
  gun.mc = max(0, gun.mc - dt);
  // on vient de le prendre
  if (me.sw && !q.main) {
    me.coup = SORTIE;
    me.since = 0;
    q.porte = true;
    A.degaine(1);
  }
  q.main = true;
  if (me.heal > 0) me.coup = null;
  if (q.gel > 0) {
    q.gel -= dt;
    me.since -= dt * 0.85;
  }
  const c = me.coup;
  q.ges = null;
  q.P = 0;
  if (c) {
    const P = me.since / c.d;
    if (!q.porte && P >= c.t) {
      q.porte = true;
      porterCoup(w);
    }
    if (P < 1) {
      q.ges = c;
      q.P = P;
    } else me.coup = null;
  }
  if (!q.ges && gun.mc > 0) {
    q.ges = w.g.inv ? EXAMEN_INV : EXAMEN;
    q.P = 1 - gun.mc / 2.1;
  }
  return [q.ges, q.P];
}
// on a autre chose en main
function poserCouteau() {
  if (!cout_.main) return;
  cout_.main = false;
  me.coup = null;
  sillage.m.visible = false;
  sillage.n = 0;
}
const _pivot = V();
// pose le couteau dans la main : sa tenue de repos, et le tour sur le doigt des plus agiles
function tenirCouteau(g, rx, ry, rz, dt) {
  const T_ = g.inv ? TENUE_INV : TENUE,
    q = cout_,
    l = g.lame.children[0],
    id = W[FIST].hab;
  g.rotation.set(rx + T_[0], ry + T_[1], rz + T_[2], 'YXZ');
  if (g.inv) g.position.y += 0.045;
  q.lache = 0;
  if (id && LAME[id].tour) {
    const [a] = q.ges === SORTIE ? courbe(q.P, TOUR_SORTIE) : q.ges === EXAMEN || q.ges === EXAMEN_INV ? courbe(q.P, TOUR_EXAMEN) : [0];
    q.lache = 0.9 * sin((a % (2 * PI)) / 2) ** 0.5;
    if (g.inv) {
      // l'anneau tourne autour de l'index
      _pivot.set(0, 0.001, 0.056);
      l.rotation.x = a;
      l.position.copy(_pivot).sub(_v.copy(_pivot).applyAxisAngle(bras_.h.set(1, 0, 0), a));
      bras_.h.set(0, 0, 1);
    } else
      l.traverse(o => {
        // les deux moitiés du manche s'ouvrent et se referment, l'une après l'autre
        if (o.userData.aile) o.rotation.x = o.userData.aile > 0 ? -a * 0 : a;
      });
  }
  trainer(g, dt);
}
/* la traînée : l'air que fend la lame, derrière elle */
const TR = 12,
  sillage = (() => {
    const g = new T.BufferGeometry(),
      ix = [];
    for (let i = 0; i < TR - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(TR * 6), 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('color', new T.BufferAttribute(new Float32Array(TR * 8), 4).setUsage(T.DynamicDrawUsage));
    g.setIndex(ix);
    const m = new T.Mesh(
      g,
      new T.MeshBasicMaterial({vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false})
    );
    m.frustumCulled = false;
    m.visible = false;
    m.renderOrder = 3;
    rig.add(m);
    return {m, n: 0};
  })();
function trainer(g, dt) {
  // autant d'images qu'il en faut pour un dixième de seconde
  const n = clamp(Math.round(0.1 / max(dt, 1e-3)), 4, TR),
    c = cout_.ges,
    vif = c && c.t < 1 && cout_.P > 0.13 && cout_.P < 0.5,
    p = sillage.m.geometry.attributes.position,
    k = sillage.m.geometry.attributes.color,
    L = (LAME[W[FIST].hab] || ORIGINE).l;
  if (!vif) {
    sillage.m.visible = false;
    sillage.n = 0;
    return;
  }
  // la plus ancienne position sort, la nouvelle entre au bout
  p.array.copyWithin(0, 6);
  g.updateMatrix();
  _v.set(0, 0, (GARDE - L * 0.35) / 1e3).applyMatrix4(g.matrix);
  p.setXYZ(TR * 2 - 2, _v.x, _v.y, _v.z);
  _v.set(0, -0.004, (GARDE - L) / 1e3).applyMatrix4(g.matrix);
  p.setXYZ(TR * 2 - 1, _v.x, _v.y, _v.z);
  if (!sillage.n) for (let i = 0; i < TR - 1; i++) p.array.copyWithin(i * 6, TR * 6 - 6, TR * 6);
  sillage.n++;
  const f = smooth(0.13, 0.2, cout_.P) * (1 - smooth(0.34, 0.5, cout_.P)) * (c.no[1] === 'e' ? 0.35 : 1);
  for (let i = 0; i < TR; i++) {
    const a = max(0, (i - TR + n) / (n - 1)) ** 1.6 * f;
    k.setXYZW(i * 2, 0.95, 0.93, 0.86, a * 0.06);
    k.setXYZW(i * 2 + 1, 0.95, 0.93, 0.86, a * 0.52);
  }
  p.needsUpdate = k.needsUpdate = true;
  sillage.m.visible = true;
}
