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
// trois niveaux : résolution, ombres, densité de la végétation
// densité du blé, de l'herbe (touffes au m²) et des fleurs selon la qualité
function herbe() {
  const q = cfg.q;
  MC.pb.densite = [3.5, 8, 8][q];
  MC.pg.densite = [1.5, 3.5, 5.6][q];
  for (const f of MC.fl) f.count = [54, 126, 189][q];
}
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
  fr = 0,
  chauffe = 0;
function step(dt) {
  tm += dt;
  gU.value = tm;
  rappels();
  sky.material.uniforms.t.value = tm;
  const fini = state === 'menu' || state === 'end',
    pr_ = fini && cur === MC;
  if (pr_) parade(dt);
  else if (fini) {
    // fin de partie au stand : la caméra tourne autour du centre
    par_ = 0;
    const a = tm * 0.035 + 2.5;
    cam.fov = 58;
    cam.position.set(4 + cos(a) * 34, 11, -4 + sin(a) * 34);
    cam.up.set(0, 1, 0);
    cam.lookAt(4 + cos(a + 1.9) * 7, 3, -4 + sin(a + 1.9) * 7);
    cam.updateProjectionMatrix();
    rig.visible = false;
  }
  // entre amis, le menu n'arrête rien : on reste debout dans le village, les mains occupées ailleurs
  if (state === 'play' || (state === 'pause' && jeu.multi)) {
    upMe(dt);
    if (state !== 'play' && state !== 'pause') return;
    if (jeu.multi) viserPorte();
    upBullets(dt);
    upNades(dt);
    upEclat(dt);
    roueTick();
  }
  sacTick(dt);
  if (!pr_) for (const b of bots) if (!b.off) b.up_(dt);
  if (state === 'play' && jeu.butin) upLoot(dt);
  if (jeu && jeu.sortir && state !== 'menu') sortieTick(dt);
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
  majPortes(dt);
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
  if (state === 'play' && (mT -= dt) < 0) {
    mT = 0.05;
    drawMap();
  }
}
// les ombres sont refaites une image sur deux, sauf si l'on vient de changer d'endroit
const omb_ = {n: 0, p: V(1e9, 0, 0)};
function ombres() {
  const saut = omb_.p.distanceToSquared(sun.target.position) > 9;
  if (!saut && ++omb_.n < [3, 2, 2][cfg.q]) return;
  omb_.n = 0;
  omb_.p.copy(sun.target.position);
  ren.shadowMap.needsUpdate = true;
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
  ombres();
  trierDecor();
  drawWorld();
  if (state === 'play' || state === 'pause') {
    ren.clearDepth();
    ren.render(vs, vc);
  }
}
// compteur : le jeu reste calé sur l'écran, et de temps en temps on chronomètre une image complète, processeur et
// carte graphique compris, pour savoir combien la machine pourrait en faire sans la limite de l'écran
const canal = new MessageChannel(),
  chrono = {sync: null, t: 0, ms: 0, n: 0};
