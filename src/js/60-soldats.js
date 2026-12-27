/* ---------- soldats ---------- */
const bm = brut(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.88, envMapIntensity: 0.6}), 26),
  SK = C('#c49a78');
const TG = [
  ['#5f7385', '#38485a', '#4c5c6b', '#4fb4ff'],
  ['#8b7a56', '#4d3f30', '#6a5a40', '#ff4d38']
].map(([u, v, h, a]) => {
  u = C(u);
  v = C(v);
  h = C(h);
  a = C(a);
  const K = C('#1c1e1f'),
    X = 'x';
  const up = new Mk();
  up.add(rb(0.4, 0.5, 0.23, 0.07), X, 0, 0.27, 0, 0, 0, 0, u)
    .add(rb(0.43, 0.38, 0.29, 0.05), X, 0, 0.29, 0, 0, 0, 0, v)
    .add(rb(0.3, 0.36, 0.15, 0.04), X, 0, 0.32, 0.2, 0, 0, 0, h);
  for (let i = -1; i <= 1; i++) up.add(rb(0.1, 0.13, 0.06, 0.015), X, i * 0.125, 0.17, -0.165, 0, 0, 0, h);
  up.add(rb(0.36, 0.1, 0.22, 0.03), X, 0, 0.01, 0, 0, 0, 0, K);
  up.add(cp(0.055, 0.06), X, 0, 0.57, 0, 0, 0, 0, SK)
    .add(new T.SphereGeometry(0.108, 14, 12), X, 0, 0.69, -0.01, 0, 0, 0, SK)
    .add(rb(0.2, 0.055, 0.05, 0.02), X, 0, 0.71, -0.1, 0, 0, 0, K)
    .add(rb(0.17, 0.09, 0.12, 0.03), X, 0, 0.62, -0.05, 0, 0, 0, v);
  for (const s of [-1, 1])
    up.add(new T.SphereGeometry(0.09, 10, 8), X, s * 0.235, 0.46, 0, 0, 0, 0, u).add(
      rb(0.045, 0.08, 0.13, 0.015),
      X,
      s * 0.31,
      0.38,
      0,
      0,
      0,
      0,
      a
    );
  up.add(cp(0.058, 0.2), X, 0.27, 0.33, -0.07, -0.6, 0, 0.15, u)
    .add(cp(0.05, 0.2), X, 0.2, 0.24, -0.25, -1.35, -0.5, 0, u)
    .add(cp(0.058, 0.2), X, -0.25, 0.36, -0.13, -1, 0, -0.1, u)
    .add(cp(0.05, 0.24), X, -0.12, 0.3, -0.38, -1.45, 0.75, 0, u);
  up.add(new T.SphereGeometry(0.05, 8, 6), X, 0.1, 0.27, -0.36, 0, 0, 0, K).add(
    new T.SphereGeometry(0.05, 8, 6),
    X,
    0.02,
    0.32,
    -0.55,
    0,
    0,
    0,
    K
  );
  const gn = new Mk();
  gn.add(rb(0.05, 0.085, 0.42, 0.01), X, 0.09, 0.36, -0.35, 0, 0, 0, K)
    .add(cy(0.014, 0.34), X, 0.09, 0.37, -0.7, 0, 0, 0, K)
    .add(rb(0.035, 0.16, 0.06, 0.01), X, 0.09, 0.25, -0.42, 0.2, 0, 0, K)
    .add(rb(0.04, 0.05, 0.09, 0.01), X, 0.09, 0.43, -0.32, 0, 0, 0, K);
  const he = new Mk()
    .add(new T.SphereGeometry(0.145, 16, 10, 0, PI * 2, 0, PI * 0.56), X, 0, 0.7, 0.005, 0, 0, 0, h)
    .add(rb(0.3, 0.035, 0.3, 0.015), X, 0, 0.675, 0.0, 0, 0, 0, h);
  const lg = new Mk()
    .add(cp(0.085, 0.28), X, 0, -0.2, 0, 0, 0, 0, u)
    .add(rb(0.13, 0.12, 0.09, 0.03), X, 0, -0.42, -0.035, 0, 0, 0, v)
    .add(cp(0.066, 0.27), X, 0, -0.62, 0.01, 0, 0, 0, u)
    .add(rb(0.115, 0.12, 0.27, 0.035), X, 0, -0.84, -0.045, 0, 0, 0, K);
  return [up.geo(up.m.get(X)), lg.geo(lg.m.get(X)), gn.geo(gn.m.get(X)), he.geo(he.m.get(X))];
});
const NM = [
  ['Morel', 'Fabre', 'Lenoir', 'Garnier', 'Roussel', 'Blanc'],
  ['Volk', 'Dragan', 'Kessler', 'Orlov', 'Varga', 'Steiner', 'Novak', 'Reiss']
];
const mk = c => {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      depthTest: false,
      sizeAttenuation: false,
      toneMapped: false,
      fog: false,
      map: tex(32, g => {
        g.clearRect(0, 0, 32, 32);
        g.fillStyle = c;
        g.strokeStyle = 'rgba(0,0,0,.6)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(5, 9);
        g.lineTo(27, 9);
        g.lineTo(16, 24);
        g.closePath();
        g.fill();
        g.stroke();
      })
    })
  );
  s.scale.setScalar(0.017);
  s.renderOrder = 20;
  return s;
};
// comportement des bots selon leur arme : rafale, cadence, pause, dégâts, erreur, portée, distance voulue
const BW = [
  {b: [3, 6], c: 0.095, p: [0.5, 1.15], d: 24, e: 1, r: 95, pr: 32, z: 1},
  {b: [1, 2], c: 0.1, p: [1.9, 2.9], d: 80, e: 0.5, r: 95, pr: 60, z: 1.3},
  {b: [1, 4], c: 0.2, p: [0.5, 1], d: 24, e: 1.2, r: 55, pr: 16, z: 0.42},
  {b: [1, 2], c: 0.1, p: [0.9, 1.35], d: 14, n: 7, e: 2.4, r: 32, pr: 7, z: 0.95},
  {b: [4, 9], c: 0.07, p: [0.45, 0.95], d: 18, e: 1.5, r: 55, pr: 14, z: 0.7},
  {b: [2, 5], c: 0.11, p: [0.6, 1.25], d: 31, e: 1.2, r: 90, pr: 30, z: 1},
  {b: [9, 22], c: 0.092, p: [1, 1.9], d: 26, e: 1.7, r: 90, pr: 38, z: 1.2},
  {b: [1, 4], c: 0.3, p: [0.7, 1.4], d: 46, e: 0.75, r: 95, pr: 48, z: 1.2},
  {b: [3, 6], c: 0.09, p: [0.5, 1], d: 25, e: 1, r: 60, pr: 18, z: 0.9},
  {b: [1, 3], c: 0.42, p: [0.8, 1.3], d: 50, e: 1.1, r: 50, pr: 15, z: 0.45},
  {b: [2, 3], c: 0.22, p: [1.5, 2.2], d: 14, n: 9, e: 3.6, r: 20, pr: 5, z: 0.55},
  {b: [1, 2], c: 0.1, p: [0.5, 0.8], d: 22, r: 8, pr: 0}
];
// au loot, les bots s'ignorent souvent entre eux au début : la partie dure et le joueur a le temps de s'équiper
class Bot {
  constructor(t, n) {
    this.team = t;
    this.name = n;
    this.p = V();
    this.v = V();
    this.vy = 0;
    this.yaw = 0;
    this.g = new T.Group();
    this.g.rotation.order = 'YXZ';
    this.b = new T.Group();
    this.g.add(this.b);
    const [u, l, gn, he] = TG[t];
    this.up = new T.Mesh(u, bm);
    this.gun = new T.Mesh(gn, bm);
    this.gun.castShadow = true;
    this.up.add(this.gun);
    this.hel = new T.Mesh(he, bm);
    this.hel.castShadow = true;
    this.up.add(this.hel);
    this.tw = new Sp(120, 11);
    this.dip = 0;
    this.dipv = 0;
    this.up.position.y = 0.92;
    this.l = [-1, 1].map(s => {
      const m = new T.Mesh(l, bm);
      m.position.set(s * 0.105, 0.93, 0);
      m.castShadow = true;
      this.b.add(m);
      return m;
    });
    this.up.castShadow = true;
    this.b.add(this.up);
    this.mk = mk(t ? '#ff5b46' : '#5cc0ff');
    this.mk.position.y = 2.15;
    this.g.add(this.mk);
    scene.add(this.g);
    this.fx = new Sp(160, 13);
    this.fz = new Sp(160, 13);
    this.ph = rnd(6);
    this.spot = 0;
    this.dead = true;
    this.rt = 0;
    this.dir = V();
  }
  spawn(x, z) {
    this.p.set(x, 0, z);
    this.p.y = H(x, z);
    this.hp = 100;
    this.dead = false;
    this.tg = null;
    this.goal = floor(rnd(3));
    this.th = rnd(0.4);
    this.st = 0;
    this.bu = 0;
    this.fc = 0;
    this.b.rotation.set(0, 0, 0);
    this.b.position.set(0, 0, 0);
    this.g.visible = true;
    this.vy = 0;
    this.cr = 0;
    this.ag = 0;
    this.wp = null;
    this.spot = 0;
    this.yaw = this.team ? PI : 0;
    this.ar = 0;
    this.rar = 0;
    this.hel.visible = true;
    this.limp = this.stg = this.ev = 0;
    this.up.rotation.set(0, 0, 0);
    this.fx.x = this.fx.v = this.fz.x = this.fz.v = 0;
    this.ff = null;
    this.gl = null;
    this.arm(mode === 'loot' ? FIST : mode === 'conquest' ? [0, 5, 4, 0, 6, 8, 7, 5, 0, 3][floor(rnd(10))] : 0);
  }
  arm(i) {
    this.w = i;
    this.gun.visible = i !== FIST;
    this.gun.scale.z = BW[i].z || 1;
  }
  think() {
    // cible la plus proche visible
    let bd = BW[this.w].r * (mode !== 'loot' || this.w === FIST ? 1 : tm - lootT < 30 ? 0.22 : 0.6),
      bt = null;
    const eye = V(this.p.x, this.p.y + 1.55, this.p.z);
    for (const e of [...bots, me]) {
      if (e.dead || e === this || !foe(e, this)) continue;
      const d = e.p.distanceTo(this.p);
      if ((d > 5 && cache(e)) || (e === me && d > discret(this))) continue;
      if (d > (e === me && !bt ? bd * lueur() : bd)) continue;
      if (
        mode === 'loot' &&
        e !== me &&
        e !== this.tg &&
        !(this.alert > 0 && e === this.by) &&
        random() > (tm - lootT < 60 ? 0.003 : tm - lootT < 150 ? 0.006 : tm - lootT < 220 ? 0.015 : 0.06)
      )
        continue;
      const fx = -sin(this.yaw),
        fz = -cos(this.yaw),
        dt = ((e.p.x - this.p.x) * fx + (e.p.z - this.p.z) * fz) / d;
      if (dt < 0.1 && d > 14 && e !== this.tg && this.alert <= 0) continue;
      if (
        los(eye, _q.set(e.p.x, e.p.y + (e === me && me.co ? 0.38 : 1.35 * (e.cr ? 0.75 : 1)), e.p.z).clone()) ||
        (e === me && leaning() && los(eye, cam.position.clone()))
      ) {
        bd = d;
        bt = e;
      }
    }
    if (bt !== this.tg) {
      this.tg = bt;
      this.ag = 0;
      this.fc = bt ? rnd(0.35, 0.85) : 0;
    }
    if (mode === 'loot') return;
    const g = flags
      .map((f, i) => ({i, s: hypot(this.p.x - f.x, this.p.z - f.z) * (f.own === (this.team ? -1 : 1) ? 2.4 : 1) + rnd(25)}))
      .sort((a, b) => a.s - b.s)[0].i;
    if (random() < 0.05 || (flags[this.goal].own === (this.team ? -1 : 1) && random() < 0.12)) this.goal = g;
  }
  up_(dt) {
    if (this.dead) {
      this.rt -= dt;
      this.fallStep(dt);
      this.g.position.copy(this.p);
      this.mk.visible = false;
      if (this.rt < 1) this.g.position.y -= (1 - this.rt) * 0.7;
      if (this.rt <= 0) respawnBot(this);
      return;
    }
    this.alert = max(0, (this.alert || 0) - dt);
    this.spot -= dt;
    this.stg = max(0, (this.stg || 0) - dt);
    this.limp = max(0, (this.limp || 0) - dt);
    if (this.dummy) {
      if (this.mv) {
        this.ph += dt * 8;
        const o = this.p.x;
        this.p.x = this.hx + sin(tm * 0.9 + this.hz) * 4.5;
        this.mvx = (this.p.x - o) / dt;
      }
      this.yaw = PI;
      if (this.mv) this.yaw = PI + (this.mvx > 0 ? -1 : 1) * 1.1;
      this.p.y = H(this.p.x, this.p.z);
      this.anim(dt, this.mv ? abs(this.mvx) : 0, 0);
      return;
    }
    if ((this.th -= dt) < 0) {
      this.th = rnd(0.22, 0.42);
      this.think();
    }
    const t = this.tg,
      B = BW[this.w];
    let sp_ = 0;
    this.blocked = 0;
    if (t && !t.dead) {
      const dx = t.p.x - this.p.x,
        dz = t.p.z - this.p.z,
        d = hypot(dx, dz),
        wy = atan2(-dx, -dz);
      let a = wy - this.yaw;
      a = atan2(sin(a), cos(a));
      this.yaw += a * (1 - exp(-9 * dt));
      this.pt = atan2(t.p.y + (t === me && me.co ? 0.3 : 1.2) - (this.p.y + 1.4), d);
      this.ag += dt;
      if ((this.st -= dt) < 0) {
        this.st = rnd(0.7, 1.8);
        const r = random();
        this.mo = r < 0.34 ? 0 : r < 0.67 ? 1 : -1;
        this.cr = this.mo === 0 && random() < 0.55 ? 1 : 0;
        this.fw = d > B.pr ? (B.pr < 9 ? 1.3 : 0.7) : d < 9 && B.pr > 9 ? -0.6 : 0;
        if (this.w === FIST) this.mo = this.cr = 0;
      }
      this.dir.set(cos(this.yaw) * this.mo - sin(this.yaw) * this.fw, 0, -sin(this.yaw) * this.mo - cos(this.yaw) * this.fw);
      sp_ = this.cr ? 0 : B.pr < 9 ? 4.6 : 2.7;
      if (this.ev > 0) {
        this.ev -= dt;
        this.cr = 0;
        if (this.blocked_) this.evs = -this.evs;
        this.dir.set(
          cos(this.yaw) * this.evs - sin(this.yaw) * this.fw * 0.4,
          0,
          -sin(this.yaw) * this.evs - cos(this.yaw) * this.fw * 0.4
        );
        sp_ = max(sp_, 3.9);
      }
      if ((this.fc -= dt) < 0 && abs(a) < 0.15) {
        if (this.bu <= 0) this.bu = floor(rnd(...B.b));
        if (this.w === FIST) {
          if (d < 1.9) {
            A.blow(0.6, this.p);
            this.fx.v -= 5;
            hurt(t, B.d * (t === me ? 0.55 : 1), this, this.p, false, 'Mains nues', V(-sin(this.yaw) * 3, 0, -cos(this.yaw) * 3));
          }
        } else this.fire(t, d);
        this.bu--;
        this.fc = this.bu > 0 ? B.c : rnd(...B.p) + d * 0.006;
      }
    } else if (mode === 'loot') {
      this.cr = 0;
      this.pt = 0;
      sp_ = this.roam(dt);
      if (sp_) {
        let a = atan2(-this.dir.x, -this.dir.z) - this.yaw;
        a = atan2(sin(a), cos(a));
        this.yaw += a * (1 - exp(-7 * dt));
      }
    } else {
      this.cr = 0;
      this.pt = 0;
      const f = flags[this.goal],
        d = hypot(f.x - this.p.x, f.z - this.p.z);
      sp_ = 4.7;
      if (d > 9 || (!this.wp && d > 7)) {
        this.wp = null;
        if (!flowDir(this.goal, this.p.x, this.p.z, this.dir)) this.dir.set(f.x - this.p.x, 0, f.z - this.p.z);
      } else {
        if (!this.wp || hypot(this.wp.x - this.p.x, this.wp.z - this.p.z) < 1 || (this.wt -= dt) < 0) {
          this.wp = V(f.x + sr() * 7, 0, f.z + sr() * 7);
          this.wt = rnd(2, 5);
          this.ho = rnd(3);
        }
        this.ho -= dt;
        this.dir.set(this.wp.x - this.p.x, 0, this.wp.z - this.p.z);
        if (this.ho > 0) {
          sp_ = 0;
          this.yaw += sin(tm * 0.7 + this.ph) * dt * 0.6;
        } else sp_ = 2.4;
      }
      if (sp_) {
        let a = atan2(-this.dir.x, -this.dir.z) - this.yaw;
        a = atan2(sin(a), cos(a));
        this.yaw += a * (1 - exp(-7 * dt));
      }
    }
    if (this.dir.lengthSq() > 0.001) this.dir.normalize();
    for (const o of bots)
      if (o !== this && !o.dead) {
        const x = this.p.x - o.p.x,
          z = this.p.z - o.p.z,
          q = x * x + z * z;
        if (q < 1.4 && q > 0.001) {
          this.p.x += (x / q) * dt * 0.8;
          this.p.z += (z / q) * dt * 0.8;
        }
      }
    if (this.stg > 0) sp_ *= 0.25;
    else if (this.limp > 0) sp_ *= 0.55;
    this.v.x = damp(this.v.x, this.dir.x * sp_, 8, dt);
    this.v.z = damp(this.v.z, this.dir.z * sp_, 8, dt);
    const ox = this.p.x,
      oz = this.p.z;
    this.p.x += this.v.x * dt;
    this.p.z += this.v.z * dt;
    const g = move(this, 0.32, 1.7);
    this.blocked_ = this.blocked;
    if (this.blocked) this.mo = -(this.mo || 1);
    this.vy -= 16 * dt;
    this.p.y += this.vy * dt;
    if (this.p.y <= g) {
      this.p.y = damp(this.p.y, g, 22, dt);
      if (this.p.y > g - 0.6) this.p.y = max(this.p.y, g - 0.1);
      this.vy = 0;
    }
    this.anim(dt, hypot(this.p.x - ox, this.p.z - oz) / dt, this.pt || 0);
  }
  anim(dt, s, pt) {
    s = min(s, 6);
    const o = this.ph;
    this.ph += s * dt * 2.3;
    if (floor(o / PI) !== floor(this.ph / PI) && this.p.distanceTo(cam.position) < 24 && s > 1) A.foot(s > 4 ? 0.24 : 0.15, this.p, this);
    const a = min(1, s / 3.5) * 0.75,
      c = (this.kc = damp(this.kc || 0, this.cr ? 1 : 0, 9, dt));
    this.l[0].rotation.x = sin(this.ph) * a + c * 1.15;
    this.l[1].rotation.x = -sin(this.ph) * a - c * 0.35;
    this.l[0].scale.y = 1 - c * 0.28;
    this.l[1].scale.y = 1 - c * 0.34;
    this.l[0].position.y = this.l[1].position.y = 0.93 - c * 0.36;
    this.up.position.y = 0.92 - c * 0.36 + abs(cos(this.ph)) * a * 0.05;
    this.up.rotation.x = (pt || 0) * 0.9 - (s > 3.5 ? 0.16 : 0.03) + this.fx.up(dt);
    this.up.rotation.z = this.fz.up(dt);
    this.up.rotation.y = this.tw.up(dt);
    this.dipv += (-this.dip * 150 - this.dipv * 13) * dt;
    this.dip += this.dipv * dt;
    const lp = this.limp > 0 ? abs(sin(this.ph)) * -0.05 * min(1, s) : 0,
      dp = this.dip + lp;
    this.up.position.y += dp;
    for (const l of this.l) {
      l.position.y += dp;
      l.scale.y += dp * 1.05;
    }
    this.g.position.copy(this.p);
    this.g.rotation.y = this.yaw;
    this.mk.visible = (mode !== 'loot' && this.team === 0) || this.spot > 0;
  }
  fire(t, d) {
    const o = V(
        this.p.x - sin(this.yaw) * 0.9 + cos(this.yaw) * 0.09,
        this.p.y + (this.cr ? 0.95 : 1.3),
        this.p.z - cos(this.yaw) * 0.9 - sin(this.yaw) * 0.09
      ),
      ld = d / 560;
    const B = BW[this.w],
      e = B.e * max(0.013, 0.05 - this.ag * 0.016) * (t === me ? 1.15 + hypot(me.vel.x, me.vel.z) * 0.09 : 1);
    const hd = t === me && leaning(),
      q = V(
        (hd ? cam.position.x : t.p.x) + (t.vel || t.v).x * ld,
        (hd ? cam.position.y - 0.07 : t.p.y + (t === me && me.co ? 0.24 : t.cr ? 0.8 : 1.15)) + 0.5 * 9.8 * ld * ld,
        (hd ? cam.position.z : t.p.z) + (t.vel || t.v).z * ld
      )
        .sub(o)
        .normalize();
    for (let i = 0; i < (B.n || 1); i++) {
      const u = q.clone();
      u.x += sr() * e;
      u.y += sr() * e;
      u.z += sr() * e;
      bullet(
        this,
        o.clone(),
        u.normalize(),
        560,
        B.d * (t === me ? (cfg.real ? 0.72 : 0.46) : mode === 'loot' ? 0.46 : 1) * (1 + 0.09 * this.rar),
        o,
        null
      );
    }
    fire.add(o, 0, 0, 0, 0.05, rnd(0.5, 0.9), 0.3, [1, 0.7, 0.35], 1.3);
    A.far(o, 0, this.w);
  }
}
const bots = [];
for (let i = 0; i < 6; i++) bots.push(new Bot(0, NM[0][i]));
for (let i = 0; i < 8; i++) bots.push(new Bot(1, NM[1][i]));
function respawnBot(b) {
  if (mode === 'loot') {
    b.off = 1;
    b.g.visible = false;
    return;
  }
  if (b.dummy) {
    b.spawn(b.hx, b.hz);
    b.dummy = 1;
    return;
  }
  const o = b.team ? -1 : 1,
    own = flags.filter(f => f.own === o && !f.con);
  const s = own.length && random() < 0.45 ? own[floor(rnd(own.length))] : BASE[b.team];
  let x = 0,
    z = 0;
  for (let i = 0; i < 12; i++) {
    const a = rnd(6.28),
      r = rnd(3, 11);
    x = s.x + cos(a) * r;
    z = s.z + sin(a) * r;
    if (!blk[floor(z - N0) * NN + floor(x - N0)]) break;
  }
  b.spawn(x, z);
}
