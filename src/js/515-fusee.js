/* ---------- pistolet éclairant : la fusée reste en l'air et montre à son tireur ceux qui sont dessous ---------- */
// Elle vole comme une grenade (51-grenades.js), puis s'ouvre et retombe doucement sous son parachute. Entre amis, chacun calcule
// chez lui qui est dans la lumière : le tireur voit des repères, les autres sont prévenus qu'on les voit
const PORTEE = 20, // rayon éclairé, en mètres
  BRULE = 13, // secondes
  BIP = 0.8, // de l'un à l'autre, un repère dit où la cible était à cet instant
  VUE = 1.15, // temps que met un repère à s'effacer
  fusees = [],
  FEU = C('#ff8a5c');
// sous terre, ou dans la fumée d'un fumigène, on échappe à la lumière
const sousFusee = (f, e) =>
  hypot(e.p.x - f.p.x, e.p.z - f.p.z) < PORTEE &&
  e.p.y > H(e.p.x, e.p.z) - 1.2 &&
  !(cur === MC && e.p.y < -1.2 && MC.dep(e.p.x, e.p.z)) &&
  !nuees.some(c => c.d > 0.4 && hypot(c.p.x - e.p.x, c.p.y - e.p.y - 1, c.p.z - e.p.z) < 3.4);
const halo_ = new T.SpriteMaterial({map: glowTex(), color: FEU, transparent: true, depthWrite: false, toneMapped: false, fog: false}),
  anneau_ = new T.MeshBasicMaterial({color: C('#e8825e'), transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false}),
  toile_ = new T.MeshLambertMaterial({color: C('#efe6d2'), side: T.DoubleSide}),
  braise_ = new T.MeshBasicMaterial({color: C('#fff1dc'), toneMapped: false});
