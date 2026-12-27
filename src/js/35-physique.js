/* ---------- rayons et collisions ---------- */
let stamp = 0;
const hitR = {t: 0, n: V(), b: null, m: ''};
function rayBox(b, ox, oy, oz, dx, dy, dz, mx) {
  const px = ox - b.x,
    pz = oz - b.z,
    lx = px * b.c - pz * b.s,
    lz = px * b.s + pz * b.c,
    ex = dx * b.c - dz * b.s,
    ez = dx * b.s + dz * b.c;
  let a = -1e9,
    z = 1e9,
    ax = 0,
    sg = 0;
  for (let k = 0; k < 3; k++) {
    const o = k === 0 ? lx : k === 1 ? oy - b.y : lz,
      d = k === 0 ? ex : k === 1 ? dy : ez,
      h = k === 0 ? b.hx : k === 1 ? b.hy : b.hz;
    if (abs(d) < 1e-7) {
      if (abs(o) > h) return -1;
      continue;
    }
    let t1 = (-h - o) / d,
      t2 = (h - o) / d,
      s = -1;
    if (t1 > t2) {
      const q = t1;
      t1 = t2;
      t2 = q;
      s = 1;
    }
    if (t1 > a) {
      a = t1;
      ax = k;
      sg = s;
    }
    if (t2 < z) z = t2;
    if (a > z) return -1;
  }
  if (a < 0 || a > mx) return -1;
  hitR.ax = ax;
  hitR.sg = sg;
  return a;
}
function castWorld(o, d, mx) {
  let best = mx,
    bb = null,
    bax = 0,
    bsg = 0;
  stamp++;
  for (let t = 0; ; t += 2) {
    const q = min(t, mx),
      c = cells[cid(o.x + d.x * q, o.z + d.z * q)];
    for (const b of c) {
      if (!b.on || b.st === stamp) continue;
      b.st = stamp;
      const r = rayBox(b, o.x, o.y, o.z, d.x, d.y, d.z, best);
      if (r >= 0 && r < best) {
        best = r;
        bb = b;
        bax = hitR.ax;
        bsg = hitR.sg;
      }
    }
    if (t >= mx || t > best + 3) break;
  }
  let pt = 0;
  const lim = min(best, mx),
    st = mx > 30 ? 1.5 : 0.8;
  for (let t = st; ; t += st) {
    const q = min(t, lim);
    if (o.y + d.y * q < H(o.x + d.x * q, o.z + d.z * q)) {
      let a = pt,
        b = q;
      for (let i = 0; i < 7; i++) {
        const m = (a + b) / 2;
        o.y + d.y * m < H(o.x + d.x * m, o.z + d.z * m) ? (b = m) : (a = m);
      }
      hitR.t = b;
      hitR.b = null;
      hitR.m = 'dirt';
      const x = o.x + d.x * b,
        z = o.z + d.z * b;
      hitR.n.set(H(x - 0.5, z) - H(x + 0.5, z), 1, H(x, z - 0.5) - H(x, z + 0.5)).normalize();
      return true;
    }
    pt = q;
    if (t >= lim) break;
  }
  if (!bb) return false;
  hitR.t = best;
  hitR.b = bb;
  hitR.m = SND[bb.m];
  bax === 0 ? hitR.n.set(bb.c * bsg, 0, -bb.s * bsg) : bax === 1 ? hitR.n.set(0, bsg, 0) : hitR.n.set(bb.s * bsg, 0, bb.c * bsg);
  return true;
}
const _d = V();
function los(a, b) {
  _d.subVectors(b, a);
  const l = _d.length();
  _d.multiplyScalar(1 / l);
  return !castWorld(a, _d, l - 0.1);
}
function move(e, r, h) {
  // pousse l'entité hors des boîtes et renvoie la hauteur du sol
  let g = H(e.p.x, e.p.z);
  for (let it = 0; it < 2; it++)
    for (const b of cells[cid(e.p.x, e.p.z)]) {
      if (!b.on || b.libre) continue;
      const dx = e.p.x - b.x,
        dz = e.p.z - b.z,
        lx = dx * b.c - dz * b.s,
        lz = dx * b.s + dz * b.c,
        ox = b.hx + r - abs(lx),
        oz = b.hz + r - abs(lz);
      if (ox <= 0 || oz <= 0) continue;
      const top = b.y + b.hy,
        bot = b.y - b.hy;
      if (top <= e.p.y + 0.52) {
        if (ox > r * 0.6 && oz > r * 0.6) g = max(g, top);
        continue;
      }
      if (bot >= e.p.y + h - 0.02) {
        continue;
      }
      if (bot > e.p.y + h * 0.8 && e.vy > 0) {
        e.vy = 0;
        continue;
      }
      let mx = 0,
        mz = 0;
      if (ox < oz) mx = ox * Math.sign(lx || 1);
      else mz = oz * Math.sign(lz || 1);
      e.p.x += mx * b.c + mz * b.s;
      e.p.z += -mx * b.s + mz * b.c;
      e.blocked = 1;
    }
  e.p.x = clamp(e.p.x, -HALF, HALF);
  e.p.z = clamp(e.p.z, -HALF, HALF);
  return g;
}
