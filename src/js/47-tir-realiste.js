/* ---------- tir réaliste : réglages par arme et état ---------- */
// rk : force du recul sur l'arme ; cam : part ressentie par la caméra ; w : poids (lenteur, inertie) ; mo : précision mécanique en degrés ; z : distance de réglage
// sp : perte de contrôle en rafale (1 = normale)
// k, d : raideur et frein du ressort (sec ou mou) ; lat : dérive latérale ; q : force des premières balles ; cr : gain accroupi
const RL = [
  {rk: 0.38, cam: 0.3, w: 1, mo: 0.03, z: 60, k: 165, d: 16, lat: 0.32, q: [1.4, 1.2, 1, 0.85, 0.72], cr: 0.78}, // MR-7 : précis, facile à tenir
  {rk: 1.7, cam: 1, w: 1.5, mo: 0.012, z: 100, k: 110, d: 13, lat: 0.3, q: [1], cr: 0.7}, // L-90 : un coup, une bourrade
  {rk: 1.05, cam: 0.3, w: 0.5, mo: 0.12, z: 25, k: 240, d: 20, lat: 0.35, q: [1], cr: 0.9}, // P-11 : nerveux, revient vite
  {rk: 1.75, cam: 0.45, w: 1.15, mo: 1.35, z: 25, k: 115, d: 13, lat: 0.3, q: [1], cr: 0.8}, // T-12 : lourd, il pousse
  {rk: 0.27, cam: 0.24, w: 0.68, mo: 0.09, z: 40, k: 250, d: 15, lat: 0.85, q: [1.1, 1.1, 1, 0.95, 0.9], cr: 0.85, sp: 0.75}, // K-5 : léger, il tremble de côté
  {rk: 0.42, cam: 0.36, w: 1.15, mo: 0.06, z: 60, k: 118, d: 12, lat: 0.58, q: [1.2, 1.3, 1.2, 1.05, 0.95], cr: 0.8, sp: 1.3}, // KR-762 : brutal, il part en biais
  {rk: 0.5, cam: 0.34, w: 2, mo: 0.08, z: 60, k: 100, d: 17, lat: 0.3, q: [1.7, 1.4, 1.1, 0.8, 0.42], cr: 0.45, sp: 0.45}, // LX-8 : lente à mettre en ligne, puis stable
  {rk: 1.15, cam: 0.8, w: 1.25, mo: 0.018, z: 100, k: 175, d: 18, lat: 0.25, q: [1, 1.1, 1.2, 1.25, 1.3], cr: 0.7}, // DM-4 : tirs posés
  {rk: 0.2, cam: 0.18, w: 0.85, mo: 0.05, z: 40, k: 210, d: 21, lat: 0.2, q: [1.1, 1, 0.95, 0.9, 0.85], cr: 0.8, sp: 0.6}, // VS-9 : douce, feutrée
  {rk: 2.7, cam: 0.5, w: 0.6, mo: 0.05, z: 25, k: 88, d: 11, lat: 0.3, q: [1], cr: 0.9}, // R-44 : se cabre, revient lentement
  {rk: 3, cam: 0.75, w: 0.7, mo: 2.5, z: 15, k: 92, d: 11, lat: 0.5, q: [1], cr: 0.85}, // C-2 : tout ou rien
  {rk: 0.4, cam: 0.32, w: 0.92, mo: 0.032, z: 60, k: 190, d: 17, lat: 0.24, q: [1, 0.9, 0.8], cr: 0.78, sp: 0.55}, // BP-5 : trois balles groupées, puis une pause
  {rk: 0.27, cam: 0.28, w: 0.48, mo: 0.2, z: 20, k: 225, d: 13, lat: 0.85, q: [1, 1.1, 1.15, 1.15, 1.1], cr: 0.9, sp: 1.15}, // V-10 : un jet de balles, intenable de loin
  {rk: 1.3, cam: 0.62, w: 0.95, mo: 0.03, z: 60, k: 135, d: 15, lat: 0.2, q: [1], cr: 0.78}, // W-94 : sec et précis, un coup à la fois
  {rk: 2.4, cam: 1.4, w: 2.4, mo: 0.008, z: 100, k: 80, d: 12, lat: 0.35, q: [1], cr: 0.5}, // H-50 : un coup de canon, à tirer couché
  {rk: 1.25, cam: 0.42, w: 1.3, mo: 1.75, z: 20, k: 128, d: 13, lat: 0.45, q: [1, 1.15, 1.3, 1.4], cr: 0.8}, // S-12 : dix cartouches d'affilée, il grimpe
  {rk: 1.95, cam: 0.42, w: 0.62, mo: 0.06, z: 25, k: 130, d: 13, lat: 0.4, q: [1], cr: 0.9} // D-50 : lourd dans la main, il claque
];
// difficulté du tir réaliste, tout se règle ici
// recul : force ; retour : vitesse de remise en ligne ; derive : part latérale ; camera : part du recul à corriger à la main
// serie, hasard : perte de contrôle à partir de la 3e balle d'une rafale (les deux premières restent précises)
// pose : ampleur du flottement au début de la visée ; calme : vitesse à laquelle il se dissipe ; souffle : balancement de base
// pas : gêne en marchant ; inertie : retard sur le regard ; fatigue : bras qui tremblent après une longue visée
// paral : décalage entre l'œil et l'arme, donc entre le cran et le guidon
// zoom : grossissement restant sur les viseurs sans lunette ; esquive : réaction des ennemis visés ; aide : aide à la visée manette
const TIRS = [
  {
    recul: 1.1,
    retour: 0.8,
    derive: 1.1,
    camera: 1.1,
    serie: 0.1,
    hasard: 0.2,
    pose: 9,
    calme: 0.9,
    souffle: 0.6,
    pas: 1.2,
    inertie: 1,
    fatigue: 0.4,
    zoom: 0.9,
    esquive: 0,
    aide: 0.5,
    paral: 0.6
  },
  {
    recul: 1.25,
    retour: 0.68,
    derive: 1.2,
    camera: 1.3,
    serie: 0.25,
    hasard: 0.48,
    pose: 16,
    calme: 0.72,
    souffle: 0.65,
    pas: 1.4,
    inertie: 1.1,
    fatigue: 0.8,
    zoom: 0.65,
    esquive: 0.5,
    aide: 0.3,
    paral: 0.85
  },
  {
    recul: 1.35,
    retour: 0.68,
    derive: 1.3,
    camera: 1.35,
    serie: 0.45,
    hasard: 1.05,
    pose: 26,
    calme: 0.6,
    souffle: 0.7,
    pas: 1.6,
    inertie: 1.25,
    fatigue: 1.2,
    zoom: 0.4,
    esquive: 1,
    aide: 0.12,
    paral: 1
  },
  {
    recul: 1.55,
    retour: 0.52,
    derive: 1.45,
    camera: 1.75,
    serie: 0.7,
    hasard: 1.45,
    pose: 36,
    calme: 0.48,
    souffle: 0.95,
    pas: 2,
    inertie: 1.45,
    fatigue: 1.8,
    zoom: 0.2,
    esquive: 1.3,
    aide: 0,
    paral: 1.3
  }
];
let TIR = TIRS[clamp(cfg.dif | 0, 0, 3)];
// un viseur sans lunette ne grossit presque pas
const zoomR = w => (cfg.real && !w.scope && !w.fixe ? 1 + (w.zoom - 1) * TIR.zoom : w.zoom);
// poids de l'arme en main, valable dans les deux modes de tir
const heft = () => (RL[me.wi] || {w: 0.4}).w;
const gun = {
  po: 1,
  ser: 0,
  arm: 1,
  x: new Sp(150, 14.5),
  y: new Sp(130, 13),
  lx: new Sp(95, 11.5),
  ly: new Sp(95, 11.5),
  col: 0,
  hd: 0,
  heat: 0,
  ws: 0,
  sta: 1,
  mc: 0,
  ic: 0,
  sx: 0,
  sy: 0,
  br: 1
};
const real = () => cfg.real && !w_().melee;
// ce que l'œil ressent du départ grandit avec le grossissement : ×1 sans lunette, ×1,4 à ×3,6, ×1,75 à ×6
const loupe = w => 1 + (w.scope || w.fixe ? 0.15 : 0.3) * (w.zoom - 1) * ss(me.ads);
// appui : un bipied posé, accroupi ou allongé
const appui = (w, a, b) => (w.mo.bip && me.cr ? (me.co ? a : b) : 1);
function kick(w) {
  const r = RL[me.wi],
    gr = smooth(1, 4.2, gun.ser) * (r.sp || 1) * (me.co ? 0.4 : me.cr ? 0.7 : 1);
  gun.ser = min(9, gun.ser + 1);
  gun.po = min(1, gun.po + 0.05 + 0.16 * gr);
  // passé deux balles, l'épaule ne suit plus : écarts trop rapides pour être corrigés
  const ap = appui(w, 0.42, 0.66),
    fv = w.mo.v * ap,
    fl = w.mo.l * ap;
  gun.x.v += sr() * TIR.hasard * gr * 0.75 * fv;
  gun.y.v += sr() * TIR.hasard * gr * fl;
  if (w.scope) {
    me.tp += rnd(0.4, 1) * TIR.hasard * gr * 0.055;
    me.ty += sr() * TIR.hasard * gr * 0.05;
  }
  const q =
    (1 + TIR.serie * gr) *
    TIR.recul *
    r.q[min(me.n, r.q.length - 1)] *
    (me.co ? r.cr * 0.7 : me.cr ? r.cr : 1) *
    (me.ads < 0.5 ? 1.2 : 1) *
    (1 - 0.12 * me.rar[me.wi]) *
    (1 + (1 - gun.sta) * 0.25);
  // dérive latérale : elle change de côté sans prévenir, impossible à apprendre par cœur
  gun.hd = clamp(gun.hd * 0.8 + sr() * 0.75, -1, 1);
  gun.x.v += r.rk * q * rnd(0.88, 1.12) * fv;
  gun.y.v += r.rk * q * r.lat * TIR.derive * gun.hd * fl;
  const lz = loupe(w),
    c = ((w.rec(me.n)[0] * r.cam * deg * q * TIR.camera) / TIR.recul) * lz * fv;
  me.tp += c;
  me.ty += c * 0.35 * gun.hd;
  me.pitch = min(1.5, me.pitch + c * 0.42);
  me.yaw -= c * 0.2 * gun.hd; // cette part ne revient pas toute seule
  sp.z.v += w.kz * 34 * rnd(0.9, 1.1);
  sp.rz.v += (gun.hd * 0.8 + sr() * 0.5) * w.kr * 20;
  sp.cz.v += gun.hd * w.shk * 1.7 * lz;
  if (w.scope && me.ads > 0.8) sp.cz.v += (random() < 0.5 ? -1 : 1) * w.shk * 1.1 * lz;
  me.trauma = min(1, max(me.trauma, (w.shk * 0.8 + 0.05) * lerp(1, lz, 0.75)));
  gun.heat = min(1.6, gun.heat + (w.auto ? 0.13 : 0.3));
}
function gunTick(dt, w, v, ad, ix, iy) {
  const r = RL[me.wi] || RL[2];
  const sp_ = me.spr > 0.5 && v > 3;
  gun.sta = clamp(gun.sta + (sp_ ? -0.11 : 0.16) * dt, 0, 1);
  if (me.since > 0.11) gun.ser = max(0, gun.ser - dt * 3.4);
  // viser fatigue les bras, baisser l'arme les repose
  gun.arm = clamp(
    gun.arm + (ad > 0.6 && !me.co ? -dt * (0.07 + 0.045 * r.w) * (me.cr ? 0.5 : 1) * (abs(lean.x) > 0.12 ? 0.6 : 1) : dt * 0.34),
    0,
    1
  );
  const fa = 1 + TIR.fatigue * 2.4 * (1 - gun.arm) ** 2.2;
  const hold = ad > 0.6 && key.ShiftLeft && me.breath > 0 && !w.scope;
  if (!w.scope) me.breath = clamp(me.breath + (hold ? -0.25 : 0.2) * dt, 0, 1);
  gun.br = damp(gun.br, hold ? 0.18 : 1, 5, dt);
  // l'arme flotte après l'épaulé, un pas, un coup de souris ou un tir, puis se pose
  const lk = hypot(ix, iy) > 22;
  if (ad < 0.95 || v > 0.6) gun.po = min(1, gun.po + dt * 3);
  else if (lk && gun.po < 0.5) gun.po = min(0.5, gun.po + dt * 2);
  else
    gun.po = max(
      0,
      gun.po - (dt * TIR.calme * (me.co ? 2.6 : me.cr ? 1.6 : 1) * (key.ShiftLeft && me.breath > 0 ? 1.5 : 1)) / (0.45 + 0.55 * r.w)
    );
  // très ample au début, puis de plus en plus fin
  const fl = TIR.pose * gun.po ** 1.6 * lerp(0.15, 1, ad);
  const a =
    (1 + fl) *
      fa *
      TIR.souffle *
      (0.0025 + 0.0085 * (1 - gun.sta) + me.sup * 0.005 + (100 - me.hp) * 0.00004) *
      gun.br *
      (me.co ? 0.3 : me.cr ? 0.6 : 1) *
      appui(w, 0.3, 0.5) *
      lerp(2.3 * w.mo.j, 1, ad) *
      (0.7 + 0.3 * r.w) +
    min(v, 5) * 0.0014 * TIR.pas * w.mo.m * lerp(w.mo.j, 1, ad);
  gun.ws += dt * (1 + (1 - gun.sta) * 1.2 + gun.po * lerp(0.2, 1.1, ad));
  const t = gun.ws;
  gun.sx = (sin(t * 1.13) + 0.45 * sin(t * 2.7 + 1) + 0.2 * sin(t * 5.3)) * a;
  gun.sy =
    (sin(t * 1.71 + 0.6) + 0.4 * sin(t * 3.3) + 0.15 * sin(t * 6.1 + 2)) * a * 0.85 +
    sin(me.bob * 2) * 0.0026 * TIR.pas * min(1, v / 3) * lerp(1, 0.8, ad);
  gun.sx += sin(me.bob) * 0.0042 * TIR.pas * min(1, v / 3) * lerp(1, 0.75, ad);
  // inertie : l'arme arrive après le regard et le dépasse un peu
  gun.lx.up(dt, -ix * 0.0028 * TIR.inertie * r.w * lerp(1, 0.62, ad));
  gun.ly.up(dt, -iy * 0.0024 * TIR.inertie * r.w * lerp(1, 0.62, ad));
  {
    const k = TIR.retour,
      d = sqrt(k);
    gun.x.k = r.k * k;
    gun.x.d = r.d * d;
    gun.y.k = r.k * 0.87 * k;
    gun.y.d = r.d * 0.9 * d;
  }
  gun.x.up(dt);
  gun.y.up(dt);
  // canon contre un mur
  const L = 0.38 - w.g.mz.z * 0.85,
    d = _v.set(0, 0, -1).transformDirection(cam.matrixWorld),
    h = castWorld(cam.position, d, L) ? clamp((L - hitR.t) / (L * 0.55), 0, 1) : 0;
  gun.col = damp(gun.col, h, h > gun.col ? 16 : 9, dt);
  // plafond au-dessus ? le son change

  // fumée qui s'échappe du canon après une rafale
  gun.heat = max(0, gun.heat - dt * 0.42);
  if (gun.heat > 0.25 && me.since > 0.09 && me.since < 1.8 && !$('scope').hidden === false && random() < gun.heat * dt * 34) {
    const p = vm2w(w.g.mz.clone().applyMatrix4(w.g.matrixWorld));
    smoke.add(
      p,
      sr() * 0.12,
      rnd(0.25, 0.5),
      sr() * 0.12,
      rnd(0.7, 1.3),
      0.018,
      rnd(0.1, 0.2),
      [0.86, 0.85, 0.83],
      0.2 * min(1, gun.heat),
      -0.15,
      1.2
    );
  }
  gun.mc = max(0, gun.mc - dt);
}
// parallaxe : l'œil n'est jamais exactement derrière l'arme. Le cran, tout près, se décale plus que le guidon, et le guidon plus que la cible.
// Ce n'est qu'un glissement : la direction du canon ne change pas, la balle part toujours où il pointe et le point rouge reste juste.
const oeil = {x: new Sp(95, 11), y: new Sp(95, 11.5)};
function parallaxe(dt, w, v, ad, ix, iy, rl) {
  const r = RL[me.wi] || RL[2],
    q = TIR.paral * w.mo.par * (rl ? 1 : 0.55) * (w.pis ? 1.5 : 1),
    po = rl ? gun.po ** 1.4 : 0,
    br = (rl ? gun.br : 1) * (me.co ? 0.35 : me.cr ? 0.6 : 1) * (w.scope && key.ShiftLeft && me.breath > 0 ? 0.25 : 1),
    a = (0.0011 + 0.0076 * po + me.sup * 0.0015) * br,
    p = min(1, v / 3),
    W_ = 0.75 + 0.25 * r.w;
  oeil.x.up(
    dt,
    clamp(
      ((sin(tm * 0.83 + 1.3) + 0.5 * sin(tm * 1.97 + 0.4)) * a - ix * 0.00046 * W_ + sin(me.bob + 0.6) * 0.0036 * p) * q,
      -0.0125,
      0.0125
    )
  );
  oeil.y.up(
    dt,
    clamp(
      ((sin(tm * 1.09 + 2.2) + 0.5 * sin(tm * 2.31)) * a * 0.8 + iy * 0.0004 * W_ - abs(cos(me.bob + 0.4)) * 0.003 * p - sp.dip.x * 0.03) *
        q,
      -0.0095,
      0.0095
    )
  );
  if (ad < 0.05) oeil.x.x = oeil.y.x = oeil.x.v = oeil.y.v = 0;
}
// le départ du coup chasse l'arme de l'axe de l'œil
function parKick() {
  const r = RL[me.wi] || RL[2],
    q = TIR.paral * (cfg.real ? 1 : 0.5) * min(1.6, 0.35 + r.rk * 0.5);
  oeil.y.v += rnd(0.07, 0.11) * q;
  oeil.x.v += sr() * 0.075 * q;
}
function magCheck() {
  if (!real() || me.rel || me.sw || me.dead || gun.mc > 0) return;
  gun.mc = 2.1;
  A.click(1100, 0.3, 0.05);
}
function magText() {
  const w = w_(),
    a = me.am[me.wi],
    q = a.m / w.mag,
    m = jeu.stand ? '' : a.r ? `, ${Math.ceil(a.r / w.mag)} en réserve` : ', plus de réserve';
  return `Chargeur ${q >= 0.97 ? 'plein' : q > 0.7 ? 'presque plein' : q > 0.5 ? 'à plus de la moitié' : q > 0.25 ? 'à moins de la moitié' : a.m ? 'presque vide' : 'vide'}${m}`;
}