canal.port1.onmessage = () => {
  const gl = ren.getContext(),
    t = performance.now() - chrono.t,
    fini = gl.getSyncParameter(chrono.sync, gl.SYNC_STATUS) === gl.SIGNALED;
  if (!fini && t < 500) return canal.port2.postMessage(0);
  gl.deleteSync(chrono.sync);
  chrono.sync = null;
  chrono.ms = chrono.ms ? lerp(chrono.ms, t, 0.2) : t;
};
function chronometre(debut) {
  if (!cfg.fps || chrono.sync || ++chrono.n % 6) return;
  const gl = ren.getContext();
  chrono.t = debut;
  chrono.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  canal.port2.postMessage(0);
}
// une erreur ne doit pas figer la partie : on l'affiche en haut de l'écran et on continue
function loop(t) {
  requestAnimationFrame(loop);
  const debut = performance.now();
  try {
    image(t);
    chronometre(debut);
  } catch (e) {
    console.error(e);
    $('fps').hidden = false;
    $('fps').textContent = `Erreur : ${e.message}`;
    fA = -8;
  }
}
cv.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  pause();
  $('sub').textContent = "La carte graphique a lâché le jeu. Recharge la page si l'image ne revient pas.";
});
function image(t) {
  const raw = (t - last) / 1000;
  last = t;
  fA += raw;
  fN++;
  fW = max(fW, raw);
  if (fA > 0.5) {
    $('fps').hidden = !cfg.fps;
    if (cfg.fps)
      $('fps').textContent =
        `${Math.round(fN / fA)} i/s à l'écran, ${chrono.ms ? Math.round(1000 / chrono.ms) : '…'} possibles, pire image ${Math.round(fW * 1000)} ms, ${cv.width} × ${cv.height}`;
    fA = fN = fW = 0;
  }
  let dt = clamp(raw, 0.001, 0.05);
  pads(dt);
  dt = slowTick(dt, raw);
  if (state !== 'pause' || jeu.multi) step(dt);
  reseauTick();
  // l'affiche cache tout : une fois les armes et le village passés par la carte graphique, on ne dessine plus rien derrière
  // (deux secondes, ou quelques images sur une machine lente ; les soldats arrivent un peu après le reste)
  if (state === 'play' || state === 'pause' || !SV) chauffe = 0;
  if ((chauffe += max(1, raw * 40)) < 120) draw();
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
  b.spawn(cos(i * 1.7) * (5 + (i % 3) * 3), sin(i * 1.7) * (5 + (i % 3) * 3));
  b.think = () => {};
});
$('play').disabled = false;
$('play').textContent = 'Dernier debout';
const go = m => {
  for (const b of bots) delete b.think;
  start(m);
};
$('play').onclick = () => go('loot');
$('range').onclick = () => go('range');
$('res').onclick = () => {
  A.init();
  resume();
};
window.__g = {
  net,
  appeler,
  raccrocher,
  quitterSalle,
  reseauTick,
  donnerEtat,
  etatA,
  vignette,
  ombre,
  journal,
  lireJournal: () => [...$('feed').children].map(d => d.getAttribute('aria-label') || d.innerText).join('\n'),
  hud,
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
  get prep() {
    return prep;
  },
  SORTIES,
  MAIN,
  calage,
  refends,
  vs,
  vc,
  rig,
  MEDAILLES,
  semer,
  clearLoot,
  sousPieds: (x, y, z) => (castWorld(V(x, y, z), V(0, -1, 0), 4) ? y - hitR.t : H(x, z)),
  coffre,
  get sacO() {
    return sacO;
  },
  poser,
  plafond,
  discret,
  get bx() {
    return bx;
  },
  ren,
  scene,
  pan51,
  zoomR,
  TIR,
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
  interagir,
  roue,
  choisir,
  viserRoue,
  grenBas,
  grenHaut,
  nades,
  nuees,
  voile,
  throwN,
  stock,
  portes,
  actionner,
  viserPorte,
  get porte_() {
    return porte_;
  },
  heal,
  addW,
  addI,
  me,
  bots,
  inp,
  key,
  cam,
  W,
  press,
  touche,
  bouton,
  look,
  step,
  draw,
  go,
  explode,
  bul,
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
// les polices sont dans la page : on les ouvre tout de suite, pour qu'aucun texte ne change d'allure en route
for (const f of ['600 15px Ligne', '600 15px Jost', '15px Gasoek']) document.fonts && document.fonts.load(f).catch(() => {});
useMap(MC);
nav();
quality();
loadSurv();
choix('out', () => A.init());
$('essai').onclick = () => {
  A.init();
  if (A.c) A.essai(n => (n ? ($('outi').textContent = `${A.mode === '5.1' ? 'Enceinte' : 'Direction'} : ${n}`) : A.info()));
};
document.addEventListener('visibilitychange', () => {
  if (A.c && A.c.state !== 'closed') document.hidden ? A.c.suspend() : A.c.resume();
});
requestAnimationFrame(loop);
