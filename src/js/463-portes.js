/* ---------- portes des maisons : le joueur et les bots les ouvrent et les ferment ---------- */
// Chaque battant est une boîte de collision qui tourne autour de son gond. Fermé, il arrête tout le monde ; ouvert, il n'arrête plus
// que les balles. Tous les battants de la carte ne font qu'un seul objet à dessiner.
// les portes d'une carte : {b : maison, x, y, z : seuil, tx, tz : le long du mur, nx, nz : côté où elle s'ouvre, l : largeur, v : battants, o : ouverture, but, o0}
const // angles ouverts possibles, en radians, du plus commode au moins bon : à plat contre le mur, elle ne gêne personne
  ANGLES = [2.95, 2.6, 2.2, 1.9, 1.6];
// battants : 1, gond du côté cote (-1 ou 1) ; 2, un gond de chaque côté. gene(côté) : une fenêtre juste à côté, qu'elle ne doit pas couvrir
function porte(b, x, y, z, [tx, tz], [nx, nz], l, h, battants, cote, col, gene) {
  const p = {b, x, y, z, tx, tz, nx, nz, l, v: [], o: 0, but: 0, o0: hz(x, z, y) < 0.28 ? 1 : 0};
  for (const s of battants > 1 ? [-1, 1] : [cote]) {
    const w = l / battants,
      e = box('wood', x, y + h / 2, z, battants > 1 ? w + 0.01 : w - 0.02, h, 0.07, col, {ghost: 1, br: 1, porte: p});
    e.gond = [x + (tx * s * l) / 2, z + (tz * s * l) / 2, s, w];
    e.angle = gene && gene(s) ? 2.6 : ANGLES[0];
    b.all.push(e);
    p.v.push(e);
  }
  p.o = p.but = p.o0;
  portes.push(p);
  return p;
}
// une fois la maison meublée : chaque battant s'ouvre aussi grand que les murs et les meubles le permettent,
// et une porte simple prend ses gonds du côté où elle s'efface le mieux
function reglerPorte(p) {
  const passe = ([x, z, s, w], a) => {
      const dx = -s * p.tx * cos(a) + p.nx * sin(a),
        dz = -s * p.tz * cos(a) + p.nz * sin(a);
      return ![0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.98].some(k =>
        p.b.all.some(q => {
          if (q.porte || !q.on || q.y + q.hy < p.y + 0.3 || q.y - q.hy > p.y + 1.9) return false;
          const u = x + dx * w * k - q.x,
            v = z + dz * w * k - q.z;
          return abs(u * q.c - v * q.s) < q.hx + 0.03 && abs(u * q.s + v * q.c) < q.hz + 0.03;
        })
      );
    },
    // rien sur tout le chemin du battant, pas seulement là où il s'arrête
    essai = (gond, fin) =>
      ANGLES.find(a => {
        if (a > fin) return false;
        for (let c = 0.9; c < a; c += 0.12) if (!passe(gond, c)) return false;
        return passe(gond, a);
      }) || 1.6;
  for (const e of p.v) {
    const [x, z, s, w] = e.gond,
      a = essai(e.gond, e.angle);
    if (p.v.length < 2) {
      const autre = [2 * p.x - x, 2 * p.z - z, -s, w],
        c = essai(autre, e.angle);
      if (c > a) {
        e.gond = autre;
        e.angle = c;
        continue;
      }
    }
    e.angle = a;
  }
  tourner(p);
}
function tourner(p) {
  for (const e of p.v) {
    const a = p.o * p.o * (3 - 2 * p.o) * e.angle,
      [x, z, s, w] = e.gond,
      dx = -s * p.tx * cos(a) + p.nx * sin(a),
      dz = -s * p.tz * cos(a) + p.nz * sin(a);
    e.x = x + (dx * w) / 2;
    e.z = z + (dz * w) / 2;
    e.c = dx;
    e.s = -dz;
    e.yaw = atan2(-dz, dx);
    // entrouvert, on passe déjà
    e.libre = p.o > 0.3;
    if (e.im) place(e);
  }
}
// un battant d'un mètre sur un, mis ensuite à la taille de chacun : planches, deux panneaux, poignée de chaque côté
function montePortes(groupe) {
  portes.forEach(reglerPorte);
  const l = portes.flatMap(p => p.v),
    P = [],
    N = [],
    K = [],
    I = [],
    bloc = (x, y, z, w, h, d, k) => {
      const o = P.length / 3;
      for (let i = 0; i < CUBE.p.length; i += 3) {
        P.push(x + CUBE.p[i] * w, y + CUBE.p[i + 1] * h, z + CUBE.p[i + 2] * d);
        N.push(CUBE.n[i], CUBE.n[i + 1], CUBE.n[i + 2]);
        K.push(...k);
      }
      for (const i of CUBE.i) I.push(o + i);
    };
  bloc(0, 0, 0, 1, 1, 0.6, [1, 1, 1]);
  bloc(0, 0.24, 0, 0.7, 0.36, 0.86, [0.72, 0.72, 0.72]);
  bloc(0, -0.27, 0, 0.7, 0.3, 0.86, [0.72, 0.72, 0.72]);
  bloc(0, 0.24, 0, 0.58, 0.29, 1.02, [1.12, 1.12, 1.12]);
  bloc(0, -0.27, 0, 0.58, 0.23, 1.02, [1.12, 1.12, 1.12]);
  bloc(0.41, -0.03, 0, 0.05, 0.05, 2.3, [1.5, 1.05, 0.4]);
  bloc(0.36, -0.03, 0, 0.13, 0.014, 2.9, [1.5, 1.05, 0.4]);
  const g = geom(P, N, K);
  g.setIndex(I);
  const im = new T.InstancedMesh(g, meubleM, l.length);
  im.castShadow = im.receiveShadow = true;
  im.frustumCulled = false;
  l.forEach((e, i) => {
    e.im = im;
    e.i = i;
    place(e);
    im.setColorAt(i, e.col);
  });
  groupe.add(im);
}
const entiere = p => p.v.some(e => e.on),
  // quelqu'un dans l'embrasure : on ne ferme pas sur lui
  occupee = p =>
    [me, ...bots].some(e => {
      if (e.dead || e.off || abs(e.p.y - p.y) > 1.6) return false;
      const x = e.p.x - p.x,
        z = e.p.z - p.z;
      return abs(x * p.tx + z * p.tz) < p.l / 2 + 0.3 && abs(x * p.nx + z * p.nz) < 0.5;
    });
