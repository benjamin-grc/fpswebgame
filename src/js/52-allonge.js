/* ---------- s'allonger : troisième posture, après debout et accroupi ---------- */
// me.cr : baissé (accroupi ou allongé) ; me.co : allongé ; me.cT : temps de bascule, pendant lequel l'arme n'est pas prête
Object.assign(me, {co: false, cT: 0, cw: 0, pl: 0});
const posture = () => (me.co ? 2 : me.cr ? 1 : 0);
// quelque chose au-dessus de la tête, jusqu'à la hauteur h ?
function plafond(h) {
  const o = V(0, me.p.y + 0.3, 0),
    d = V(0, 1, 0);
  for (const [x, z] of [
    [0, 0],
    [0.2, 0.2],
    [-0.2, 0.2],
    [0.2, -0.2],
    [-0.2, -0.2]
  ]) {
    o.x = me.p.x + x;
    o.z = me.p.z + z;
    if (castWorld(o, d, h - 0.3)) return true;
  }
  return false;
}
function poser(n) {
  const a = posture();
  if (n === a || me.dead) return;
  if (a === 2) {
    if (n === 0 && plafond(1.76)) n = 1;
    if (n === 1 && plafond(1.2)) {
      A.click(700, 0.25, 0.05);
      return;
    }
  }
  // en pleine course, on plonge
  if (n === 2) {
    if (!me.ground) return;
    if (me.spr > 0.6) {
      me.sl = 0.4;
      me.vel.multiplyScalar(1.15);
      sp.cz.v += 0.5;
    }
    me.heal = 0;
  }
  me.cr = n > 0;
  me.co = n === 2;
  if (a === 2 || n === 2) {
    me.cT = 0.42 + 0.14 * heft();
    sp.dip.v -= n === 2 ? 1.1 : 0.3;
    A.foot(n === 2 ? 0.42 : 0.2);
    frotte(0.3);
  }
}
function frotte(v) {
  if (A.c) A.smp('tissu', A.gun, A.c.currentTime, v, rnd(0.75, 1.05), 0.5);
}
// allongé : le regard ne monte et ne descend plus autant, et l'eau oblige à se relever
function rampe(dt, v, feu) {
  me.cT = max(0, me.cT - dt);
  me.pl = damp(me.pl, me.co ? 1 : 0, 7, dt);
  if (me.pl > 0.01) me.pitch = clamp(me.pitch, lerp(-1.5, -0.45, me.pl), lerp(1.5, 0.62, me.pl));
  if (me.co && cur === MC && me.p.y < WATER - 0.12 && MC.lac(me.p.x, me.p.z) < 1) poser(1);
  // en rampant, l'arme se couche sur l'avant-bras ; elle se redresse avant de tirer
  me.cw = damp(me.cw, me.co && v > 0.35 && !feu && !inp.ads && !me.rel ? 1 : 0, feu || inp.ads ? 16 : 6, dt);
}
// à plat ventre, on se fait repérer de moins loin, sauf si on vient de tirer ou si l'ennemi vous suit déjà
const discret = b => (!me.co ? 1e9 : b.tg === me || b.alert > 0 ? 70 : me.since < 2.2 ? 55 : hypot(me.vel.x, me.vel.z) > 0.4 ? 30 : 21);
