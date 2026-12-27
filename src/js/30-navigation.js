/* ---------- champs de navigation vers les drapeaux ---------- */
const NN = 230,
  N0 = -115,
  blk = new Uint8Array(NN * NN);
let navDirty = 0;
const flow = SITES.map(() => new Uint16Array(NN * NN));
function nav() {
  blk.fill(0);
  for (const b of bx) {
    if (!b.on) continue;
    const g = H(b.x, b.z);
    if (b.y + b.hy < g + 0.55 || b.y - b.hy > g + 1.7) continue;
    const e = hypot(b.hx, b.hz) + 0.6;
    for (let j = max(0, floor(b.z - e - N0)); j <= min(NN - 1, b.z + e - N0); j++)
      for (let i = max(0, floor(b.x - e - N0)); i <= min(NN - 1, b.x + e - N0); i++) {
        const dx = i + N0 + 0.5 - b.x,
          dz = j + N0 + 0.5 - b.z;
        if (abs(dx * b.c - dz * b.s) < b.hx + 0.42 && abs(dx * b.s + dz * b.c) < b.hz + 0.42) blk[j * NN + i] = 1;
      }
  }
  if (cur === MC)
    for (let j = 0; j < NN; j++) for (let i = 0; i < NN; i++) if (MC.lac(i + N0 + 0.5, j + N0 + 0.5) < 0.93) blk[j * NN + i] = 1;
  SITES.forEach((s, k) => {
    const f = flow[k].fill(65535),
      q = new Int32Array(NN * NN);
    let a = 0,
      z = 0;
    const st = [];
    for (let j = -3; j <= 3; j++)
      for (let i = -3; i <= 3; i++) {
        const c = floor(s.z - N0 + j) * NN + floor(s.x - N0 + i);
        if (!blk[c]) {
          f[c] = 0;
          q[z++] = c;
        }
      }
    while (a < z) {
      const c = q[a++],
        i = c % NN,
        d = f[c] + 1;
      if (i > 0 && !blk[c - 1] && f[c - 1] > d) {
        f[c - 1] = d;
        q[z++] = c - 1;
      }
      if (i < NN - 1 && !blk[c + 1] && f[c + 1] > d) {
        f[c + 1] = d;
        q[z++] = c + 1;
      }
      if (c >= NN && !blk[c - NN] && f[c - NN] > d) {
        f[c - NN] = d;
        q[z++] = c - NN;
      }
      if (c < NN * NN - NN && !blk[c + NN] && f[c + NN] > d) {
        f[c + NN] = d;
        q[z++] = c + NN;
      }
    }
  });
}
function flowDir(k, x, z, out) {
  const i = clamp(floor(x - N0), 1, NN - 2),
    j = clamp(floor(z - N0), 1, NN - 2),
    f = k.length ? k : flow[k];
  let b = f[j * NN + i],
    bi = 0,
    bj = 0;
  for (let v = -1; v <= 1; v++)
    for (let u = -1; u <= 1; u++) {
      if (u && v && (blk[j * NN + i + u] || blk[(j + v) * NN + i])) continue;
      const d = f[(j + v) * NN + i + u] + (u && v ? 0.1 : 0.0);
      if (d < b) {
        b = d;
        bi = u;
        bj = v;
      }
    }
  out.set(i + bi + 0.5 + N0 - x, 0, j + bj + 0.5 + N0 - z);
  return bi || bj;
}