function actionner(p, ouvrir = !p.but) {
  if (!entiere(p) || !!p.but === ouvrir) return false;
  if (!ouvrir && occupee(p)) {
    A.click(500, 0.3, 0.05);
    return false;
  }
  p.but = ouvrir ? 1 : 0;
  if (jeu && jeu.multi) envoyer(['p', portes.indexOf(p), p.but]);
  A.porte(V(p.x, p.y + 1, p.z), ouvrir);
  return true;
}
// porte que l'on regarde, à portée de main
let porte_ = null;
function viserPorte() {
  porte_ = null;
  if (me.dead) return;
  let m = 2.6;
  const fx = -sin(me.yaw),
    fz = -cos(me.yaw);
  for (const p of portes) {
    if (abs(p.x - me.p.x) > 5 || abs(p.z - me.p.z) > 5 || abs(p.y - me.p.y) > 1) continue;
    // ouverte, on vise aussi bien l'embrasure que le battant
    for (const [x, z] of p.o > 0.5 ? [[p.x, p.z], ...p.v.map(e => [e.x, e.z])] : [[p.x, p.z]]) {
      const dx = x - me.p.x,
        dz = z - me.p.z,
        d = hypot(dx, dz);
      if (d > m || (d > 0.5 && (dx * fx + dz * fz) / d < 0.72) || !entiere(p)) continue;
      // pas à travers une cloison
      const o = V(me.p.x, me.p.y + 1.2, me.p.z);
      if (d > 0.6 && castWorld(o, V(dx / d, 0, dz / d), d - 0.25) && !(hitR.b && hitR.b.porte === p)) continue;
      m = d;
      porte_ = p;
    }
  }
}
function majPortes(dt) {
  for (const p of portes) {
    if (p.o !== p.but) {
      p.v.forEach(essuyer);
      p.o = p.but ? min(1, p.o + dt / 0.42) : max(0, p.o - dt / 0.36);
      tourner(p);
      if (!p.o) A.porte(V(p.x, p.y + 1, p.z), false, 1);
    }
    if (p.but) continue;
    // un bot qui marche vers une porte fermée l'ouvre
    for (const b of bots) {
      if (b.off || b.dead) continue;
      const x = p.x - b.p.x,
        z = p.z - b.p.z;
      if (x * x + z * z < 2.6 && abs(b.p.y - p.y) < 1.2 && x * b.dir.x + z * b.dir.z > 0 && b.dir.lengthSq() > 0.01) {
        actionner(p, true);
        break;
      }
    }
  }
}
function rangerPortes() {
  porte_ = null;
  for (const p of portes) {
    p.o = p.but = p.o0;
    tourner(p);
  }
}
