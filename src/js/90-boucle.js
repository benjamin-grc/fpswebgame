/* ---------- boucle ---------- */
function size() {
  const w = innerWidth,
    h = innerHeight;
  ren.setSize(w, h, false);
  postSize();
  cam.aspect = vc.aspect = w / h;
  cam.updateProjectionMatrix();
  vc.updateProjectionMatrix();
  for (const p of [smoke, fire]) p.m.material.uniforms.h.value = h * ren.getPixelRatio() * 0.75;
}
addEventListener('resize', size);
size();
// trois niveaux : résolution, ombres, densité de la végétation
function quality() {
  const q = cfg.q;
  ren.setPixelRatio(min(devicePixelRatio || 1, [0.8, 1.25, 2][q]));
  const s = [1024, 2048, 3072][q];
  if (sun.shadow.mapSize.x !== s) {
    sun.shadow.mapSize.set(s, s);
    if (sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
  }
  herbe();
  size();
}
let last = performance.now(),
  fA = 0,
  fN = 0,
  fW = 0,
  smT = 0,
  slow = 0,
  fr = 0;
function step(dt) {
  tm += dt;
  gU.value = tm;
  sky.material.uniforms.t.value = tm;
  const pr_ = (state === 'menu' || state === 'end') && cur === MC;
  if (pr_) parade(dt);
  else if (state === 'menu' || state === 'end') {
    par_ = 0;
    const a = tm * 0.035 + 2.5;
    cam.fov = 58;
    const cy2 = cur === MB,
      vl = cur === MC,
      a2 = tm * 0.03 + 0.35;
    vl
      ? cam.position.set(2 + cos(a2) * 62, 19, -4 + sin(a2) * 62)
      : cam.position.set(4 + cos(a) * (cy2 ? 52 : 34), cy2 ? 27 : 11, -4 + sin(a) * (cy2 ? 52 : 34));
    cam.up.set(0, 1, 0);
    vl
      ? cam.lookAt(-cos(a2 + 1.57) * 14, 5, -10 - sin(a2 + 1.57) * 14)
      : cam.lookAt(4 + cos(a + 1.9) * (cy2 ? 12 : 7), cy2 ? 2 : 3, -4 + sin(a + 1.9) * (cy2 ? 12 : 7));
    cam.updateProjectionMatrix();
    rig.visible = false;
  }
  if (state === 'play') {
    upMe(dt);
    if (state !== 'play') return;
    upBullets(dt);
    upNades(dt);
  }
  sacTick(dt);
  if (!pr_) for (const b of bots) if (!b.off) b.up_(dt);
  if (state === 'play' && mode === 'loot') upLoot(dt);
  else if (state === 'play') upFlags(dt);
  else
    for (const f of flags) {
      const p = f.cl.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = f.b0[i * 3] + 1.2;
        p.setXYZ(i, x + 0.05, f.b0[i * 3 + 1] - x * x * 0.03, sin(x * 2.6 - tm * 5.5) * 0.13 * x);
      }
      p.needsUpdate = true;
    }
  if ((smT -= dt) < 0) {
    smT = 0.16;
    for (const s of smokes)
      if (cur === MC)
        smoke.add(s, 0.35 + sr() * 0.2, rnd(0.9, 1.4), sr() * 0.25, rnd(4, 6), 0.35, rnd(1.5, 2.4), [0.95, 0.93, 0.92], 0.5, -0.05, 0.05);
      else {
        smoke.add(s, 1 + sr() * 0.4, rnd(1.6, 2.6), sr() * 0.4, rnd(5, 7.5), 0.8, rnd(4, 6.5), [0.17, 0.16, 0.155], 0.5, -0.12, 0.05);
        if (random() < 0.5) fire.add(s, sr() * 0.4, rnd(1, 2), sr() * 0.4, 0.5, 0.7, 0.2, [1, 0.45, 0.12], 0.8, 0, 1);
      }
  }
  smoke.up(dt);
  fire.up(dt);
  rubble.up(dt);
  casings.up(dt);
  A.frame(dt);
  villageTick(dt);
  upProps(dt);
  upPlates(dt);
  boomL.intensity *= exp(-9 * dt);
  if (navDirty) {
    navDirty += dt;
    if (navDirty > 2) {
      navDirty = 0;
      nav();
    }
  }
  if (hmT > 0) {
    hmT -= dt;
    hmS = damp(hmS, 1, 18, dt);
  }
  $('hit').style.opacity = hmT > 0 ? min(1, hmT * 9) : 0;
  $('hit').style.transform = `scale(${hmS})`;
  for (const i of [...$('dirs').children]) {
    i.t -= dt;
    if (i.t <= 0 || me.dead) {
      i.remove();
      continue;
    }
    const a = atan2(i.w[0] - me.p.x, -(i.w[1] - me.p.z)) + me.yaw;
    i.style.opacity = min(1, i.t * 1.4);
    i.style.transform = `rotate(${a}rad) translateY(-${min(innerHeight, innerWidth) * 0.27}px)`;
  }
  if (state === 'play' && (mT -= dt) < 0) {
    mT = 0.05;
    drawMap();
  }
}
function draw() {
  const c = cam.position,
    fx = -sin(cam.rotation.y) * 22,
    fz = -cos(cam.rotation.y) * 22,
    s = (104 / 2048) * 4,
    x = Math.round((c.x + (state === 'play' ? fx : 0)) / s) * s,
    z = Math.round((c.z + (state === 'play' ? fz : 0)) / s) * s;
  if (state === 'menu') sun.target.position.set(4, 0, -4);
  else sun.target.position.set(x, 0, z);
  sun.position.copy(sun.target.position).addScaledVector(SUN, 130);
  sky.position.copy(c);
  drawWorld();
  if (state === 'play' || state === 'pause') {
    ren.clearDepth();
    ren.render(vs, vc);
  }
}
function loop(t) {
  requestAnimationFrame(loop);
  const raw = (t - last) / 1000;
  last = t;
  fA += raw;
  fN++;
  fW = max(fW, raw);
  if (fA > 0.5) {
    $('fps').hidden = !cfg.fps;
    if (cfg.fps) $('fps').textContent = `${Math.round(fN / fA)} i/s, pire image ${Math.round(fW * 1000)} ms`;
    fA = fN = fW = 0;
  }
  let dt = clamp(raw, 0.001, 0.05);
  pads(dt);
  dt = slowTick(dt, raw);
  if (state !== 'pause') step(dt);
  draw();
  // baisse la résolution si la machine peine
  if (state === 'play' && ++fr > 60 && raw < 0.5) {
    slow = damp(slow, raw > 0.024 ? 1 : 0, 1.2, dt);
    if (slow > 0.9 && ren.getPixelRatio() > 0.7) {
      ren.setPixelRatio(max(0.7, ren.getPixelRatio() * 0.8));
      size();
      slow = 0;
      fr = 0;
      if (ren.getPixelRatio() < 1) {
        sun.shadow.mapSize.set(1024, 1024);
        if (sun.shadow.map) {
          sun.shadow.map.dispose();
          sun.shadow.map = null;
        }
      }
    }
  }
}
bots.forEach((b, i) => {
  const s = SITES[1];
  b.spawn(s.x + cos(i * 1.7) * (5 + (i % 3) * 3), s.z + sin(i * 1.7) * (5 + (i % 3) * 3));
  b.think = () => {};
});
for (const b of bots) b.mk0 = b.mk.material;
$('play').disabled = false;
$('play').textContent = 'Dernier debout';
const go = m => {
  for (const b of bots) delete b.think;
  start(m);
};
$('play').onclick = () => go('loot');
$('conq').onclick = () => go('conquest');
$('range').onclick = () => go('range');
$('res').onclick = () => {
  A.init();
  resume();
};
window.__g = {
  setStyle,
  vignette,
  oeil,
  PIECES,
  MONT,
  BASEW,
  monter,
  tirer,
  habiller,
  addX,
  ouvrir,
  fermer,
  agir,
  deplacer,
  ranger,
  pourArme,
  srcs,
  ligne,
  lasP,
  vigPiece,
  change,
  get sacO() {
    return sacO;
  },
  poser,
  plafond,
  discret,
  get bx() {
    return bx;
  },
  get STY() {
    return STY;
  },
  ren,
  scene,
  pan51,
  zoomR,
  TIRS,
  get TIR() {
    return TIR;
  },
  set TIR(v) {
    TIR = v;
  },
  hurt,
  MC,
  quality,
  get SV() {
    return SV;
  },
  lean,
  castWorld,
  hitR,
  bullet,
  useMap,
  MA,
  MB,
  get blds() {
    return blds;
  },
  H,
  blk,
  swap,
  plates,
  props,
  slo,
  slowTick,
  post,
  gun,
  cfg,
  A,
  synthShot,
  synthTail,
  SHOTS,
  pad,
  pads,
  items,
  zone,
  grab,
  heal,
  addW,
  me,
  bots,
  flags,
  inp,
  key,
  cam,
  W,
  press,
  look,
  step,
  draw,
  go,
  explode,
  bul,
  tk,
  get state() {
    return state;
  },
  set state(v) {
    state = v;
  },
  get soft() {
    return soft;
  },
  set soft(v) {
    soft = v;
  }
};
document.fonts &&
  document.fonts.load('9px "Ligne Pixel"').then(
    () => {},
    () => {}
  );
