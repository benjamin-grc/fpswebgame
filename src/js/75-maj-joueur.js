/* ---------- mise à jour du joueur ---------- */
function look(dx, dy) {
  const z = lerp(1, 1 / lerp(1, zoomR(w_()), ss(me.ads)), 0.92),
    s = 0.0021 * cfg.sens * z;
  const x = -dx * s;
  let y = -dy * s;
  me.yaw += x;
  // compenser le recul à la souris annule le retour automatique
  if (y < 0 && me.tp > 0) {
    const u = min(me.tp, -y);
    me.tp -= u;
    me.rp -= u;
    me.pitch += y + u;
  } else me.pitch += y;
  me.pitch = clamp(me.pitch, -1.5, 1.5);
  inp.mx += dx * z;
  inp.my += dy * z;
}
// un écran debout est étroit : on ouvre la vue, et l'arme se fait plus petite
const champ = () => (cam.aspect < 1 ? max(cfg.fov, (2 * Math.atan(0.47 / cam.aspect)) / deg) : cfg.fov),
  etroit = () => (cam.aspect < 1 ? 1 / sqrt(cam.aspect) : 1);
function upMe(dt) {
  const w = w_(),
    g = w.g,
    rl = real();
  if (me.dead) {
    me.dt -= dt;
    rig.visible = false;
    if (jeu.equipe && suivre_(dt)) {
      me.ads = lun.al = 0;
      montre($('cross'), false);
      cam.fov = damp(cam.fov, champ(), 14, dt);
      cam.updateProjectionMatrix();
      return;
    }
    me.dy = min(1, me.dy + dt * 2.2);
    $('dtx').textContent = jeu.butin && !jeu.multi ? me.by : `${me.by}. Retour dans ${max(1, Math.ceil(me.dt))} s`;
    cam.position.set(me.p.x, me.p.y + lerp(1.6, 0.3, ss(me.dy)), me.p.z);
    cam.rotation.set(me.pitch * 0.5, me.yaw, ss(me.dy) * 0.9);
    // on lâche l'arme : la vue reprend sa largeur, sinon on resterait l'œil au viseur jusqu'au retour
    me.ads = lun.al = 0;
    montre($('cross'), false);
    cam.fov = damp(cam.fov, champ(), 14, dt);
    cam.updateProjectionMatrix();
    if (me.dt <= 0 && !jeu.equipe) jeu.butin && !jeu.multi ? endLoot(me.rank === 1) : spawnMe();
    return;
  }
  rig.visible = true;
  me.lastHit += dt;
  if (!jeu.butin && me.lastHit > 5 && me.hp < 100) me.hp = min(100, me.hp + 22 * dt);
  me.sup = max(0, me.sup - dt * 0.55);
  let fx = (key.droite ? 1 : 0) - (key.gauche ? 1 : 0) + (inp.jx || 0),
    fz = (key.avance ? 1 : 0) - (key.recule ? 1 : 0) + (inp.jy || 0);
  const l = hypot(fx, fz);
  if (l > 1) {
    fx /= l;
    fz /= l;
  }
  const wantF = inp.fire || inp.q > 0,
    sprint = (key.sprint || (isT && inp.jy > 0.92)) && fz > 0.5 && !inp.ads && !wantF && !me.cr && me.ads < 0.2;
  me.spr = damp(me.spr || 0, sprint && !me.rel ? 1 : 0, sprint ? 9 : 16, dt);
  if (me.sl > 0) me.sl -= dt;
  const mv =
    (me.sl > 0 ? 8 * max(0.3, me.sl / 0.7) : me.co ? (inp.ads ? 0.6 : 1.25) : me.cr ? 2.3 : sprint ? 7 : inp.ads ? 2.9 : 4.8) *
    (1.13 - 0.13 * heft()) *
    (w.vite || 1) *
    (me.p.y < cur.eau - 0.35 && cur.lac(me.p.x, me.p.z) < 1 ? 0.5 : cur.ble(me.p.x, me.p.z) > 0.5 && me.p.y < 9 ? 0.86 : 1);
  const cy_ = cos(me.yaw),
    sy = sin(me.yaw),
    tx = (cy_ * fx - sy * fz) * mv,
    tz = (-sy * fx - cy_ * fz) * mv,
    // sur la glace, on part et l'on s'arrête en glissant
    ac = me.sl > 0 ? 2 : !me.ground ? 2.2 : surGlace(me.p) ? 2.6 : l > 0 ? 12 : 14;
  me.vel.x = damp(me.vel.x, tx, ac, dt);
  me.vel.z = damp(me.vel.z, tz, ac, dt);
  me.p.x += me.vel.x * dt;
  me.p.z += me.vel.z * dt;
  if (me.ground && key.jump) {
    me.vy = 5.6;
    me.ground = false;
    key.jump = 0;
    me.cr = false;
    sp.dip.v += 0.5;
    A.foot(0.2);
  }
  key.jump = 0;
  me.vy -= 15.5 * dt;
  me.p.y += me.vy * dt;
  const gd = move(me, 0.34, me.h + 0.12);
  if (me.p.y <= gd + (me.ground && me.vy <= 0 ? 0.28 : 0)) {
    if (!me.ground) {
      const f = -me.vy;
      sp.dip.v -= min(2.6, f * 0.24);
      sp.cz.v += sr() * f * 0.06;
      A.foot(min(0.8, f * 0.08));
      if (f > 13) hurt(me, (f - 13) * 11, me, me.p);
    }
    // une marche : le corps y est tout de suite, le regard y glisse
    const mch = gd - me.p.y;
    if (me.ground && abs(mch) > 0.1 && abs(mch) < 0.4) {
      me.mar = clamp((me.mar || 0) - mch, -0.5, 0.5);
      me.p.y = gd;
    } else me.p.y = mch > 0 ? damp(me.p.y, gd, 26, dt) : gd;
    if (gd - me.p.y > 0.6) me.p.y = gd;
    me.vy = 0;
    me.ground = true;
  } else me.ground = false;
  me.mar = damp(me.mar || 0, 0, 15, dt);
  me.h = damp(me.h, me.co ? 0.4 : me.sl > 0 ? 0.85 : me.cr ? 1.12 : 1.68, me.co || me.cT > 0 ? 7.5 : 11, dt);
  const v = hypot(me.vel.x, me.vel.z);
  const ob = me.bob;
  if (me.ground && !(me.sl > 0)) me.bob += v * dt * (me.co ? 3.2 : sprint ? 1.42 : 1.65);
  if (floor(ob / PI) !== floor(me.bob / PI) && v > 1 && me.ground) {
    me.co ? (A.foot(0.05), frotte(0.13)) : A.foot(sprint ? 0.34 : me.cr ? 0.09 : 0.2);
    empreinte(me.p, me.yaw, floor(me.bob / PI) % 2 ? 1 : -1);
  }
  const mvk = me.ground && !(me.sl > 0) ? (me.co ? min(0.6, v / 1.9) : min(1, v / 6)) : 0;
  rampe(dt, v, wantF);
  /* visée */
  const canA =
    inp.ads &&
    !(rl && (gun.col > 0.45 || gun.mc > 0.9)) &&
    !w.melee &&
    !(me.heal > 0) &&
    !me.rel &&
    !me.sw &&
    !(me.cT > 0) &&
    !(me.gt > 0) &&
    !(w.bolt && !w.pump && me.bc > 0.12 && me.bc < 0.95);
  me.ads = clamp(me.ads + ((canA ? 1 : -1) * dt) / (w.ads * (rl ? 1.25 + 0.35 * RL[me.wi].w : 1)), 0, 1);
  const ad = ss(me.ads);
  /* tir */
  me.cd -= dt;
  me.since += dt;
  inp.q -= dt;
  me.gt = max(0, (me.gt || 0) - dt);
  const au = w.auto && !me.semi,
    raf = w.raf && !me.semi ? w.raf : 0;
  if (me.rel || me.sw) me.raf = 0;
  if (
    (w.melee ? inp.fire || inp.q > 0 : au ? inp.fire : inp.q > 0 || me.raf > 0) &&
    !me.rel &&
    !me.sw &&
    !me.gt &&
    !(me.cT > 0) &&
    me.cw < 0.3 &&
    !(rl && (gun.col > 0.6 || gun.mc > 0.9)) &&
    !(me.heal > 0) &&
    me.spr < 0.35
  ) {
    if (me.cd < -0.03) me.cd = 0;
    let n = 0;
    while (me.cd <= 0 && n++ < 3) {
      inp.q = 0;
      if (me.am[me.wi].m <= 0) {
        if (me.cd <= 0) shoot();
        me.raf = 0;
        break;
      }
      shoot();
      // rafale limitée : les balles suivantes partent toutes seules, puis l'arme marque une pause
      if (raf) {
        me.raf = (me.raf > 0 ? me.raf : raf) - 1;
        if (!me.raf) me.cd += 0.19;
      } else if (!au) break;
    }
  } else if (me.cd < 0) me.cd = max(me.cd, -0.1);
  if (me.since > 0.16) me.n = 0;
  if (me.since > (w.bolt ? 0.12 : 0.085)) {
    const k = exp(-w.ret * dt);
    me.tp *= k;
    me.ty *= k;
  }
  me.rp = damp(me.rp, me.tp, 38, dt);
  me.ry = damp(me.ry, me.ty, 38, dt);
  /* culasse manuelle */
  if (w.bolt && !me.rel && !me.sw && me.cd > 0 && me.since < 1.25) {
    const o = me.bc || 0;
    me.bc = clamp(w.lev ? (me.since - 0.09) / 0.43 : w.pump ? (me.since - 0.14) / 0.52 : (me.since - 0.28) / 0.8, 0, 1);
    if (o < 0.2 && me.bc >= 0.2) {
      A.click(1700, 0.5, 0.05);
      eject(w);
    }
    if (o < 0.68 && me.bc >= 0.68) A.click(1200, 0.55, 0.05);
  } else me.bc = 0;
  const rP = recharger(dt, w);
  if (me.jT > 0 && (me.jT += dt) > me.jD) me.jT = 0;
  if (me.sw) {
    const o = me.sw;
    me.sw = max(0, me.sw - dt * (me.swT || 1));
    if (o > 0.21 && me.sw <= 0.21) {
      me.wi = me.sn;
      me.cd = 0;
      me.n = 0;
      me.bc = 0;
      A.click(1600, 0.3, 0.04);
      hud();
    }
  }
  /* caméra */
  const zz = lerp(1, zoomR(w), ad),
    bf = (2 * Math.atan(tan(((champ() + me.spr * 5) * deg) / 2) / (w.scope ? lerp(1, 1.12, ad) : zz))) / deg;
  me.punch = damp(me.punch || 0, 0, 16, dt);
  cam.fov = bf * (1 - me.punch * 0.012 - slo.a * slo.i * 0.09);
  cam.updateProjectionMatrix();
  vc.fov = (2 * Math.atan(tan(26 * deg) * etroit())) / deg;
  vc.updateProjectionMatrix();
  me.trauma = max(0, me.trauma - dt * 2.1);
  const tq = me.trauma ** 2,
    nz = s => (vn(tm * 26 + s, s * 3.7) - 0.5) * 2,
    sk = tq / zz ** 0.28;
  let sx = 0,
    sy2 = 0;
  if (w.scope && ad > 0.5) {
    const hb = key.sprint && me.breath > 0;
    me.breath = clamp(me.breath + (hb ? -0.28 : 0.2) * dt, 0, 1);
    me.br = damp(me.br ?? 1, hb ? 0.08 : 1, 6, dt);
    const q =
      (me.co ? 0.25 : me.cr ? 0.55 : 1) *
      w.osc *
      me.br *
      (1 + v * 0.8) *
      (1 + me.sup) *
      (rl ? (1 + TIR.pose * 0.36 * gun.po ** 1.6) * (1 + TIR.fatigue * 2.4 * (1 - gun.arm) ** 2.2) : 1);
    sx = sin(tm * 0.9) * 0.0042 * q + sin(tm * 2.1) * 0.0013 * q;
    sy2 = sin(tm * 1.7) * 0.0034 * q;
  }
  const bA = mvk * lerp(1, 0.18, ad),
    bx_ = sin(me.bob) * 0.028 * bA * (1 + me.spr * 0.5),
    by = -abs(cos(me.bob)) * 0.04 * bA * (1 + me.spr * 0.4);
  sp.dip.up(dt);
  sp.cz.up(dt);
  sp.lean.up(dt, -fx * 0.012 * (1 - ad * 0.6) + (me.sl > 0 ? 0.07 : 0));
  leanTick(dt, v);
  const lx_ = bx_ + lean.x;
  cam.position.set(me.p.x + cy_ * lx_, me.p.y + me.h + me.mar + by + sp.dip.x + lean.y - abs(lean.x) * 0.13, me.p.z - sy * lx_);
  cam.rotation.set(
    me.pitch + me.rp + nz(1) * 0.035 * sk + sy2,
    me.yaw + me.ry + nz(7) * 0.035 * sk + sx,
    nz(13) * 0.05 * sk + sp.cz.x * 0.09 - lean.x * 0.24 + sp.lean.x + sin(me.bob) * (me.co ? 0.03 : 0.004) * bA
  );
  cam.updateMatrixWorld(true);
  /* arme à l'écran */
  for (const q of W) q.g.visible = q === w;
  if (w.bip) w.bip.rotation.x = damp(w.bip.rotation.x, w.mo.bip && me.cr && ad > 0.2 ? -1.45 : 0, 9, dt);
  const rd = (dt / slo.f) * 60 + 0.01,
    ix = clamp(inp.mx / rd, -40, 40),
    iy = clamp(inp.my / rd, -40, 40);
  inp.mx = inp.my = 0;
  sp.sx.up(dt, rl ? 0 : -ix * 0.0032 * lerp(1, 0.22, ad));
  sp.sy.up(dt, rl ? 0 : iy * 0.0028 * lerp(1, 0.22, ad));
  sp.z.up(dt);
  sp.rx.up(dt);
  sp.ry.up(dt);
  sp.rz.up(dt);
  const S1 = ss(me.spr),
    // changer d'arme : l'une plonge, l'autre monte d'un trait et se pose en dépassant un peu
    sU = me.sw ? clamp(1 - me.sw / 0.42, 0, 1) : 1,
    s0 = sU < 0.5 ? (sU / 0.5) ** 1.7 : 0,
    s1 = sU >= 0.5 && sU < 1 ? 1 - retourSouple((sU - 0.5) / 0.5) : 0,
    gt = me.gt > 0 ? sin((1 - me.gt / 0.55) * PI) : 0,
    hl = (me.hv = damp(me.hv, me.heal > 0 ? 1.5 : me.cT > 0 ? 0.55 : 0, 10, dt));
  // le geste en cours : recharger, manœuvrer le verrou, ou regarder son chargeur
  let ges = rP ? me.ges : null,
    P = rP;
  if (!ges && w.bolt && !w.pump && me.bc > 0) {
    ges = VERROU;
    P = me.bc;
  } else if (!ges && gun.mc > 0) {
    ges = w.g.prise ? VERIF : VERIF_SEC;
    P = 1 - gun.mc / 2.1;
  }
  if (w.melee) [ges, P] = gesteCouteau(dt);
  else poserCouteau();
  const joue = (piste, n) => (ges && ges[piste] ? courbe(P, ges[piste]) : Array(n).fill(0)),
    rr = joue('arme', 6),
    ml = joue('mag', 5),
    [bar] = joue('bar', 1),
    [cap] = joue('cap', 1),
    [lvr] = joue('lvr', 1),
    [tour] = joue('tour', 1);
  let [bo] = joue('cul', 1),
    [lv] = joue('lev', 1);
  // vide, la culasse reste en arrière jusqu'à ce qu'on la lâche
  const vide = rP
    ? me.rE && P < (me.ges.armee ??= (me.ges.bruits.find(b => b[1] === 'culasse') || [0.6])[0] - (me.ges.cul ? 0.017 : 0))
    : me.am[me.wi].m === 0;
  if (vide && !w.rev && !w.lev && !w.brk && (w.pis || (rl && w.auto && !w.nh))) bo = max(bo, w.pis && w.make !== gVX ? 0.034 : 0.05);
  if (rl) gunTick(dt, w, v, ad, ix, iy);
  parallaxe(dt, w, v, ad, ix, iy);
  me.bt = max(0, me.bt - dt * (w.auto ? 22 : 15));
  bo = max(bo, sin(min(1, me.bt) * PI * 0.5) * (w.pis ? 0.038 : 0.05));
  // pompe ou levier entre deux tirs
  if (w.pump && me.bc > 0 && me.bc < 1) {
    const b = me.bc,
      q = courbe(b, w.lev ? POMPE_LEV : POMPE);
    if (w.lev) {
      lv = q[0];
      for (const [i, k] of [0, 0.012, 0.02, 0.16, 0.05, 0.1].entries()) rr[i] += k * lv;
    } else {
      bo = q[0] * 0.085;
      for (const [i, k] of [0, -0.008, 0.02, 0.035, -0.03, 0.11].entries()) rr[i] += k * q[0];
    }
  }
  w.lv = lv;
  if (w.lev) g.lev.rotation.x = lv * 1.05;
  if (w.rev) {
    // le chien, et le barillet qui avance d'un cran
    bo *= 0.22;
    g.cyl.rotation.z = damp(g.cyl.rotation.z, (me.shots * PI) / 3, 22, dt);
  }
  g.bolt.position.set(0, 0, bo);
  if (w.bolt && !w.pump) {
    // le verrou tourne autour de l'axe du canon
    const a = tour * 0.95;
    g.bolt.rotation.z = a;
    g.bolt.position.set(0.036 * sin(a), 0.036 * (1 - cos(a)), bo);
  }
  if (g.lvr) {
    g.lvr.position.z = lvr;
    g.lvr.rotation.z = w.g.claque ? clamp(lvr / 0.055, 0, 1) * 0.5 : 0;
  }
  if (g.cap) g.cap.rotation.x = cap;
  g.mag.position.set(w.M0.x + ml[0], w.M0.y + ml[1], w.M0.z + ml[2]);
  g.mag.rotation.set(ml[3], 0, ml[4]);
  if (w.brk) g.mag.rotation.x = -bar * 0.62;
  if (w.rev) {
    const a = bar * 1.5;
    g.mag.position.x -= 0.036 * sin(a);
    g.mag.position.y -= 0.03 * (1 - cos(a));
    g.mag.rotation.z = a;
  }
  const br1 = sin(tm * 1.5) * 0.0022 * (1 - ad * 0.85),
    bw = mvk * lerp(1, 0.07, ad),
    h = w.hip,
    // la course : l'arme se couche sur le côté et balance à chaque foulée
    foul = S1 * mvk,
    // l'œil collé à l'oculaire : les mouvements de l'arme y paraissent bien plus grands, on les retient
    pres = w.scope ? lerp(1, w.pis ? 0.7 : 0.42, ad) : 1;
  const px =
      lerp(h[0], 0, ad) +
      sin(me.bob) * lerp(0.011, 0.024, foul) * bw +
      sp.sx.x * 0.16 +
      oeil.x.x * ad * pres +
      rr[0] -
      0.045 * S1 +
      0.02 * s0 -
      0.03 * s1,
    pyy =
      lerp(h[1], -g.sy, ad) -
      abs(cos(me.bob)) * lerp(0.014, 0.026, foul) * bw +
      br1 +
      sp.sy.x * 0.14 +
      oeil.y.x * ad * pres +
      rr[1] -
      0.055 * S1 -
      0.33 * s0 -
      0.36 * s1 -
      hl * 0.3 -
      gt * 0.05 +
      sp.dip.x * 0.12 * (1 - ad) -
      me.vy * 0.0035 * (1 - ad) * (me.ground ? 0 : 1) -
      me.cw * (0.035 + abs(sin(me.bob)) * 0.014),
    pz = lerp(h[2], g.sz, ad) + (pres < 1 ? min(sp.z.x * pres, 0.026) : sp.z.x) + rr[2] + 0.03 * S1 + 0.05 * (s0 + s1);
  const co = rl ? gun.col : 0,
    rX = rl ? (gun.x.x + gun.sy + gun.ly.x) * pres : 0,
    rY = rl ? (gun.y.x + gun.sx + gun.lx.x) * pres : 0;
  // l'arme pivote autour de l'épaule, 28 cm derrière la poignée
  g.position.set(px - 0.28 * rY - 0.02 * co, pyy + 0.28 * rX - 0.05 * co, pz + 0.1 * co);
  const rx =
      rX +
      0.75 * co +
      sp.rx.x +
      rr[3] +
      sp.sy.x * 0.9 * (1 - ad * 0.7) -
      0.2 * S1 -
      0.8 * s0 -
      0.6 * s1 -
      hl * 0.7 +
      cos(me.bob * 2) * lerp(0.006, 0.03, foul) * bw,
    ry =
      rY +
      0.25 * co +
      sp.ry.x +
      rr[4] +
      sp.sx.x * 1.1 * (1 - ad * 0.7) +
      0.62 * S1 +
      sin(me.bob) * 0.045 * foul +
      0.15 * s0 +
      0.45 * s1 +
      me.cw * 0.42,
    rz =
      sp.rz.x * lerp(1, 0.45, ad) +
      rr[5] +
      sp.sx.x * 0.7 * (1 - ad * 0.6) +
      (1 - ad) * -0.03 +
      0.12 * S1 +
      sin(me.bob + 0.6) * 0.05 * foul +
      gt * 0.2 +
      0.3 * s0 -
      0.4 * s1 +
      sp.lean.x * 3 +
      me.cw * (0.3 + sin(me.bob) * 0.07);
  if (w.melee) tenirCouteau(g, rx, ry, rz, dt);
  else g.rotation.set(rx, ry, rz, 'YXZ');
  lun.al = w.scope ? smooth(0.5, 0.86, ad) : 0;
  if (lun.al) {
    // où est le verre devant l'œil : décentré, un croissant d'ombre en mange le bord
    const o = oculM.uniforms;
    _v.copy(w.ocu).applyEuler(g.rotation).add(g.position);
    lun.f = w.ocu.f / etroit();
    lun.zoom = w.zoom;
    lun.ex = -rY * 0.3 * ad;
    lun.ey = rX * 0.3 * ad;
    o.al.value = lun.al;
    o.re.value = reticule(w.at.vis);
    o.om.value
      .set(-_v.x, -_v.y)
      .multiplyScalar(0.55 / w.ocu.r)
      .clampLength(0, 0.6);
  }
  if (!ges && s1) {
    // la main gauche rejoint l'arme qui monte
    ges = MONTEE;
    P = (sU - 0.5) / 0.5;
  }
  placerMains(dt, w, ges, P);
  placerTenus(w, rP ? me.ges : null, P);
  if (me.fT > 0) {
    me.fT -= dt;
    if (me.fT <= 0) w.fl.visible = false;
  }
  flashL.intensity *= exp(-38 * dt);
  vflash.intensity *= exp(-38 * dt);
  vsun.position.copy(SUN).applyQuaternion(cam.quaternion.clone().invert()).multiplyScalar(5);
  laser(w, ad);
  /* affichage */
  // réticule : au couteau seulement ; une arme se vise
  const gap = 26 + v * 3,
    cr = $('cross'),
    i = cr.children;
  montre(cr, !rl);
  if (!rl) {
    styler(cr, 'opacity', centi((1 - ad * 1.6) * (1 - S1) * (me.rel ? 0 : 1)));
    const e = Math.round(gap * 2) / 2;
    styler(i[0], 'transform', `translateY(${-e - 9}px)`);
    styler(i[1], 'transform', `translateY(${e}px)`);
    styler(i[2], 'transform', `translateX(${-e - 9}px)`);
    styler(i[3], 'transform', `translateX(${e}px)`);
  }
  const mal = centi(clamp((100 - me.hp) / 110, 0, 0.9) + max(0, 0.35 - me.lastHit) * 0.8);
  montre($('hurt'), mal > 0);
  styler($('hurt'), 'opacity', mal);
  styler($('vig'), 'opacity', centi(0.55 + me.sup * 0.45 + (w.scope ? 0 : ad * 0.25)));
  styler($('hpb').firstChild, 'width', Math.ceil(me.hp) + '%');
  montre($('arb'), !!jeu.butin || me.ar > 0);
  styler($('arb').firstChild, 'width', Math.ceil(me.ar) + '%');
  habit_($('hpb'), me.hp < 35 ? 'bas' : '');
  {
    const p = posture();
    if (me.pI !== p) $('pos').className.baseVal = 'p' + (me.pI = p);
  }
  // sous l'oculaire, pour ne rien cacher de ce qu'on vise
  habit_($('tip'), lun.al > 0.5 && !w.pis ? 'bas' : '');
  astuce(
    (jeu.butin ? lootTip() : jeu.multi ? multiTip() : aideRoue()) ||
      (rl && gun.mc > 0 && gun.mc < 1.7
        ? magText()
        : me.rel || w.melee
          ? ''
          : rl && gun.arm < 0.35 && ad > 0.9
            ? 'Bras fatigués, baissez l’arme un instant'
            : rl && !w.scope
              ? ''
              : w.scope && ad > 0.86
                ? me.breath <= 0.02
                  ? 'À bout de souffle'
                  : K('sprint') + ' pour retenir le souffle'
                : '')
  );
}
