/* ---------- boucle ---------- */
function size() {
  const w = innerWidth,
    h = innerHeight;
  ren.setSize(w, h, false);
  postSize();
  document.documentElement.style.setProperty('--z', centi(clamp(min(w / 1440, h / 810), 1, 2.4)));
  // la taille des boutons sous les doigts : un petit téléphone, une tablette
  tact.k = clamp(min(w, h) / 390, 0.86, 1.45);
  tact.repos = undefined;
  document.documentElement.style.setProperty('--t', centi(tact.k));
  cam.aspect = vc.aspect = w / h;
  cam.updateProjectionMatrix();
  vc.updateProjectionMatrix();
}
addEventListener('resize', size);
// trois niveaux : résolution, ombres, densité de la végétation
// densité du blé, de l'herbe (touffes au m²) et des fleurs selon la qualité
function herbe() {
  const q = cfg.q;
  for (const {M} of CARTES) {
    if (M.pb) M.pb.densite = [3.5, isT ? 5 : 8, 8][q];
    if (M.pg) M.pg.densite = [1.5, isT ? 2.3 : 3.5, 5.6][q];
    for (const f of M.fl || []) f.count = [54, 126, 189][q];
  }
}
// un téléphone a beaucoup de points pour une petite puce : on compte en points à dessiner, pas en finesse d'écran
const nettete = q => (isT ? sqrt([0.4e6, 0.72e6, 1.3e6][q] / (innerWidth * innerHeight)) : [0.8, 1.25, 2][q]);
function quality() {
  const q = cfg.q;
  ren.setPixelRatio(min(devicePixelRatio || 1, nettete(q)));
  echelle = CRANS[(cad.k = 0)];
  const s = [1024, isT ? 1024 : 2048, isT ? 2048 : 3072][q];
  if (!sun.shadow.map || sun.shadow.mapSize.x !== s) carteOmbre(sun, s);
  herbe();
  size();
}
let last = performance.now(),
  fA = 0,
  fN = 0,
  fW = 0,
  smT = 0,
  chauffe = 0,
  prepare = false,
  fige = 0;