montre();
$('vig').style.opacity = [1, 0.45, 0.2][STY];
useMap(cfg.map ? MB : MC);
nav();
quality();
loadSurv();
for (const e of document.querySelectorAll('input[name=map]')) {
  e.checked = +e.value === +cfg.map;
  e.onchange = () => {
    cfg.map = +e.value;
    try {
      localStorage.setItem('ldr', JSON.stringify(cfg));
    } catch (_) {}
    if (state !== 'pause') {
      useMap(cfg.map ? MB : MC);
      nav();
    }
  };
}
for (const e of document.querySelectorAll('input[name=sty]')) {
  e.checked = +e.value === STY;
  e.onchange = () => {
    cfg.sty = +e.value;
    try {
      localStorage.setItem('ldr', JSON.stringify(cfg));
    } catch (_) {}
    setStyle(cfg.sty);
  };
}
for (const e of document.querySelectorAll('input[name=out]')) {
  e.checked = +e.value === +cfg.out;
  e.onchange = () => {
    cfg.out = +e.value;
    try {
      localStorage.setItem('ldr', JSON.stringify(cfg));
    } catch (_) {}
    A.init();
  };
}
$('essai').onclick = () => {
  A.init();
  if (A.c) A.essai(n => (n ? ($('outi').textContent = `${A.mode === '5.1' ? 'Enceinte' : 'Direction'} : ${n}`) : A.info()));
};
document.addEventListener('visibilitychange', () => {
  if (A.c && A.c.state !== 'closed') document.hidden ? A.c.suspend() : A.c.resume();
});
flags.forEach(f => (f.g.visible = false));
requestAnimationFrame(loop);
