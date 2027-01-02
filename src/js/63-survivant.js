/* ---------- personnage animé (modèle CC0 de Quaternius) ---------- */
let SV = null;
const _qa = new T.Quaternion(),
  _qb = new T.Quaternion(),
  _va = V(),
  _vb = V(),
  _vc = V(),
  _vd = V(),
  _ve = V();
// chemise et pantalon de chaque soldat, puis couleur de peau
const VTC = [
    ['#8d7a4e', '#4c5868'],
    ['#566b7e', '#3f4754'],
    ['#8f5f41', '#5a4c3e'],
    ['#5d7050', '#5e5343'],
    ['#7f4a3f', '#434c5c'],
    ['#625a70', '#494650']
  ],
  PEAU = [
    [0.66, 0.4, 0.27],
    [0.6, 0.34, 0.215],
    [0.7, 0.47, 0.35],
    [0.33, 0.175, 0.1],
    [0.66, 0.41, 0.28],
    [0.235, 0.125, 0.075]
  ];
// en équipe, tout le monde porte les couleurs de son camp : chemise et pantalon, gilet, coiffe
const LIVREE = [
  ['#3f6f9e', '#3a4459', '#2c4a69', '#35608c'],
  ['#a8432f', '#4b3b38', '#6b2c22', '#8f3a2a']
];
// peau et cheveux gardent leur teinte ; chemise et pantalon prennent celles de la variante. eq : 0 ou 1, en équipe seulement
const GV = [];
function habit(g, i, eq) {
  i %= VTC.length;
  const n = eq === undefined ? i : VTC.length * (eq + 1) + i;
  if (GV[n]) return GV[n];
  const q = g.clone(),
    c = g.attributes.color,
    o = new Float32Array(c.count * 3),
    A_ = C(eq === undefined ? VTC[i][0] : LIVREE[eq][0]).multiplyScalar(eq === undefined ? 1 : 0.88 + (i % 3) * 0.12),
    B_ = C(eq === undefined ? VTC[i][1] : LIVREE[eq][1]),
    k = new T.Color();
  for (let j = 0; j < c.count; j++) {
    let r_ = c.array[j * c.itemSize],
      g_ = c.array[j * c.itemSize + 1],
      b_ = c.array[j * c.itemSize + 2];
    if (c.data) {
      r_ = c.getX(j);
      g_ = c.getY(j);
      b_ = c.getZ(j);
    }
    if ((c.normalized && r_ > 1.01) || g_ > 1.01) {
      r_ /= 255;
      g_ /= 255;
      b_ /= 255;
    } else if (c.array instanceof Uint8Array && !c.data) {
      r_ /= 255;
      g_ /= 255;
      b_ /= 255;
    }
    const py_ = g.attributes.position.getY(j),
      pz_ = g.attributes.position.getZ(j),
      PE_ = PEAU[i],
      POIL = [
        [0.15, 0.065, 0.032],
        [0.045, 0.034, 0.034],
        [0.5, 0.29, 0.1],
        [0.045, 0.03, 0.026],
        [0.34, 0.13, 0.05],
        [0.03, 0.023, 0.021]
      ][i];
    if (r_ > 0.4) k.setRGB(...PE_);
    else if (r_ > 0.2) k.setRGB(0.75, 0.42, 0.1);
    else if (r_ > 0.12 && g_ > 0.08) k.copy(B_);
    else if (r_ > 0.07 && g_ > 0.055 && g_ < 0.0645) k.copy(B_).multiplyScalar(0.7);
    else if (g_ > 0.06) k.copy(A_);
    else if (r_ > 0.04 && g_ > 0.033 && g_ - b_ > 0.01) k.copy(A_).multiplyScalar(0.72);
    else if (r_ > 0.045) k.setRGB(...(i % 2 && py_ < -0.05 && pz_ < 0.872 && pz_ > 0.74 ? PE_ : POIL));
    else k.setRGB(max(r_, 0.03), max(g_, 0.028), max(b_, 0.03));
    o[j * 3] = k.r;
    o[j * 3 + 1] = k.g;
    o[j * 3 + 2] = k.b;
  }
  q.setAttribute('color', new T.BufferAttribute(o, 3));
  return (GV[n] = plis(q, 44));
}
function rotW(b, ax, a) {
  _qa.setFromAxisAngle(ax, a);
  applyW(b, _qa);
}
function applyW(b, q) {
  b.parent.getWorldQuaternion(_qb);
  const p = _qb.clone().invert();
  b.quaternion.premultiply(_qb).premultiply(q).premultiply(p);
  b.updateMatrixWorld(true);
}
// bras à deux os : le coude se plie vers « pole »
function ik(u, l, w, t, pole) {
  const s = _va.setFromMatrixPosition(u.matrixWorld).clone(),
    e = _vb.setFromMatrixPosition(l.matrixWorld).clone(),
    h = _vc.setFromMatrixPosition(w.matrixWorld).clone(),
    a = e.distanceTo(s),
    b = h.distanceTo(e),
    d = t.clone().sub(s),
    D = clamp(d.length(), abs(a - b) + 0.01, a + b - 0.004);
  d.normalize();
  const c = clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1),
    p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(),
    n = d
      .clone()
      .multiplyScalar(c * a)
      .addScaledVector(p, sqrt(1 - c * c) * a);
  applyW(u, new T.Quaternion().setFromUnitVectors(e.sub(s).normalize(), n.normalize()));
  const e2 = _vb.setFromMatrixPosition(l.matrixWorld).clone(),
    h2 = _vc.setFromMatrixPosition(w.matrixWorld).clone();
  applyW(l, new T.Quaternion().setFromUnitVectors(h2.sub(e2).normalize(), s.clone().addScaledVector(d, D).sub(e2).normalize()));
}
Bot.prototype.dress = function (i) {
  const m = T.SkeletonUtils.clone(SV.scene),
    B = (this.bn = {});
  m.traverse(o => {
    if (o.isBone) B[o.name] = o;
    if (o.isSkinnedMesh) {
      o.geometry = habit(o.geometry, i);
      o.castShadow = o.receiveShadow = true;
      o.frustumCulled = false;
    }
  });
  m.rotation.y = PI;
  this.mdl = m;
  B.Head.scale.multiplyScalar(1.38);
  for (const f of ['Index1', 'Middle1', 'Ring1', 'Pinky1', 'Thumb1'])
    for (const c of ['L', 'R']) if (B[f + c]) B[f + c].scale.setScalar(0.01);
  B.WristL.scale.multiplyScalar(1.4);
  B.WristR.scale.multiplyScalar(1.4);
  B.FootL.scale.multiplyScalar(1.22);
  B.FootR.scale.multiplyScalar(1.22);
  this.b.add(m);
  this.mx = new T.AnimationMixer(m);
  this.ac = {};
  for (const a of SV.animations) {
    const k = (this.ac[a.name] = this.mx.clipAction(a));
    if (a.name === 'Death') {
      k.setLoop(T.LoopOnce);
      k.clampWhenFinished = true;
    } else {
      k.play();
      k.setEffectiveWeight(a.name === 'Idle_Gun' ? 1 : 0);
    }
  }
  this.mx.update(0);
  this.up.visible = false;
  this.porteurs = null;
  for (const l of this.l) l.visible = false;
  // casque et gilet fixés aux os, arme tenue par les deux mains
  this.up.remove(this.gun, this.hel);
  this.hold = new T.Group();
  this.b.add(this.hold);
  this.hold.add(this.gun);
  this.gun.position.set(-0.09, -0.36, 0.1);
  const sv = [this.g.position.clone(), this.g.rotation.y];
  this.g.position.set(0, 0, 0);
  this.g.rotation.y = 0;
  this.g.updateMatrixWorld(true);
  const pin = (bone, o, y, z, s = 1) => {
    const w = new T.Matrix4().compose(V(_va.setFromMatrixPosition(bone.matrixWorld).x, y, z), new T.Quaternion(), V(s, s, s));
    o.matrixAutoUpdate = true;
    bone.add(o);
    w.premultiply(bone.matrixWorld.clone().invert());
    w.decompose(o.position, o.quaternion, o.scale);
  };
  const hp = V().setFromMatrixPosition(B.Head.matrixWorld);
  pin(B.Head, this.hel, hp.y - 0.79, hp.z - 0.035, 1.4);
  {
    const e = new Mk();
    for (const q of [-1, 1]) {
      const el = (r, sx, sy, sz) => {
          const g = new T.SphereGeometry(r, 14, 10);
          g.scale(sx, sy, sz);
          return g;
        },
        pe = new T.Color(...PEAU[i % 6]);
      // globe discret, iris sombre, paupières épaisses et sourcil bas
      e.add(
        rb(0.066, 0.017, 0.024, 0.004),
        'x',
        q * 0.05,
        0.03,
        -0.03,
        0,
        0,
        q * [0.2, 0.02, 0.1, 0.26, 0.06, 0.14][i % 6],
        C(['#33211a', '#221a17', '#6f5230', '#261b16', '#4d2c1e', '#181210'][i % 6])
      )
        .add(el(0.027, 1.12, 0.8, 0.8), 'x', q * 0.05, 0, -0.012, 0, 0, 0, C('#d9d2c6'))
        .add(el(0.0125, 1, 1.05, 0.6), 'x', q * 0.0485, -0.001, -0.0315, 0, 0, 0, C('#241a14'))
        .add(el(0.0315, 1.15, 0.62, 0.82), 'x', q * 0.05, 0.0125, -0.013, -0.12, 0, 0, pe.clone().multiplyScalar(0.9))
        .add(el(0.0305, 1.12, 0.42, 0.8), 'x', q * 0.05, -0.0165, -0.011, 0, 0, 0, pe.clone().multiplyScalar(0.94));
    }
    const m = (this.yeux = new T.Mesh(e.geo(e.m.get('x')), bm));
    pin(B.Head, m, hp.y + 0.13, hp.z - 0.155, 1);
  }
  const vc = C(['#6b6346', '#7d6c4b', '#566049', '#5f5040', '#6f6750', '#4b5763'][i % 6]),
    K = C(['#453f2e', '#54452f', '#394132', '#403529', '#4c4636', '#333d47'][i % 6]),
    k = new Mk()
      .add(rb(0.33, 0.36, 0.06, 0.025), 'x', 0, 0, -0.135, 0, 0, 0, vc)
      .add(rb(0.32, 0.36, 0.05, 0.02), 'x', 0, 0.02, 0.1, 0, 0, 0, vc);
  for (let q = -1; q <= 1; q++) k.add(rb(0.1, 0.15, 0.07, 0.015), 'x', q * 0.105, -0.1, -0.18, 0, 0, 0, K);
  for (const q of [-1, 1]) k.add(rb(0.06, 0.04, 0.25, 0.015), 'x', q * 0.12, 0.185, -0.015, 0, 0, 0, vc);
  const v = (this.vest = new T.Mesh(k.geo(k.m.get('x')), bm));
  v.castShadow = true;
  const tp = V().setFromMatrixPosition(B.Torso.matrixWorld);
  pin(B.Chest || B.Torso, v, 1.27, tp.z + 0.02, 1);
  this.g.position.copy(sv[0]);
  this.g.rotation.y = sv[1];
  this.mx.update(rnd(2)); // chacun à son rythme
  this.hz0 = rnd(6);
  this.ah = 0;
  this.arm(this.w ?? 0);
};
const anim0 = Bot.prototype.anim;
Bot.prototype.anim = function (dt, s, pt) {
  anim0.call(this, dt, s, pt);
  if (!this.mdl) return;
  const d = hypot(this.p.x - cam.position.x, this.p.z - cam.position.z),
    A_ = this.ac;
  // hors champ ou très loin : on économise l'animation
  const f = (this.p.x - cam.position.x) * -sin(me.yaw) + (this.p.z - cam.position.z) * -cos(me.yaw);
  if ((d > 9 && f < -4) || (d > 95 && (this.lod = (this.lod || 0) + 1) % 3)) return;
  const fw = -(this.v.x * sin(this.yaw) + this.v.z * cos(this.yaw)),
    bk = !this.dummy && fw < -0.6 ? 1 : 0,
    ca = this.ca || 0,
    run = smooth(2.2, 3.6, s),
    // allongé, les jambes rampent : elles ne marchent plus
    mv = smooth(0.15, 1, s) * (1 - ca),
    w = this.wt_ || (this.wt_ = {i: 1, w: 0, r: 0, b: 0});
  w.i = damp(w.i, 1 - mv, 10, dt);
  w.w = damp(w.w, mv * (1 - run) * (1 - bk), 10, dt);
  w.r = damp(w.r, mv * run * (1 - bk), 10, dt);
  w.b = damp(w.b, mv * bk, 10, dt);
  const cl =
    this.cl ||
    (this.cl = [
      'Abdomen',
      'Torso',
      'UpperLegL',
      'UpperLegR',
      'LowerLegL',
      'LowerLegR',
      'FootL',
      'FootR',
      'UpperArmL',
      'UpperArmR',
      'LowerArmL',
      'LowerArmR',
      'Head'
    ].map(n => [this.bn[n], this.bn[n].quaternion.clone()]));
  for (const [b, q] of cl) b.quaternion.copy(q);
  A_.Idle_Gun.setEffectiveWeight(w.i);
  A_.Walk.setEffectiveWeight(w.w).setEffectiveTimeScale(max(0.5, s / 1.6));
  A_.Run.setEffectiveWeight(w.r).setEffectiveTimeScale(max(0.6, s / 4.6));
  A_.Run_Back.setEffectiveWeight(w.b).setEffectiveTimeScale(max(0.5, s / 3.2));
  this.mx.update(dt);
  for (const [b, q] of cl) q.copy(b.quaternion);
  const k = this.kc || 0,
    B = this.bn,
    R_ = _vd.set(cos(this.yaw), 0, -sin(this.yaw)).clone();
  this.mdl.position.y = -k * 0.4 + this.dip;
  this.g.updateMatrixWorld(true);
  if (k > 0.03)
    for (const q of ['L', 'R']) {
      const a = k * (q === 'L' ? 1.15 : 0.75);
      rotW(B['UpperLeg' + q], R_, a);
      rotW(B['LowerLeg' + q], R_, -a * 1.75 - (q === 'R' ? 0.3 * k : 0));
      rotW(B['Foot' + q], R_, a * 0.7);
    }
  if (ca > 0.03)
    for (const [q, c] of [
      ['L', -1],
      ['R', 1]
    ]) {
      const a = ca * (0.1 + max(0, sin(this.ph * 1.6 + (c > 0 ? PI : 0))) * 0.55 * min(1, s));
      rotW(B['UpperLeg' + q], R_, ca * 0.3);
      rotW(B['UpperLeg' + q], _ve.set(0, 1, 0).clone(), -c * a);
      rotW(B['LowerLeg' + q], _ve.set(0, 1, 0).clone(), c * a * 1.3);
      rotW(B['Foot' + q], R_, -ca * 0.9);
    }
  const wb = sin(this.ph * 1) * min(1, s / 4);
  rotW(B.Abdomen, R_, (pt || 0) * 0.5 + this.fx.x * 0.8 - (s > 3.5 ? 0.12 : 0));
  rotW(B.Torso, _ve.set(-sin(this.yaw), 0, -cos(this.yaw)).clone(), wb * 0.17 + sin(tm * 2.1 + this.hz0) * 0.025);
  if (ca > 0.03) {
    rotW(B.Torso, R_, ca * 0.32);
    rotW(B.Head, R_, ca * 0.95);
  }
  rotW(B.Head, _ve.set(-sin(this.yaw), 0, -cos(this.yaw)).clone(), -wb * 0.26 + sin(tm * 1.7 + this.hz0) * 0.05);
  if (abs(this.fz.x) > 0.01) rotW(B.Torso, _ve.set(-sin(this.yaw), 0, -cos(this.yaw)).clone(), -this.fz.x * 0.5);
  if (abs(this.tw.x) > 0.01) rotW(B.Torso, _ve.set(0, 1, 0).clone(), this.tw.x * 0.7);
  const ar = this.gun.visible;
  if (!ar) return;
  const aim = this.tg || this.dummy || this.vise || ca > 0.4 ? 1 : 0,
    h = (this.ah = damp(this.ah, aim, 8, dt)),
    c = _va.setFromMatrixPosition(B.Torso.matrixWorld).clone();
  this.b.worldToLocal(c);
  // allongé, le corps est couché mais l'arme reste droite, devant la tête
  this.hold.position.set(c.x + lerp(0.05, 0.09, h), c.y + lerp(lerp(0.04, 0.2, h), 0.5, ca), c.z + lerp(lerp(-0.16, -0.13, h), 0.1, ca));
  this.hold.rotation.set(
    lerp(-0.42, 0, h) + ca * (PI / 2) + (pt || 0) + this.fx.x * 0.5,
    lerp(0.72, 0, h) + this.tw.x * 0.6,
    lerp(-0.2, 0, h)
  );
  if (this.cp > 0) {
    // un coup de couteau : le bras part en travers
    const a = sin(PI * min(1, this.cp / 0.36)) * 0.9;
    this.cp -= dt;
    this.hold.rotation.x -= a * 0.5;
    this.hold.rotation.y += a;
    this.hold.position.z -= a * 0.16;
  }
  const sc = this.w === 2 || this.w === 9 || this.w === 10 ? 0.62 : 1;
  this.hold.updateMatrixWorld(true);
  const P = (x, y, z) => this.hold.localToWorld(V(x, y, z)),
    dn = sx => V(cos(this.yaw) * sx, -1, -sin(this.yaw) * sx).normalize();
  const mR = this.mR || [0.03, -0.07, -0.08],
    mL = this.mL || [-0.04, -0.04, sc < 1 ? -0.13 : -0.36];
  ik(B.UpperArmR, B.LowerArmR, B.WristR, P(...mR), dn(0.55));
  ik(B.UpperArmL, B.LowerArmL, B.WristL, P(...mL), dn(-0.5));
};
const fall0 = Bot.prototype.fallStep;
Bot.prototype.fallStep = function (dt) {
  fall0.call(this, dt);
  if (!this.mdl) return;
  const D = this.ac.Death;
  if (!this.dth) {
    this.dth = 1;
    for (const k in this.ac) if (k !== 'Death') this.ac[k].setEffectiveWeight(0);
    D.reset()
      .setEffectiveWeight(1)
      .setEffectiveTimeScale(this.crum > 0.6 ? 1.5 : 1.25)
      .play();
    this.b.rotation.set(0, 0, 0);
    if (this.cl) for (const [b, q] of this.cl) b.quaternion.copy(q);
  }
  // l'animation donne la chute, la physique donne la direction et l'élan
  const y = clamp(-this.fd[1] * 0.9 * (this.fd[0] < 0 ? -1 : 1), -1.2, 1.2) + (this.fd[0] < 0 ? PI : 0);
  this.b.rotation.set(0, damp(this.b.rotation.y, y * smooth(0, 0.5, this.th_), 9, dt), 0);
  this.b.position.y = this.py;
  this.mdl.position.y = 0;
  this.mx.update(dt);
};
const spawn0 = Bot.prototype.spawn;
Bot.prototype.spawn = function (x, z) {
  spawn0.call(this, x, z);
  if (this.mdl) {
    this.dth = 0;
    this.mx.stopAllAction();
    for (const k in this.ac)
      if (k !== 'Death')
        this.ac[k]
          .reset()
          .play()
          .setEffectiveWeight(k === 'Idle_Gun' ? 1 : 0);
    this.wt_ = null;
  }
};
function loadSurv() {
  if (!T.GLTFLoader || !T.SkeletonUtils) return;
  try {
    const s = atob(GLB_SURV),
      a = new Uint8Array(s.length);
    for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i);
    new T.GLTFLoader().parse(
      a.buffer,
      '',
      g => {
        SV = g;
        bots.forEach((b, i) => b.dress(i));
        if (jeu && jeu.equipe) habillerEquipes();
        for (const {M} of CARTES) if (M.etals.length) installerVendeurs(M);
      },
      e => console.warn('modèle', e)
    );
  } catch (e) {
    console.warn('modèle', e);
  }
}
