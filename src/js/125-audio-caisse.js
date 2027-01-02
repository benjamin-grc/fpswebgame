/* ---------- son des caisses : du vrai bois qui cogne, qui craque et qui tombe ---------- */
// Rien que des enregistrements, ralentis pour peser plus lourd, et passés dans une sortie sourde : pas une note, pas d'aigu.
Object.assign(A, {
  // la sortie des caisses ; f : au-dessus, on étouffe
  sourd(f = 1700) {
    const b = this.c.createBiquadFilter();
    b.type = 'lowpass';
    b.Q.value = 0.4;
    b.frequency.value = f;
    b.connect(this.vol);
    return b;
  },
  // la matière d'une caisse : m, ce qui cogne ; c, ce qui craque ou tinte
  matiere: k => (k === 'l' ? {m: 'choc_metal', c: 'metal_tombe', r: 0.52, g: 0.5} : {m: 'choc_bois', c: 'bois', r: 0.72, g: 1}),
  poseCaisse(k) {
    if (!this.c) return;
    const t = this.c.currentTime,
      o = this.sourd(1900),
      q = this.matiere(k);
    this.sub(t, 0.85, 46, 0.32);
    this.smp(q.m, o, t, 1.7 * q.g, q.r * 0.85);
    this.smp('choc_terre', o, t + 0.008, 1.2, 0.68);
    this.smp(q.c, o, t + 0.05, 0.6 * q.g, 0.55);
    this.smp('herbe', o, t + 0.04, 0.9, 0.62);
  },
  // n : premier, deuxième ou troisième coup ; chaque coup sonne un peu plus creux et craque un peu plus
  coupCaisse(n, k) {
    if (!this.c) return;
    const t = this.c.currentTime,
      o = this.sourd(1900 + n * 200),
      q = this.matiere(k);
    this.sub(t, 0.5 + n * 0.1, 56, 0.18);
    this.smp(q.m, o, t, 2 * q.g, q.r + n * 0.04);
    this.smp('choc_bois', o, t + 0.014, 0.9, 0.52 + n * 0.03);
    this.smp('choc_terre', o, t + 0.01, 0.35, 0.62);
    // les planches qui travaillent
    for (let i = 0; i < n + 1; i++) this.smp('bois', o, t + 0.05 + i * rnd(0.045, 0.08), (0.9 - i * 0.14) * q.g, rnd(0.6, 0.8));
  },
  // le couvercle saute : une masse de bois, la paille, et du lourd dessous
  eclatCaisse(k) {
    if (!this.c) return;
    const t = this.c.currentTime,
      o = this.sourd(2000),
      q = this.matiere(k);
    this.sub(t, 0.95, 44, 0.42);
    this.smp('grave', o, t, 0.5, 0.7, 0.9);
    for (let i = 0; i < 3; i++) this.smp(q.m, o, t + i * 0.03, (1.7 - i * 0.3) * q.g, q.r * (0.86 + i * 0.16));
    for (let i = 0; i < 3; i++) this.smp('bois', o, t + 0.05 + i * rnd(0.05, 0.09), 0.6 - i * 0.1, rnd(0.5, 0.7));
    this.smp('herbe', o, t + 0.05, 0.9, 0.7);
    // l'arme que l'on tire de la paille
    this.smp('tissu', o, t + 0.24, 0.55, 0.62);
    this.smp('sangle', o, t + 0.42, 0.4, 0.7);
  },
  // une paroi s'abat sur le chaume
  paroiCaisse(k) {
    if (!this.c) return;
    const t = this.c.currentTime,
      o = this.sourd(1800),
      q = this.matiere(k);
    this.sub(t, 0.34, 54, 0.15);
    this.smp(q.m, o, t, 1.1 * q.g, q.r * rnd(0.84, 1));
    this.smp('choc_terre', o, t + 0.006, 0.6, rnd(0.52, 0.64));
    this.smp('herbe', o, t + 0.02, 0.45, 0.66);
  },
  // l'arme se dévoile : on l'arme, d'un geste lourd. Plus c'est rare, plus il y a de monde derrière :
  // une cloche grave au loin, puis une salve tirée en l'honneur
  carton(r) {
    if (!this.c) return;
    const t = this.c.currentTime,
      o = this.sourd(1500);
    this.sub(t, 0.6 + r * 0.14, 50, 0.24);
    this.smp('choc_bois', o, t, 1.3, 0.62);
    this.smp('choc_metal', o, t + 0.02, 0.5, 0.42, 0.3);
    this.smp('clic', o, t + 0.03, 0.75, 0.5);
    this.smp('choc_bois', o, t + 0.17, 0.9, 0.78);
    this.smp('choc_metal', o, t + 0.17, 0.6, 0.5, 0.3);
    this.smp('clic', o, t + 0.175, 0.85, 0.42);
    this.smp('sangle', o, t + 0.24, 0.4, 0.66);
    if (r < 1) return;
    const loin = this.sourd(900 + r * 150);
    for (let i = 0; i < (r > 2 ? 3 : 1); i++) this.smp('cloche_acier', loin, t + 0.1 + i * 0.95, 0.24 + r * 0.1, 0.3);
    if (r < 2) return;
    for (let i = 0; i < (r > 2 ? 3 : 1); i++) {
      this.smp('loin_mosin', loin, t + 0.42 + i * 0.62, 0.6, 0.72);
      this.smp('grave', loin, t + 0.42 + i * 0.62, 0.3, 0.6, 1);
    }
  }
});
