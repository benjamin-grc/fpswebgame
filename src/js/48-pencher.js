/* ---------- se pencher en visant près d'une ouverture ou d'un couvert ---------- */
// x : décalage latéral (droite positive), y : décalage vers le haut ; tx, ty : valeurs visées
const lean = {x: 0, y: 0, tx: 0, ty: 0, t: 0};
const leaning = () => abs(lean.x) > 0.12 || lean.y > 0.12;
function leanFind() {
  lean.tx = lean.ty = 0;
  const o = V(me.p.x, me.p.y + me.h, me.p.z),
    cp = cos(me.pitch),
    f = V(-sin(me.yaw) * cp, sin(me.pitch), -cos(me.yaw) * cp),
    r = V(cos(me.yaw), 0, -sin(me.yaw)),
    p = V(),
    d = V();
  // rien ne gêne la vue à moins de 1,9 m : inutile de se pencher
  if (!castWorld(o, f, 1.9)) return;
  const D = hitR.t,
    far = D + 1.6;
  let best = 9;
  for (const s of lean.x < -0.05 ? [-1, 1] : [1, -1]) {
    d.copy(r).multiplyScalar(s);
    const room = castWorld(o, d, 1) ? hitR.t - 0.2 : 0.8;
    for (let a = 0.2; a <= min(0.72, room); a += 0.13) {
      if (a >= best - 0.1) break;
      p.copy(o).addScaledVector(d, a);
      if (!castWorld(p, f, far)) {
        best = a;
        lean.tx = s * min(0.78, room, a + 0.12);
        break;
      }
    }
  }
  // accroupi derrière un muret : se redresser juste assez pour passer au-dessus
  if (best > 0.45 && me.cr) {
    d.set(0, 1, 0);
    const room = castWorld(o, d, 0.9) ? hitR.t - 0.15 : 0.75;
    for (let a = 0.15; a <= min(0.62, room); a += 0.12) {
      p.copy(o).addScaledVector(d, a);
      if (!castWorld(p, f, far)) {
        lean.tx = 0;
        lean.ty = min(room, a + 0.08);
        break;
      }
    }
  }
}
function leanTick(dt, v) {
  const ok =
    cfg.lean &&
    inp.ads &&
    !w_().melee &&
    !me.rel &&
    !me.sw &&
    !(me.heal > 0) &&
    me.ground &&
    !me.co &&
    !(me.sl > 0) &&
    me.spr < 0.4 &&
    v < 4.2;
  if (!ok) lean.tx = lean.ty = 0;
  else if ((lean.t -= dt) < 0) {
    lean.t = 0.07;
    leanFind();
  }
  const k = ok ? 8.5 : 11;
  lean.x = damp(lean.x, lean.tx, k, dt);
  lean.y = damp(lean.y, lean.ty, k, dt);
}
