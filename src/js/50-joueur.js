/* ---------- joueur ---------- */
const me = {
  p: V(),
  vel: V(),
  vy: 0,
  yaw: 0,
  pitch: 0,
  hp: 100,
  dead: false,
  name: 'Vous',
  wi: 0,
  am: W.map(w => ({m: w.mag, r: w.res})),
  ads: 0,
  cd: 0,
  n: 0,
  bloom: 0,
  gr: 3,
  h: 1.68,
  k: 0,
  d: 0,
  score: 0,
  shots: 0,
  hits: 0,
  rp: 0,
  ry: 0,
  tp: 0,
  ty: 0,
  since: 9,
  bob: 0,
  rel: 0,
  sw: 0,
  bt: 0,
  lastHit: 9,
  trauma: 0,
  semi: false,
  inv: [-1, -1],
  rar: W.map(() => 0),
  ar: 0,
  med: 0,
  heal: 0,
  hv: 0,
  breath: 1,
  air: 0,
  ground: true,
  sup: 0
};
const key = {},
  inp = {fire: false, ads: false, q: 0, mx: 0, my: 0};
let state = 'menu',
  jeu = null,
  tm = 0;
// « dans t secondes, fais ceci », en temps de jeu : s'arrête en pause, ralentit avec le ralenti, s'annule si l'on relance une partie
const plusTard = [];
const apres = (t, f) => plusTard.push([tm + t, f]);
function rappels() {
  for (let i = plusTard.length; i--;) if (plusTard[i][0] <= tm) plusTard.splice(i, 1)[0][1]();
}
const shake = a => {
  me.trauma = min(1, me.trauma + a);
};
const w_ = () => W[me.wi];
function vm2w(v) {
  const k = tan((cam.fov * deg) / 2) / tan((vc.fov * deg) / 2);
  v.x *= k;
  v.y *= k;
  return v.applyMatrix4(cam.matrixWorld);
}
// deux joueurs sont-ils ennemis ? pour l'instant, c'est chacun pour soi ; les équipes d'amis se régleront ici
const foe = (a, b) => a !== b;
function punch(w) {
  me.cd += 60 / w.rpm;
  me.since = 0;
  me.pn = -(me.pn || 1);
  sp.z.v -= 5.2;
  sp.rz.v += me.pn * 3;
  sp.ry.v += me.pn * 3.4;
  A.foot(0.22);
  const d = V(0, 0, -1).transformDirection(cam.matrixWorld);
  let b = null;
  const wh = castWorld(cam.position, d, 2.1),
    end = wh ? hitR.t : 2.1,
    m = hitR.m;
  for (const e of bots) {
    if (e.dead || !foe(e, me)) continue;
    const h = hitBot(e, cam.position, d, b ? b.t : end);
    if (h) b = {...h, e};
  }
  if (b) {
    A.blow(1, b.e.p);
    rumble(0.5, 0.4, 90);
    sp.cz.v += me.pn * 0.5;
    hurt(b.e, w.dmg * (b.z === 'head' ? w.hs : 1), me, me.p, b.z === 'head', w.name, d.multiplyScalar(4), b.t);
  } else if (wh) {
    A.mat(_p.copy(cam.position).addScaledVector(d, end), m);
    sp.cz.v += 0.3;
  }
}
function shoot() {
  const w = w_(),
    a = me.am[me.wi];
  if (w.melee) {
    punch(w);
    return;
  }
  if (a.m <= 0) {
    A.click(1500, 0.35);
    me.cd = 0.22;
    inp.q = 0;
    if (cfg.real) {
      inp.fire = false;
      return;
    }
    if (a.r > 0) reload();
    else inp.fire = false;
    return;
  }
  a.m--;
  me.shots++;
  me.since = 0;
  const mv = hypot(me.vel.x, me.vel.z),
    ad = ss(me.ads);
  w.g.updateMatrixWorld(true);
  // la balle part là où pointe réellement l'arme en visée
  _q.set(0, 0, -1).transformDirection(w.g.matrixWorld);
  const kk = tan((cam.fov * deg) / 2) / tan((vc.fov * deg) / 2);
  const rl = cfg.real,
    sc = w.scope && ad > 0.86,
    ga = rl ? 1 : ad,
    gx = (rl ? sc : w.scope) ? 0 : (-_q.x / _q.z) * kk * ga,
    gy = (rl ? sc : w.scope) ? 0 : (-_q.y / _q.z) * kk * ga;
  const sd = rl
      ? RL[me.wi].mo * deg
      : (lerp(
          w.spr[0] * w.mo.j * (1 + mv * 0.16 + (me.ground ? 0 : 1.2)) * (me.co ? 0.55 : me.cr ? 0.75 : 1),
          w.spr[1] * (1 + mv * 0.35 + (me.ground ? 0 : 8)),
          ad
        ) +
          me.bloom * lerp(1, 0.22, ad)) *
        deg,
    rar = me.rar[me.wi];
  const mz = vm2w(w.g.mz.clone().applyMatrix4(w.g.matrixWorld));
  let dir;
  for (let i = 0; i < (w.pel || 1); i++) {
    const an = rnd(6.283),
      r = sqrt(random()) * sd;
    dir = V(gx + cos(an) * r, gy + sin(an) * r, -1)
      .normalize()
      .transformDirection(cam.matrixWorld);
    let from = cam.position.clone();
    if (rl) {
      // la balle sort du canon ; la visée est réglée à la distance z, chute comprise
      const Z = RL[me.wi].z,
        aim = (sc ? cam.position : cam.position.clone().lerp(mz, 1 - ad)).clone().addScaledVector(dir, Z);
      aim.y += 4.9 * (Z / w.vel) ** 2;
      _p.subVectors(mz, cam.position);
      const l = _p.length();
      _p.normalize();
      if (!castWorld(cam.position, _p, l)) {
        from = mz.clone();
        dir = aim.sub(mz).normalize();
      }
    }
    bullet(me, from, dir.clone(), w.vel, w.dmg * (1 + 0.09 * rar) * (rl ? 1.55 : 1), mz, w);
  }
  parKick();
  if (rl) {
    kick(w);
    me.n++;
  } else {
    const [rp, ry] = w.rec(me.n),
      st = lerp(1.15, 1, ad) * (me.co ? 0.62 : me.cr ? 0.82 : 1) * (1 - 0.12 * rar);
    me.tp += rp * st * deg * loupe(w) * w.mo.v * appui(w, 0.45, 0.7);
    me.ty += ry * st * deg * loupe(w) * w.mo.l;
    me.n++;
    me.bloom = min(3, me.bloom + lerp(w.bloom[0], w.bloom[1], ad));
    const vk = lerp(1, 0.5, ad);
    sp.z.v += w.kz * 36 * vk;
    sp.rx.v += w.kr * 30 * vk * (ad > 0.5 ? 0.34 : 1);
    sp.ry.v += sr() * w.ky * 34 * vk * (ad > 0.5 ? 0.4 : 1);
    sp.rz.v += (sr() * 0.6 + 0.35 * (me.n % 2 ? 1 : -1)) * w.kr * 26 * vk;
    sp.cz.v += (me.n % 2 ? 1 : -1) * w.shk * 1.5 + sr() * 0.1;
    me.trauma = min(1, max(me.trauma, w.shk * lerp(1, 0.75, ad) + 0.06));
  }
  me.punch = (rl ? 0.5 : 1) * (1 + (loupe(w) - 1) * 2.4);
  me.bt = w.bolt ? 0 : 1;
  me.cd += 60 / w.rpm;
  rumble(w.shk * 2.1, 0.25 + w.shk * 1.4, w.auto ? 55 : w.bolt ? 170 : 90);
  me.fT = rl ? 0.024 : 0.045;
  w.fl.visible = w.sil ? random() < 0.15 : !rl || random() < 0.8;
  w.fl.rotation.z = rnd(6);
  w.fl.scale.setScalar(w.fs * (rl ? 0.62 : 1) * rnd(rl ? 0.5 : 0.75, 1.25) * lerp(1, 0.62, ad));
  w.fl.children.forEach((c, i) => (c.visible = i === 0 || random() < 0.7));
  flashL.position.copy(mz);
  flashL.intensity = w.sil ? 0.6 : rl ? (me.indoor > 0.5 ? 9 : 4) : 9;
  vflash.position.copy(w.g.mz).applyMatrix4(w.g.matrixWorld);
  vflash.intensity = 2.2;
  _v.copy(dir);
  for (let i = 0; i < (w.sil ? 1 : w.cal ? 7 : 2); i++)
    smoke.add(
      _p.copy(mz).addScaledVector(dir, 0.15 * i),
      dir.x * rnd(1, 4) + sr() * 0.4,
      dir.y * 2 + rnd(0.5),
      dir.z * rnd(1, 4) + sr() * 0.4,
      rnd(0.25, 0.6),
      0.06,
      rnd(0.3, 0.65),
      [0.82, 0.8, 0.76],
      0.2,
      -0.4,
      4
    );
  if (!w.bolt && !w.rev && !w.brk) eject(w);
  if (!w.sil) heard();
  A.shot(w);
  if (!rl && a.m <= 4 && a.m > 0) A.click(3400, 0.12 + 0.05 * (5 - a.m), 0.02);
  hud();
}
function eject(w) {
  const p = vm2w(w.g.ej.clone().applyMatrix4(w.g.matrixWorld)),
    r = _n.set(1, 0, 0).transformDirection(cam.matrixWorld);
  const c = casings.add(
    p,
    V(r.x * rnd(1.8, 3) + me.vel.x, rnd(1.6, 2.8), r.z * rnd(1.8, 3) + me.vel.z),
    5,
    w.cal ? 1.2 : w.pis ? 0.55 : 0.75
  );
  c.fl = me.p.y;
  A.shell();
}
// un tir sans silencieux attire l'attention des ennemis proches
function heard() {
  for (const b of bots)
    if (!b.dead && !b.off && !b.dummy && !b.tg && foe(b, me) && b.p.distanceTo(me.p) < 65 && random() < 0.3)
      b.alert = max(b.alert || 0, 1.6);
}
function reload() {
  const w = w_(),
    a = me.am[me.wi];
  if (w.melee || me.heal > 0 || me.rel || me.sw || me.gt > 0 || a.m >= w.mag || a.r <= 0) return;
  me.rE = a.m === 0;
  me.rel = 0.0001;
  me.rD = w.rt[me.rE ? 1 : 0];
  me.ev = 0;
  if (cfg.real) {
    me.rD *= 1.22;
    gun.mc = 0;
  }
}
// touche 1 à 5 : une arme, ou un emplacement d'inventaire au loot
function sel(n) {
  if (!jeu.butin) swap(n);
  else {
    const i = n < 2 ? me.inv[n] : FIST;
    if (i >= 0) swap(i);
  }
}
function cycle(d) {
  if (!jeu.butin) {
    swap((me.wi + d + FIST) % FIST);
    return;
  }
  const l = [...me.inv.filter(i => i >= 0), FIST];
  swap(l[(l.indexOf(me.wi) + d + l.length) % l.length]);
}
function swap(i) {
  me.heal = 0;
  if (i === me.wi || me.sw > 0 || me.dead) return;
  me.sw = 0.42;
  me.swT = 0.42 / (0.24 + 0.2 * max(heft(), (RL[i] || {w: 0.4}).w));
  me.sn = i;
  me.rel = 0;
  me.bt = 0;
  A.click(900, 0.2, 0.05);
}
function nade() {
  if (me.gr <= 0 || me.gt > 0 || me.dead) return;
  me.gr--;
  me.gt = 0.55;
  me.rel = 0;
  apres(0.2, () => {
    if (me.dead) return;
    const d = _v.set(0, 0.17, -1).normalize().transformDirection(cam.matrixWorld);
    throwN(
      me,
      cam.position.clone().addScaledVector(d, 0.4),
      d
        .clone()
        .multiplyScalar(17)
        .add(_p.set(me.vel.x * 0.5, 1.5, me.vel.z * 0.5))
    );
    A.foot(0.25);
  });
  A.click(3800, 0.25, 0.03);
  hud();
}
const nades = [],
  nG = new T.IcosahedronGeometry(0.055, 1),
  nM = S('#4a5236', 0.6, 0.3);
function throwN(o, p, v) {
  const m = new T.Mesh(nG, nM);
  m.position.copy(p);
  m.castShadow = true;
  scene.add(m);
  nades.push({m, v, o, t: 2.6});
}
function upNades(dt) {
  for (let i = nades.length; i--;) {
    const n = nades[i];
    n.t -= dt;
    n.v.y -= 12 * dt;
    const l = n.v.length() * dt;
    if (l > 1e-4) {
      _v.copy(n.v).normalize();
      if (castWorld(n.m.position, _v, l + 0.06)) {
        n.m.position.addScaledVector(_v, max(0, hitR.t - 0.07));
        const d = n.v.dot(hitR.n);
        n.v.addScaledVector(hitR.n, -1.42 * d).multiplyScalar(0.62);
        if (abs(d) > 1.5) A.mat(n.m.position, 'dirt');
      } else n.m.position.addScaledVector(n.v, dt);
    }
    n.m.rotation.x += dt * 9;
    if (n.t <= 0) {
      scene.remove(n.m);
      nades.splice(i, 1);
      explode(n.m.position.clone(), n.o);
    }
  }
}
