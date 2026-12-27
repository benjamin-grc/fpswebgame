/* ---------- manette (DualSense et manettes standard) ---------- */
// on : dernière commande venue de la manette ; b : boutons de l'image précédente
const pad = {
  on: false,
  ok: false,
  b: [],
  sp: false,
  edge: 0,
  rep: 0,
  tg: null,
  ty: 0,
  tp: 0,
  chk: 0,
  gp: null,
  i: -1,
  croix: -1,
  vu: false,
  der: ''
};
const PB = {x: 0, o: 1, c: 2, t: 3, l1: 4, r1: 5, l2: 6, r2: 7, opt: 9, l3: 10, r3: 11, up: 12, dn: 13, lf: 14, rt: 15, sel: 8, tp: 17};
const BOUTONS = 'Croix,Rond,Carré,Triangle,L1,R1,L2,R2,Create,Options,L3,R3,Haut,Bas,Gauche,Droite,PS,Pavé tactile'.split(',');
// place d'usine de chaque bouton sur une manette Sony (la croix directionnelle est un axe à part)
const USINE = [1, 2, 0, 3, 4, 5, 6, 7, 8, 9, 10, 11, -1, -1, -1, -1, 12, 13];
const connue = g => g.mapping === 'standard' || /054c|sony|dualsense|dualshock/i.test(g.id);
/* certains navigateurs livrent la DualSense sans la ranger : on remet boutons et sticks dans l'ordre standard */
function enOrdre(g) {
  if (g.mapping === 'standard') return g;
  // au repos, l'axe de la croix dépasse 1 : aucun autre ne le fait. Sa place dit aussi où est le stick droit
  const c = g.axes.findIndex(v => v > 1.01);
  if (c > 3) pad.croix = c;
  const d = pad.croix < 0 ? 8 : Math.round((g.axes[pad.croix] + 1) * 3.5),
    croix = [d === 7 || d < 2, d > 2 && d < 6, d > 4 && d < 8, d > 0 && d < 4],
    a = g.axes;
  return {
    axes: [a[0], a[1], a[2], a[pad.croix === 9 ? 5 : 3]].map(v => v || 0),
    buttons: USINE.map((n, i) => {
      const p = n < 0 ? croix[i - 12] : !!(g.buttons[n] && g.buttons[n].pressed);
      return {pressed: p, value: +p};
    })
  };
}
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
function padInfo(g) {
  const ok = !!g;
  if (ok !== pad.ok) {
    pad.ok = ok;
    pad.i = pad.croix = -1;
    pad.vu = false;
    pad.der = '';
    pad.b = [];
    $('pads').hidden = !ok;
    if (!ok) {
      pad.on = false;
      if (state === 'play') pause();
    }
  }
  if (!ok) return;
  const nom = /dualsense|0ce6|0df2/i.test(g.id) ? 'DualSense' : 'Manette',
    ua = navigator.userAgent;
  const t = !connue(g)
    ? 'Manette détectée, mais ce navigateur ne reconnaît pas ses boutons. Essayez avec Chrome ou Edge.'
    : pad.vu
      ? `${nom} prête.${pad.der ? ` Dernier bouton : ${pad.der}.` : ''}${A.c ? '' : ' Cliquez une fois dans la page pour activer le son.'}`
      : `${nom} détectée : appuyez sur un bouton. Rien ne se passe ? ${
          /Firefox/.test(ua) && /Mac/.test(ua)
            ? 'En Bluetooth, Firefox sur Mac voit la manette sans recevoir ses boutons. Branchez-la avec un câble USB, ou ouvrez le jeu dans Chrome.'
            : 'Mettez le navigateur à jour, ou branchez-la avec un câble USB.'
        }`;
  if ($('padn').textContent !== t) $('padn').textContent = t;
}
const stick = (x, y, dz) => {
  const l = hypot(x, y);
  if (l < dz) return [0, 0, 0];
  const m = min(1, (l - dz) / (0.96 - dz));
  return [x / l, y / l, m];
};
/* aide à la visée : ralentit près d'une cible visible et suit une partie de son mouvement */
function assist(dt) {
  if (!cfg.aide || me.dead || me.av > 1 || w_().melee) {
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
    const h = V(best.e.p.x, best.e.p.y + 1.25 * (best.e.cr ? 0.75 : 1), best.e.p.z);
    if (voile(o, h) > CACHE || !los(o.clone(), h)) best = null;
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
  let brut = null,
    note = -1;
  // plusieurs manettes : on garde la même, sauf si on appuie sur une autre
  try {
    for (const q of navigator.getGamepads ? navigator.getGamepads() : []) {
      if (!q || !q.connected) continue;
      const n = connue(q)
        ? (q.buttons.some(b => b.pressed) ? 4 : 0) + (q.index === pad.i ? 2 : 0) + (q.mapping === 'standard' ? 1 : 0)
        : -0.5;
      if (n > note) {
        brut = q;
        note = n;
      }
    }
  } catch (e) {}
  pad.gp = brut;
  padInfo(brut);
  if (!brut || !connue(brut)) return;
  pad.i = brut.index;
  const g = enOrdre(brut),
    now = g.buttons.map((b, i) => (i === PB.l2 || i === PB.r2 ? b.value > (pad.b[i] ? 0.18 : 0.3) : b.pressed)),
    was = pad.b,
    hit = k => now[PB[k]] && !was[PB[k]],
    off = k => !now[PB[k]] && was[PB[k]];
  pad.b = now;
  const [mx, my, mm] = stick(g.axes[0], g.axes[1], 0.14),
    [lx, ly, lm] = stick(g.axes[2], g.axes[3], 0.09);
  const neuf = now.findIndex((v, i) => v && !was[i]);
  if (neuf >= 0 && BOUTONS[neuf]) pad.der = BOUTONS[neuf];
  if (neuf >= 0 || mm > 0.25 || lm > 0.2) pad.on = pad.vu = true;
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
  // roue des grenades : R1 tenu, le stick droit choisit
  if (off('r1')) grenHaut();
  if (roue.o) {
    inp.jx = mx * mm;
    inp.jy = -my * mm;
    if (lm > 0.45) viserRoue(lx * 62, ly * 62);
    if (off('r2')) inp.fire = false;
    if (off('l2')) inp.ads = false;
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
  if (hit('c')) jeu.butin && (look_ || porte_) ? interagir() : reload();
  if (jeu.butin && hit('l1')) heal();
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
