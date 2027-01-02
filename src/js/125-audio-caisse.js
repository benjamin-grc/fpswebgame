/* ---------- son des caisses : du bois qui cogne, qui craque, et un carton qui tombe ---------- */
Object.assign(A, {
  // une lame de métal pincée, douce : la note des caisses
  lame(t, f, v = 0.16, d = 0.9) {
    const o = this.vol;
    this.tone(t, d, v, f, 0, 'sine', o);
    this.tone(t, d * 0.45, v * 0.3, f * 2.76, 0, 'sine', o);
    this.tone(t, d * 0.18, v * 0.22, f * 5.4, 0, 'sine', o);
    this.noise(t, 0.012, v * 0.5, 'bandpass', f * 4, 0, 1.2, o);
  },
  poseCaisse(k) {
    if (!this.c) return;
    const t = this.c.currentTime,
      o = this.vol;
    this.sub(t, 0.9, 46, 0.3);
    this.smp(k === 'l' ? 'choc_metal' : 'choc_bois', o, t, k === 'l' ? 0.5 : 0.95, 0.62);
    this.smp('choc_terre', o, t + 0.01, 0.8, 0.7);
    this.smp('herbe', o, t + 0.03, 0.9, 0.8);
    this.noise(t, 0.34, 0.16, 'lowpass', 900, 140, 0.7, o);
  },
  // n : premier, deuxième ou troisième coup ; r : rareté de ce qu'il y a dedans, qui s'entend à peine au deuxième
  coupCaisse(n, r, k) {
    if (!this.c) return;
    const t = this.c.currentTime,
      o = this.vol;
    this.sub(t, 0.55 + n * 0.12, 62, 0.16);
    this.smp(k === 'l' ? 'choc_metal' : 'choc_bois', o, t, k === 'l' ? 0.45 : 1, 0.84 + n * 0.1);
    this.smp('bois', o, t + 0.012, 0.9, 0.7 + n * 0.12);
    this.noise(t, 0.03, 0.34, 'highpass', 2600, 0, 0.7, o);
    // les fibres qui cèdent
    for (let i = 0; i < 2 + n * 3; i++)
      this.noise(t + 0.03 + random() * 0.16, 0.012, rnd(0.05, 0.18), 'bandpass', rnd(1800, 5200), 0, 3, o);
    this.lame(t + 0.02, [293.7, 392, 493.9][n - 1], 0.1, 0.7);
    if (n === 2 && r > 1) for (let i = 0; i < 3; i++) this.lame(t + 0.16 + i * 0.07, 987.8 * [1, 1.189, 1.498][i], 0.035, 0.8);
  },
  eclatCaisse(r, k) {
    if (!this.c) return;
    const t = this.c.currentTime,
      o = this.vol;
    this.sub(t, 1.1, 50, 0.4);
    for (let i = 0; i < 4; i++)
      this.smp(k === 'l' && i % 2 ? 'choc_metal' : 'choc_bois', o, t + i * 0.035, 0.85 - i * 0.12, 0.75 + i * 0.14);
    for (let i = 0; i < 4; i++)
      this.smp(k === 'l' ? 'metal_tombe' : 'bois', o, t + 0.45 + i * rnd(0.11, 0.17), 0.5 - i * 0.07, rnd(0.8, 1.2));
    this.noise(t, 0.4, 0.5, 'bandpass', 2400, 380, 0.6, o);
    for (let i = 0; i < 16; i++) this.noise(t + random() * 0.3, 0.014, rnd(0.06, 0.2), 'bandpass', rnd(1500, 5600), 0, 3, o);
    // le souffle qui monte, jusqu'au carton
    this.noise(t + 0.06, 0.56, 0.05 + r * 0.02, 'bandpass', 500, 4200, 1.1, o);
  },
  // le nom tombe : un accord, plus long et plus clair quand c'est rare
  carton(r) {
    if (!this.c) return;
    const t = this.c.currentTime,
      sol = 196,
      n = [
        [2, 2.52],
        [2, 2.52, 3],
        [2, 2.52, 3, 3.78, 4.5],
        [1, 2, 2.52, 3, 4, 5.04, 6, 8]
      ][r];
    this.papier(true);
    this.sub(t, 0.5, 70, 0.14);
    n.forEach((q, i) => this.lame(t + 0.03 + i * [0.09, 0.085, 0.075, 0.07][r], sol * q, 0.17 - i * 0.008, 1.1 + r * 0.5));
    if (r < 2) return;
    // une nappe derrière, et pour un légendaire, la cloche
    for (const q of [1, 1.5, 2.52]) this.tone(t + 0.1, 1.6 + r * 0.6, 0.045, sol * q, 0, 'triangle', this.vol);
    if (r > 2) {
      this.smp('cloche_acier', this.vol, t + 0.5, 0.4, 1.5);
      for (let i = 0; i < 9; i++) this.lame(t + 0.75 + i * 0.09, sol * [8, 10.1, 12, 15.1, 16][i % 5], 0.03, 0.9);
    }
  }
});
