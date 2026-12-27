/* ---------- manette (DualSense et manettes standard) ---------- */
// on : dernière commande venue de la manette ; b : boutons de l'image précédente
const pad = {on: false, ok: false, b: [], sp: false, edge: 0, rep: 0, tg: null, ty: 0, tp: 0, chk: 0, gp: null};
const PB = {x: 0, o: 1, c: 2, t: 3, l1: 4, r1: 5, l2: 6, r2: 7, opt: 9, l3: 10, r3: 11, up: 12, dn: 13, lf: 14, rt: 15, sel: 8, tp: 17};
function K(k, p) {
  return pad.on ? p : k;
}
function rumble(s, w, ms) {
  if (!pad.on || !cfg.vib || !pad.gp) return;
  const v = pad.gp.vibrationActuator;
  if (v && v.playEffect)
    try {
      const p = v.playEffect('dual-rumble', {duration: ms, strongMagnitude: min(1, s), weakMagnitude: min(1, w)});
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
}
for (const [id, k] of [
  ['sReal', 'real'],
  ['sConf', 'conf'],
  ['sLean', 'lean'],
  ['sFps', 'fps'],
  ['sAide', 'aide'],
  ['sVib', 'vib']
]) {
  const e = $(id);
  e.checked = !!cfg[k];
  e.onchange = () => {
    cfg[k] = e.checked ? 1 : 0;
    try {
      localStorage.setItem('ldr', JSON.stringify(cfg));
    } catch (_) {}
  };
}
function padInfo(g) {
  const ok = !!g;
  if (ok !== pad.ok) {
    pad.ok = ok;
    $('pads').hidden = !ok;
    if (!ok) {
      pad.on = false;
      if (state === 'play') pause();
    }
  }
  if (ok)
    $('padn').textContent =
      g.mapping === 'standard'
        ? `Manette détectée${/dualsense|0ce6|0df2/i.test(g.id) ? ' : DualSense' : ''}. Cliquez une fois dans la page pour activer le son.`
        : 'Manette détectée, mais ce navigateur ne reconnaît pas ses boutons. Essayez avec Chrome ou Edge.';
}
const stick = (x, y, dz) => {
  const l = hypot(x, y);
  if (l < dz) return [0, 0, 0];
  const m = min(1, (l - dz) / (0.96 - dz));
  return [x / l, y / l, m];
};
/* aide à la visée : ralentit près d'une cible visible et suit une partie de son mouvement */
function assist(dt) {
  if (!cfg.aide || me.dead || w_().melee) {
    pad.tg = null;
    return 1;
  }
  const o = cam.position,
    vy = me.yaw + me.ry,
    vp = me.pitch + me.rp;
  let best = null,
    bs = 1;
  for (const e of bots) {
    if (e.dead || e.off || !foe(e, me)) continue;
    const dx = e.p.x - o.x,
      dz = e.p.z - o.z,
      d = hypot(dx, dz);
    if (d > 90 || d < 1.2) continue;
    const ty = atan2(-dx, -dz),
      tp = atan2(e.p.y + (e.cr ? 0.85 : 1.2) - o.y, d),
      a = atan2(sin(ty - vy), cos(ty - vy)),
      b = tp - vp,
      cone = max(1.1 * deg * lerp(1, 0.5, me.ads), 0.95 / d),
      s = hypot(a, b * 0.75) / cone;
    if (s < bs) {
      bs = s;
      best = {e, ty, tp};
    }
  }
  if (best && (best.e !== pad.tg || (pad.chk -= dt) < 0)) {
    pad.chk = 0.12;
    if (!los(o.clone(), V(best.e.p.x, best.e.p.y + 1.25 * (best.e.cr ? 0.75 : 1), best.e.p.z))) best = null;
  }
  if (!best) {
    pad.tg = null;
    return 1;
  }
  if (pad.tg === best.e && (me.ads > 0.3 || inp.fire) && (pad.act || hypot(me.vel.x, me.vel.z) > 0.5)) {
    const a = atan2(sin(best.ty - pad.ty), cos(best.ty - pad.ty)),
      b = best.tp - pad.tp,
      k = 0.42 * (1 - bs * 0.6) * (cfg.real ? TIR.aide : 1);
    if (abs(a) < 0.2) {
      me.yaw += a * k;
      me.pitch = clamp(me.pitch + b * k * 0.6, -1.5, 1.5);
    }
  }
  pad.tg = best.e;
  pad.ty = best.ty;
  pad.tp = best.tp;
  return lerp(cfg.real ? 1 - 0.55 * TIR.aide : 0.45, 1, bs * bs);
}
function pads(dt) {
  let g = null;
  try {
    for (const q of navigator.getGamepads ? navigator.getGamepads() : [])
      if (q && q.connected && (!g || (q.mapping === 'standard' && g.mapping !== 'standard'))) g = q;
  } catch (e) {}
  pad.gp = g;
  padInfo(g);
  if (!g || g.mapping !== 'standard') return;
  const now = g.buttons.map((b, i) => (i === PB.l2 || i === PB.r2 ? b.value > (pad.b[i] ? 0.18 : 0.3) : b.pressed)),
    was = pad.b,
    hit = k => now[PB[k]] && !was[PB[k]],
    off = k => !now[PB[k]] && was[PB[k]];
  pad.b = now;
  const [mx, my, mm] = stick(g.axes[0], g.axes[1], 0.14),
    [lx, ly, lm] = stick(g.axes[2], g.axes[3], 0.09);
  if (now.some((v, i) => v && !was[i]) || mm > 0.25 || lm > 0.2) pad.on = true;
  if (!pad.on) return;
  if (state !== 'play') {
    pad.sp = false;
    menuPad(dt, hit, now, mx * mm, my * mm);
    return;
  }
  if (hit('opt')) {
    pause();
    return;
  }
  if (hit('sel') || hit('tp')) {
    sacO ? fermer() : ouvrir();
    return;
  }
  if (sacO) {
    sacPad(dt, hit, now, mx * mm, my * mm);
    return;
  }
  if (hit('r3')) change();
  /* déplacement et visée */
  inp.jx = mx * mm;
  inp.jy = -my * mm;
  pad.act = lm > 0;
  const zoomed = me.ads > 0.5 && !w_().melee;
  if (hit('l3')) pad.sp = !pad.sp;
  if (-my * mm < 0.45 || now[PB.l2] || me.cr) pad.sp = false;
  key.ShiftLeft = zoomed ? now[PB.l3] : pad.sp ? 1 : 0;
  const fr = assist(dt);
  if (lm > 0 && !me.dead) {
    pad.edge = lm > 0.96 && me.ads < 0.3 ? min(1, pad.edge + dt * 3.2) : 0;
    const v = (lm ** 1.75 * cfg.pad * fr * lerp(1, w_().scope ? 1 : 0.72, me.ads) * dt) / (0.0021 * cfg.sens);
    look(lx * v * (205 + pad.edge * 120) * deg, ly * v * 135 * deg);
  } else pad.edge = 0;
  /* actions */
  if (hit('r2')) {
    inp.fire = true;
    inp.q = 0.14;
  }
  if (off('r2')) inp.fire = false;
  if (hit('l2')) {
    inp.ads = true;
    A.click(700, 0.07, 0.04);
  }
  if (off('l2')) inp.ads = false;
  if (hit('x')) press('Space');
  if (hit('o')) {
    pad.oc = me.co;
    pad.oT = 0;
    press('KeyC');
  }
  if (now[PB.o] && !pad.oc && (pad.oT += dt) > 0.36) {
    pad.oc = true;
    poser(2);
  }
  if (hit('t')) press('swap');
  if (hit('rt')) bascule();
  if (hit('lf')) cycle(-1);
  if (hit('r1')) press('KeyG');
  if (hit('dn')) press('KeyV');
  if (hit('c')) mode === 'loot' && look_ ? grab() : reload();
  if (mode === 'loot' && hit('l1')) heal();
  if (hit('up')) magCheck();
}
/* menu à la manette : croix ou stick pour se déplacer, Croix pour valider */
function menuPad(dt, hit, now, x, y) {
  const l = [...document.querySelectorAll('#menu button,#menu input')].filter(e => !e.hidden && !e.disabled && e.offsetParent);
  if (!l.length) return;
  let i = l.indexOf(document.activeElement);
  if (hit('opt') && state === 'pause') {
    $('res').click();
    return;
  }
  if (i < 0) {
    i = 0;
    l[0].focus({focusVisible: true});
  }
  const e = l[i];
  const dx = now[PB.rt] || x > 0.6 ? 1 : now[PB.lf] || x < -0.6 ? -1 : 0,
    dy = now[PB.dn] || y > 0.6 ? 1 : now[PB.up] || y < -0.6 ? -1 : 0;
  if (!dx && !dy) pad.rep = 0;
  else if ((pad.rep -= dt) <= 0) {
    pad.rep = pad.rep < -0.5 || !pad.held ? 0.32 : 0.09;
    if (dx && e.type === 'range') {
      dx > 0 ? e.stepUp() : e.stepDown();
      e.dispatchEvent(new Event('input'));
    } else {
      const n = l[clamp(i + (dy || dx), 0, l.length - 1)];
      n.focus({focusVisible: true});
      n.scrollIntoView({block: 'nearest'});
    }
  }
  pad.held = dx || dy;
  if (hit('x')) e.click();
}
// le clavier et la souris reprennent la main dès qu'on s'en sert
const padOff = () => {
  if (!pad.on) return;
  pad.on = false;
  inp.jx = inp.jy = 0;
  key.ShiftLeft = 0;
};
addEventListener('keydown', padOff, true);
addEventListener('mousedown', padOff, true);
for (const n of ['pointerdown', 'keydown'])
  addEventListener(n, () => {
    if (!A.c) A.init();
    else if (A.c.state === 'suspended') A.c.resume();
  });
