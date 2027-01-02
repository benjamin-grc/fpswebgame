/* ---------- son du couteau : de vraies lames, ralenties et assourdies ---------- */
Object.assign(A, {
  // l'air que l'on fend ; p : celui d'un autre, à sa place
  souffleLame(droit, p) {
    if (!this.c || (p && this.nv > 90)) return;
    const q = p ? this.at(p, {k: 0.16, life: 900}) : {o: this.gun, t: this.c.currentTime},
      f = this.c.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 0.3;
    f.frequency.value = 2600;
    f.connect(q.o);
    this.smp('lame', f, q.t, droit ? 0.55 : 0.8, droit ? 0.86 : rnd(0.66, 0.74));
    this.smp('tissu', f, q.t, 0.42, rnd(0.78, 0.9), 0.3);
  },
  // elle touche quelqu'un
  planter(p) {
    if (!this.c) return;
    const {o, t} = this.at(p),
      f = this.c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 2400;
    f.connect(o);
    this.smp('tranche', f, t, 1.5, rnd(0.62, 0.72));
    this.smp('choc_corps', f, t + 0.004, 1.5, rnd(0.78, 0.9));
    this.smp('tissu', f, t + 0.03, 0.5, 0.8, 0.25);
    this.sub(t, 0.55, 58, 0.16);
  },
  // on la sort de l'étui ; v : force
  degaine(v = 1) {
    if (!this.c) return;
    const t = this.c.currentTime,
      f = this.c.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 0.3;
    f.frequency.value = 3000;
    f.connect(this.gun);
    this.smp('degaine', f, t + 0.05, 0.5 * v, rnd(0.7, 0.78));
    this.smp('sangle', f, t, 0.3 * v, 0.85, 0.3);
  }
});