function step(dt) {
  tm += dt;
  gU.value = tm;
  rappels();
  sky.material.uniforms.t.value = tm;
  const fini = state === 'menu' || state === 'end',
    pr_ = fini && !!cur.habitee;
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
  if (state === 'play' && jeu.equipe) equipeTick(dt);
  sacTick(dt);
  if (!pr_) for (const b of bots) if (!b.off) b.up_(dt);
  if (state === 'play' && jeu.butin) upLoot(dt);
  marchandTick(dt);
  if ((smT -= dt) < 0) {
    smT = 0.16;
    for (const s of smokes)
      if (cur.habitee)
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
  if (cur.tick) cur.tick(dt);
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
  if (!saut && ++omb_.n < [3, isT ? 3 : 2, 2][cfg.q]) return;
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
  // à la montagne, le carré des ombres monte avec nous, par marches
  const y = cur.neige ? Math.round((c.y - 1.7) / 4) * 4 : 0;
  if (state === 'menu') sun.target.position.set(4, 0, -4);
  else sun.target.position.set(x, y, z);
  sun.position.copy(sun.target.position).addScaledVector(SUN, 130);
  sky.position.copy(c);
  gOeil.oeil.value.copy(c);
  if (nuit_.on) lueurFusees();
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
// la carte graphique traduit chaque matière la première fois qu'elle la voit, et l'image se fige le temps de le faire :
// on lui montre tout d'avance, y compris ce qui n'apparaît qu'en jeu
function toutPreparer() {
  prepare = true;
  const f = braise(V(0, 2, 0)),
    c = cercle(0, 0),
    l = ['rouge', 'holo', 'x3', 'lrouge'].map(id => piece(id, true)),
    // le skin d'un ami : la matière est la même pour tous les motifs
    s = enLigne && armePeinte(0, 'vic');
  if (s) scene.add(s);
  vs.add(...l);
  if (!cur.jumele) {
    cur.jumele = 1;
    jumeler(cur.g);
  }
  ren.compile(scene, cam);
  ren.compile(vs, vc);
  scene.remove(f, c, ...(s ? [s] : []));
  vs.remove(...l);
  c.geometry.dispose();
  // et la lunette, pour que la première visée ne bute pas
  tailleOculaire();
  ren.setRenderTarget(lun.im);
  ren.render(post.s, post.c);
  ren.setRenderTarget(null);
}
/* ---------- cadence : la taille du décor suit la machine, pour que l'image ne saccade jamais ---------- */
// une demi-seconde de mesure à la fois. Trop lent : un cran de moins, et si cela n'y change rien c'est que la carte
// graphique n'y est pour rien, on revient. Longtemps à l'aise : on essaie un cran de plus, de moins en moins souvent si cela échoue
const CRANS = [1, 0.92, 0.85, 0.78, 0.71, 0.64, 0.57, 0.5],
  cad = {l: [], k: 0, ecran: 1 / 60, calme: 0, attente: 5, essai: 0, avant: 0, haut: 0, vain: 0, rien: 0, sourd: 0, longues: 0, fond: 0};
function cranDe(k) {
  k = clamp(k, 0, CRANS.length - 1);
  // en dessous, on ne reconnaîtrait plus rien
  while (k > 0 && min(innerWidth, innerHeight) * ren.getPixelRatio() * CRANS[k] < (isT ? 270 : 420)) k--;
  if (k === cad.k) return false;
  cad.k = k;
  echelle = CRANS[k];
  postSize();
  if (k > 5 && sun.shadow.mapSize.x > 1024) carteOmbre(sun, 1024);
  return true;
}
function cadence(raw) {
  // une image interminable : la page était cachée, ou la machine a buté ; trois de suite, c'est qu'elle est vraiment à la peine
  cad.longues = raw > 0.25 ? cad.longues + 1 : 0;
  if (state !== 'play' || document.hidden || (raw > 0.25 && cad.longues < 3)) {
    cad.l.length = 0;
    cad.rien = cad.longues ? 0 : 1.5;
    return;
  }
  // les premières images d'une partie, ou celles qui suivent un changement de taille, ne comptent pas
  if ((cad.rien -= raw) > 0) return;
  cad.l.push(raw);
  const duree = cad.l.reduce((a, b) => a + b, 0);
  if (duree < 0.5 || (cad.l.length < 12 && duree < 2)) return;
  // un hoquet isolé n'a rien à voir avec la taille de l'image
  const l = cad.l.sort((a, b) => a - b).slice(0, cad.l.length > 8 ? -2 : undefined),
    m = l.reduce((a, b) => a + b, 0) / l.length;
  cad.l = [];
  cad.ecran = clamp(min(cad.ecran, m), 1 / 170, 1 / 60);
  // sur un écran rapide, on vise au moins 90 images par seconde
  const but = max(cad.ecran, 1 / 90) * 1.1;
  cad.sourd -= 0.5;
  if (cad.avant) {
    // on vient de baisser : est-ce que ça a servi ? L'écran n'affiche qu'à intervalles fixes, un petit gain peut ne pas
    // se voir ; on descend donc encore deux fois avant de conclure
    if (m > cad.avant * 0.96) {
      cad.rien = 0.25;
      if (++cad.vain < 3 && cranDe(cad.k + 2)) return;
      cad.sourd = 30;
      cad.avant = 0;
      cranDe(cad.haut);
      return;
    }
    cad.avant = 0;
  }
  if (m > but) {
    cad.calme = 0;
    if (cad.essai) cad.attente = min(120, cad.attente * 2);
    cad.essai = 0;
    if (cad.sourd > 0) return;
    cad.haut = cad.k;
    cad.vain = 0;
    if (cranDe(cad.k + (m > but * 1.5 ? 2 : 1))) {
      cad.avant = m;
      cad.rien = 0.25;
    } else if (isT && cfg.q && m > but * 1.3 && ++cad.fond > 5) {
      // un téléphone qui peine encore à la plus petite taille : on passe à la qualité d'en dessous
      cad.fond = 0;
      cfg.q--;
      $('sQ').value = cfg.q;
      $('sQ').oninput();
    }
  } else if ((cad.calme += 0.5) > cad.attente && cad.k) {
    cad.calme = 0;
    cad.essai = 1;
    cranDe(cad.k - 1);
    cad.rien = 0.25;
  } else if (cad.calme > 3) cad.essai = 0;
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
  $('sub').textContent = "La carte graphique a lâché le jeu. Rechargez la page si l'image ne revient pas.";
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
        `${Math.round(fN / fA)} i/s à l'écran, ${chrono.ms ? Math.round(1000 / chrono.ms) : '…'} possibles, pire image ${Math.round(fW * 1000)} ms, ${post.rt.width} × ${post.rt.height}`;
    fA = fN = fW = 0;
  }
  let dt = clamp(raw, 0.001, 0.05);
  pads(dt);
  doigts(dt);
  dt = slowTick(dt, raw);
  if (state !== 'pause' || jeu.multi) for (let n = allure(); n--;) step(dt);
  reseauTick();
  // l'affiche cache tout : une fois les armes et le village passés par la carte graphique, on ne dessine plus rien derrière
  // (deux secondes, ou quelques images sur une machine lente ; les soldats arrivent un peu après le reste)
  if (state === 'play' || state === 'pause' || !SV) chauffe = 0;
  if (SV && !prepare) toutPreparer();
  // en pause, seul, rien ne bouge : une image de temps en temps suffit
  fige = state === 'pause' && !jeu.multi ? fige + 1 : 0;
  if (vit.on) {
    if (state === 'pause' && !jeu.multi) gU.value += dt;
    tickVitrine(dt);
    dessinerVitrine();
  } else if ((chauffe += max(1, raw * 40)) < 120 && (fige < 3 || fige % 20 === 0)) draw();
  cadence(raw);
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
$('cinq').disabled = false;
$('cinq').textContent = '5 contre 5';
$('cinq').onclick = chercher;
$('rNon').onclick = annulerRecherche;
$('play').onclick = () => go('loot');
$('range').onclick = () => go('range');
$('res').onclick = () => {
  A.init();
  resume();
};
window.__g = {
  EQ,
  TERRAINS,
  MANCHES,
  get plan() {
    return EQ.plan;
  },
  get rang() {
    return rang;
  },
  set rang(v) {
    rang = v;
  },
  nomRang,
  niveauBots,
  bougerRang,
  chercher,
  annulerRecherche,
  pret,
  prendreEq,
  rendreEq,
  conseil,
  ouvrirAchat,
  foe,
  auDrapeau,
  finManche,
  hisser,
  campDe,
  toutPreparer,
  nuit_,
  get FEUX() {
    return FEUX;
  },
  clarte,
  choisirHeure,
  get cur() {
    return cur;
  },
  batirVille,
  choisirCarte,
  fusees,
  viderFusees,
  cad,
  cadence,
  get echelle() {
    return echelle;
  },
  net,
  grain,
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
  get vendeurs() {
    return cur.vendeurs;
  },
  PRIX,
  gagner,
  acheter,
  get chez() {
    return chez;
  },
  get etal_() {
    return etal_;
  },
  MAIN,
  poserMain,
  orienter,
  PRISES,
  calage,
  refends,
  vs,
  vc,
  rig,
  semer,
  clearLoot,
  sousPieds: (x, y, z) => (castWorld(V(x, y, z), V(0, -1, 0), 4) ? y - hitR.t : H(x, z)),
  carnet,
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
  sun,
  scene,
  pan51,
  zoomR,
  TIR,
  hurt,
  MC,
  MV,
  MS,
  quality,
  couteau,
  LAMES,
  coupDeCouteau,
  cout_,
  COUPS,
  TENUE,
  modele,
  photo,
  get SV() {
    return SV;
  },
  lean,
  lun,
  axeLunette,
  vit,
  inven,
  get coll() {
    return coll;
  },
  set coll(v) {
    coll = v;
  },
  reunir,
  recolter,
  tirerSkin,
  ouvrirCaisse,
  copeaux,
  restantes,
  CAISSES,
  porter,
  porte_de,
  fabriquer,
  frapper,
  preparerArme,
  doigts,
  tact,
  tickVitrine,
  dessinerVitrine,
  recevoirColl,
  MOTIFS,
  vetir,
  peindre,
  armePeinte,
  castWorld,
  hitR,
  traces: [holes, stain, scorch],
  bullet,
  useMap,
  MA,
  get blds() {
    return blds;
  },
  H,
  blk,
  acces,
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
  get portes() {
    return portes;
  },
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
for (const f of ['600 15px Jost', '15px Gasoek']) document.fonts && document.fonts.load(f).catch(() => {});
// l'autre langue : on s'en souvient, et l'on y retrouve la partie de ses amis
$('langue').onclick = e => {
  const a = e.currentTarget;
  memoire('ldr-langue', a.hreflang);
  a.hash = net.etat === 'salle' ? net.code : '';
};
useMap(MC);
nav();
tactile(isT);
loadSurv();
choisirCarte(cfg.ville);
choix('out', () => A.init());
$('essai').onclick = () => {
  A.init();
  if (A.c) A.essai(n => (n ? ($('outi').textContent = `${A.mode === '5.1' ? 'Enceinte' : 'Direction'} : ${n}`) : A.info()));
};
document.addEventListener('visibilitychange', () => {
  if (A.c && A.c.state !== 'closed') document.hidden ? A.c.suspend() : A.c.resume();
});
compterVisite();
requestAnimationFrame(loop);