function glowTex() {
  return tex(64, g => {
    g.clearRect(0, 0, 64, 64);
    const q = g.createRadialGradient(32, 32, 1, 32, 32, 32);
    q.addColorStop(0, 'rgba(255,255,255,1)');
    q.addColorStop(0.16, 'rgba(255,255,255,.85)');
    q.addColorStop(0.4, 'rgba(255,255,255,.25)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, 64, 64);
  });
}
// ce qui vole : une braise dans son halo ; le parachute ne se voit qu'une fois ouvert
function braise(p) {
  const m = new T.Group(),
    h = new T.Sprite(halo_.clone()),
    b = new T.Mesh(new T.SphereGeometry(0.07, 8, 6), braise_),
    t = new T.Group(),
    v = new T.Mesh(new T.SphereGeometry(0.62, 12, 5, 0, PI * 2, 0, PI * 0.42), toile_);
  v.scale.y = 0.75;
  v.position.y = 0.85;
  t.add(v);
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + 0.4,
      f = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 1.35, 3), toile_);
    f.position.set(cos(a) * 0.29, 0.62, sin(a) * 0.29);
    f.rotation.set(sin(a) * 0.44, 0, -cos(a) * 0.44);
    t.add(f);
  }
  t.visible = false;
  h.scale.setScalar(0.2);
  m.add(b, h, t);
  Object.assign(m.userData, {halo: h, toile: t});
  m.position.copy(p);
  scene.add(m);
  return m;
}
// traînée d'étincelles et de fumée derrière la fusée qui monte
function trainee(n) {
  // au sortir du canon, son halo couvrirait tout l'écran
  n.m.userData.halo.scale.setScalar(min(1.6, 0.2 + (GREN.fusee.t - n.t) * 3.2));
  fire.add(n.m.position, sr(), sr(), sr(), rnd(0.15, 0.4), 0.22, 0.04, [1, 0.62, 0.36], 1.3, 5, 1);
  if (random() < 0.7) smoke.add(n.m.position, sr() * 0.3, rnd(0.3), sr() * 0.3, rnd(0.9, 1.6), 0.12, 0.5, [0.86, 0.82, 0.78], 0.45, 0, 1);
}
// le cercle éclairé épouse le terrain
function cercle(x, z) {
  const P = [],
    I = [],
    n = 96;
  for (let i = 0; i <= n; i++)
    for (const r of [PORTEE - 0.28, PORTEE]) {
      const a = (i / n) * 2 * PI,
        u = x + cos(a) * r,
        v = z + sin(a) * r;
      P.push(u, max(H(u, v), cur === MC ? WATER : -99) + 0.12, v);
    }
  for (let i = 0; i < n; i++) I.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  const m = new T.Mesh(g, anneau_.clone());
  m.material.side = T.DoubleSide;
  scene.add(m);
  return m;
}
function allumer(p, o, m) {
  if (fusees.length > 5) eteindre(0);
  const f = {
    m: m || braise(p),
    p: p.clone(),
    o,
    t: 0,
    bip: 0.35,
    s: 0,
    sol: castWorld(p.clone(), V(0, -1, 0), 120) ? p.y - hitR.t : H(p.x, p.z)
  };
  f.m.position.copy(p);
  f.m.userData.toile.visible = p.y - f.sol > 3;
  f.c = cercle(p.x, p.z);
  fusees.push(f);
  for (let i = 0; i < 22; i++) fire.add(p, sr() * 7, rnd(-2, 6), sr() * 7, rnd(0.25, 0.7), 0.14, 0.02, [1, 0.72, 0.45], 1.6, 8, 1.2);
  A.fusee_(p);
}
function eteindre(i) {
  const [f] = fusees.splice(i, 1);
  scene.remove(f.m, f.c);
  f.c.geometry.dispose();
}
function upFusees(dt) {
  let vu = false;
  for (let i = fusees.length; i--;) {
    const f = fusees[i],
      u = f.m.userData;
    f.t += dt;
    if (f.t > BRULE) {
      eteindre(i);
      continue;
    }
    const fin = 1 - smooth(BRULE - 2, BRULE, f.t),
      vif = (0.82 + 0.18 * sin(tm * 31 + i) * sin(tm * 17)) * fin;
    f.vif = vif * min(1, f.t * 5);
    if (f.p.y > f.sol + 1.1) f.p.y -= 0.85 * dt;
    f.m.position.set(f.p.x + sin(f.t * 0.9) * 0.5, f.p.y, f.p.z + cos(f.t * 0.7) * 0.4 - 0.4);
    f.m.rotation.set(sin(f.t * 1.3) * 0.12, f.t * 0.3, cos(f.t * 1.1) * 0.12);
    u.halo.scale.setScalar(5.5 * (0.7 + 0.3 * vif) * min(1, f.t * 5));
    u.halo.material.opacity = 0.95 * vif;
    // le cercle bat au rythme des repères
    f.c.material.opacity = (0.3 + 0.45 * max(0, 1 - (BIP - f.bip) * 2.2)) * fin;
    if ((f.s -= dt) < 0) {
      f.s = 0.07;
      fire.add(f.m.position, sr() * 0.8, rnd(-1.5, 0.3), sr() * 0.8, rnd(0.3, 0.8), 0.13, 0.02, [1, 0.66, 0.4], 1.4, 5, 0.6);
      smoke.add(
        f.m.position,
        sr() * 0.3,
        rnd(1, 1.8),
        sr() * 0.3,
        rnd(1.6, 2.6),
        0.2,
        rnd(0.8, 1.4),
        [0.9, 0.82, 0.76],
        0.3 * fin,
        -0.15,
        0.5
      );
    }
    // l'unique lumière des explosions est libre la plupart du temps : la fusée l'emprunte
    if (boomL.intensity < 14) {
      boomL.color.copy(FEU);
      boomL.position.copy(f.m.position);
      boomL.intensity = 13 * vif;
    }
    if (f.o !== me && !me.dead && sousFusee(f, me)) vu = true;
    if ((f.bip -= dt) > 0) continue;
    f.bip = BIP;
    if (f.o !== me || me.dead || (net && net.fin)) continue;
    let n = 0;
    for (const b of bots) {
      if (b.dead || b.off || !b.g.visible || !sousFusee(f, b)) continue;
      b.rep = {x: b.p.x, y: b.p.y + (b.cr ? 1.35 : 1.95), z: b.p.z, t: tm};
      n++;
    }
    if (n) A.repere(1);
  }
  montre($('repere'), vu);
  if (vu && !(tm - upFusees.t < BIP * 2)) {
    upFusees.t = tm;
    A.repere(0);
  }
  reperes();
}
upFusees.t = -9;
/* repères : une découpe de papier au-dessus de la cible, visible à travers les murs, et qui s'efface */
const marques = Array.from({length: 12}, () => {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: marques_(),
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      fog: false,
      sizeAttenuation: false
    })
  );
  s.visible = false;
  s.renderOrder = 20;
  s.center.set(0.5, 0);
  scene.add(s);
  return s;
});
function marques_() {
  if (marques_.t) return marques_.t;
  return (marques_.t = tex(64, g => {
    g.clearRect(0, 0, 64, 64);
    const f = (l, c) => {
      g.fillStyle = c;
      g.beginPath();
      l.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.fill();
    };
    f(
      [
        [6, 8],
        [58, 4],
        [54, 34],
        [33, 62],
        [9, 36]
      ],
      '#f1ead9'
    );
    f(
      [
        [13, 14],
        [51, 11],
        [48, 32],
        [32, 52],
        [15, 34]
      ],
      '#b8462f'
    );
  }));
}
function reperes() {
  let i = 0;
  for (const b of bots) {
    if (!b.rep) continue;
    const a = (tm - b.rep.t) / VUE;
    if (a > 1 || a < 0 || b.dead) {
      b.rep = null;
      continue;
    }
    if (i >= marques.length) break;
    const s = marques[i++];
    s.visible = true;
    s.position.set(b.rep.x, b.rep.y, b.rep.z);
    s.material.opacity = 1 - a * a;
    s.scale.setScalar(0.042 * (1 + 0.7 * max(0, 1 - a * 7)) * (cam.fov / 78));
  }
  while (i < marques.length) marques[i++].visible = false;
}
// sur la petite carte : la zone éclairée, et où chacun était au dernier repère
function carteFusees(g) {
  for (const f of fusees) {
    g.globalAlpha = 0.28;
    g.fillStyle = '#e8825e';
    g.beginPath();
    g.arc(f.p.x - me.p.x, f.p.z - me.p.z, PORTEE, 0, 7);
    g.fill();
  }
  g.fillStyle = '#b03a24';
  g.strokeStyle = '#f1ead9';
  g.lineWidth = 0.7;
  for (const b of bots) {
    if (!b.rep) continue;
    g.globalAlpha = clamp(1.3 - (tm - b.rep.t) / VUE, 0, 1);
    g.beginPath();
    g.arc(b.rep.x - me.p.x, b.rep.z - me.p.z, 2.3, 0, 7);
    g.fill();
    g.stroke();
  }
  g.globalAlpha = 1;
}
function viderFusees() {
  while (fusees.length) eteindre(0);
  for (const b of bots) b.rep = null;
  reperes();
  montre($('repere'), false);
}
/* le pistolet lui-même : un gros canon court qui se casse, une crosse en bois */
function pistoletEclairant() {
  const g = new Forge()
    .t(am_('fusee', '#a8472e', 0.6, 0.05, 'poly'), 17, 8, -138, 0)
    .t(dk, 19.5, -124, -146, 0)
    .t(am_('fuseeT', '#0d0e10', 0.9, 0), 13.5, -145.6, -146.6, 0)
    .b(gm, 27, 36, 62, 0, -5, 18)
    .a(dk, 5.5, 33, -17, -24)
    .poignee(am_('fuseeB', '#6b4630', 0.7, 0, 'bois'), 34, -18, 84, 0.3, 27)
    .pontet(gm, dk, 18, -20, 50, 27, 9)
    .b(dk, 8, 16, 12, 0, 17, 52)
    .b(dk, 4, 6, 7, 0, 20, -132)
    .fini();
  g.traverse(o => {
    if (o.isMesh && o.geometry.type === 'BufferGeometry') plis(o.geometry, 36);
  });
  return g;
}
/* ---------- sons ---------- */
Object.assign(A, {
  // le départ : un coup sourd, puis la fusée qui file
  fusee(p) {
    if (!this.c) return;
    const {o, t, d} = this.at(p, {g: 1.5, k: 0.05, rev: 0.8});
    this.noise(t, 0.09, 1.1, 'lowpass', 1900, 220, 0.8, o);
    this.tone(t, 0.12, 0.9, 170, 58, 'sine', o);
    this.smp('clic', o, t, 0.5, 0.6);
    this.noise(t + 0.03, 1.2, 0.3, 'bandpass', 900, 2600, 1.2, o);
    this.sub(t, 0.35 / (1 + d * 0.07), 62, 0.16);
  },
  // elle s'ouvre, puis brûle en grésillant
  fusee_(p) {
    if (!this.c) return;
    const c = this.c,
      {o, t} = this.at(p, {g: 1.3, k: 0.035, life: (BRULE + 1) * 1000, rev: 0.6}),
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    this.noise(t, 0.16, 0.9, 'lowpass', 1500, 200, 0.7, o);
    s.buffer = this.nb;
    s.loop = true;
    s.playbackRate.value = 0.7;
    f.type = 'bandpass';
    f.Q.value = 0.8;
    f.frequency.value = 2300;
    g.gain.setValueAtTime(0.0008, t);
    g.gain.exponentialRampToValueAtTime(0.13, t + 0.2);
    for (let k = 0.5; k < BRULE - 2; k += rnd(0.12, 0.4)) g.gain.linearRampToValueAtTime(rnd(0.06, 0.14), t + k);
    g.gain.exponentialRampToValueAtTime(0.0008, t + BRULE);
    s.connect(f);
    f.connect(g);
    g.connect(o);
    s.start(t);
    s.stop(t + BRULE + 0.1);
  },
  // moi : quelqu'un est dans ma lumière ; sinon, c'est moi qu'on voit
  repere(moi) {
    if (!this.c) return;
    const t = this.c.currentTime;
    if (moi) return this.tone(t, 0.07, 0.07, 1180, 1180, 'triangle', this.mix);
    this.tone(t, 0.12, 0.12, 520, 500, 'triangle', this.mix);
    this.tone(t + 0.15, 0.16, 0.12, 390, 372, 'triangle', this.mix);
  }
});
