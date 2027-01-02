/* ---------- ouvrir une caisse ---------- */
// Elle tombe, on la frappe trois fois. Le couvercle saute, les quatre parois basculent et s'abattent sur le chaume,
// l'arme monte à contre-jour, puis se dévoile.
const DURE = {tombe: 0.46, largue: 1.5, suite: 0.5},
  // le moment où l'arme se dévoile : plus c'est rare, plus on attend
  devoile = r => 0.8 + r * 0.13,
  ombreArme = new T.MeshBasicMaterial({color: C('#1b2233'), toneMapped: false}),
  calme = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// autour de quoi tourne chaque paroi, et dans quel sens
const GONDS = {
  av: {n: V(1, 0, 0), s: 1, x: 0, z: 1, t: 0},
  d: {n: V(0, 0, 1), s: -1, x: 1, z: 0, t: 0.13},
  g: {n: V(0, 0, 1), s: 1, x: -1, z: 0, t: 0.21},
  ar: {n: V(1, 0, 0), s: -1, x: 0, z: -1, t: 0.07}
};
// la paille qui cale l'arme, au fond
function nid(l, p) {
  const P = [],
    K = [],
    c = ['#e3c47c', '#cfa758', '#b98c43', '#efd79a'].map(q => C(q));
  for (let i = 0; i < 230; i++) {
    const a = rnd(PI),
      L = rnd(0.025, 0.07),
      e = rnd(0.0016, 0.0034),
      x = sr() * (l / 2 - 0.05),
      z = sr() * (p / 2 - 0.05),
      y = rnd(0.004, 0.05) * (1 - (abs(x) / l + abs(z) / p)),
      dx = cos(a) * L,
      dz = sin(a) * L,
      ex = -sin(a) * e,
      ez = cos(a) * e,
      h = sr() * 0.02,
      k = c[i % 4],
      A_ = [x - dx - ex, y - h, z - dz - ez],
      B = [x - dx + ex, y - h, z - dz + ez],
      D = [x + dx + ex, y + h, z + dz + ez],
      E = [x + dx - ex, y + h, z + dz - ez];
    P.push(...A_, ...B, ...D, ...A_, ...D, ...E);
    for (let j = 0; j < 6; j++) K.push(k.r, k.g, k.b);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(K, 3));
  return new T.Mesh(g, new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide, toneMapped: false}));
}
// l'arme est prête d'avance, en ombre : rien à fabriquer au moment où tout bouge
function preparerArme(o) {
  if (o.arme) vit.objet.remove(o.arme);
  o.arme = armeEnVitrine(o.i, o.id);
  if (MOTIF[o.id]) {
    const e = etoffe(o.id).u;
    ren.initTexture(e.mo.value);
    if (e.mq.value !== noir_) ren.initTexture(e.mq.value);
  }
  o.arme.traverse(m => {
    if (!m.isMesh) return;
    m.userData.vrai = m.material;
    m.material = ombreArme;
  });
  o.arme.visible = false;
  vit.objet.add(o.arme);
}
function commencer(r) {
  vit.cle = 'ouvre';
  for (const o of [...vit.objet.children]) vit.objet.remove(o);
  const g = (caisses_[r.k] ||= construireCaisse(r.k));
  remonter_(g);
  vit.q = new T.Group().add(g);
  vit.objet.add(vit.q);
  vit.ouv = {...r, g, ph: 'tombe', t: 0, coups: 0, arme: null, vu: 0, y: 3, q: vit.q, yaw: 0.55};
  preparerArme(vit.ouv);
  vit.tourne = 0.55;
  vit.va = 0;
  vit.u.ec.value = 0;
  if (r.k === 'l') {
    vit.ouv.voile = vit.voile || (vit.voile = parachute());
    vit.ouv.voile.visible = true;
    vit.ouv.voile.scale.setScalar(1);
    vit.ouv.voile.position.set(0, 0.41, 0);
    vit.ouv.voile.rotation.set(0, 0, 0);
    vit.q.add(vit.ouv.voile);
  }
  for (const q of miettes.l) q.v = 0;
  for (const q of bouffees.l) q.v = 0;
}
// un anneau de poussière au ras du sol ; f : sa force
function poussiere(n, f, x = 0, z = 0) {
  const y = vit.base;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + rnd(0.5),
      c = cos(a),
      s = sin(a);
    bouffee(
      x + c * 0.42 * f,
      y + 0.02 + rnd(0.03),
      -LOIN + z + s * 0.3 * f,
      c * rnd(1.3, 2.3) * f,
      rnd(0.15, 0.5),
      s * 0.8 * f,
      rnd(0.09, 0.19) * f,
      rnd(0.45, 0.8)
    );
  }
}
const BOIS_ = ['#b08a57', '#7d5b37', '#d6b67d'],
  PAILLE_ = ['#ecd08a', '#d9b262', '#c4954a'];
// un coup sur la caisse : au troisième, elle cède
function frapper() {
  const o = vit.ouv;
  if (!o || o.ph !== 'attend') return;
  const n = ++o.coups,
    s = n % 2 ? 1 : -1;
  vit.penche.v += s * 4.6;
  vit.ecrase.v -= 2.9;
  vit.choc.v += 1.4 + n * 0.9;
  vit.zoom.v += 0.5 + n * 0.22;
  A.coupCaisse(n, o.k);
  rumble(0.5 + n * 0.15, 0.6, 80 + n * 30);
  for (const b of o.g.userData.bouts) {
    const u = b.userData;
    b.position.copy(u.p).addScaledVector(u.n, n * rnd(0.003, 0.011));
    b.rotation.set((u.r0 || 0) + sr() * 0.035 * n, sr() * 0.03 * n, sr() * 0.035 * n);
  }
  poussiere(5 + n * 2, 0.75);
  for (let i = 0; i < 12 + n * 5; i++) {
    const p = i % 3 === 2;
    miette(
      sr() * 0.42,
      vit.base + rnd(0.25, 0.7),
      -LOIN + 0.45,
      sr() * 2.4,
      rnd(0.5, 2.4),
      rnd(0.2, 1),
      p ? rnd(0.07, 0.13) : rnd(0.03, 0.08),
      p ? 0.008 : rnd(0.012, 0.028),
      p ? PAILLE_[i % 2] : BOIS_[i % 3],
      p ? 1.5 : 0.6,
      rnd(0.5, 1)
    );
  }
  if (n > 2) ceder(o);
}
function ceder(o) {
  const {bouts, coeur, l, h, p} = o.g.userData;
  o.ph = 'casse';
  o.t = 0;
  o.yaw = vit.tourne;
  acter('', []);
  vit.u.ec.value = calme() ? 0 : 0.34;
  vit.zoom.v += 0.9;
  vit.ble.v += 7;
  o.murs = {};
  for (const k in GONDS) o.murs[k] = {a: 0, w: 1.7, fini: 0};
  for (const b of bouts) {
    const u = b.userData,
      n = u.n,
      cote = abs(n.x) + abs(n.z);
    u.p0 = b.position.clone();
    u.q0 = b.quaternion.clone();
    u.cote = n.y > 0.5 ? 'vole' : n.y < -0.5 && cote < 0.5 ? 'fond' : abs(n.z) > abs(n.x) ? (n.z > 0 ? 'av' : 'ar') : n.x > 0 ? 'd' : 'g';
    // le couvercle saute comme un bouchon, vers le fond
    u.v.set(n.x * 1.1 + sr() * 0.8, rnd(4.6, 6.2), -rnd(0.6, 1.8));
    u.w.set(sr() * 8, sr() * 5, sr() * 8);
  }
  coeur.visible = false;
  const q = (o.g.userData.nid ||= nid(l, p));
  q.position.y = -h / 2 + 0.008;
  q.visible = true;
  o.g.add(q);
  for (let i = 0; i < 70; i++) {
    const a = rnd(6.28),
      f = rnd(0.4, 2.4);
    miette(
      cos(a) * 0.25,
      vit.base + rnd(0.3, 0.6),
      -LOIN + sin(a) * 0.2,
      cos(a) * f,
      rnd(1.6, 4.6),
      sin(a) * f * 0.5,
      i % 4 ? rnd(0.08, 0.16) : rnd(0.03, 0.08),
      i % 4 ? 0.009 : rnd(0.014, 0.03),
      i % 4 ? PAILLE_[i % 3] : BOIS_[i % 3],
      i % 4 ? rnd(1.3, 2.2) : 0.6,
      rnd(1, 1.9)
    );
  }
  A.eclatCaisse(o.k);
  rumble(1, 1, 260);
}
const _qo = new T.Quaternion(),
  _gond = V();
// les parois basculent autour du bas et rebondissent ; le couvercle s'envole
function abattre(o, dt) {
  const {bouts, l, h, p} = o.g.userData;
  for (const k in o.murs) {
    const m = o.murs[k],
      G = GONDS[k];
    if (m.fini || o.t < G.t) continue;
    m.w += 17 * sin(min(1.5, m.a)) * dt;
    m.a += m.w * dt;
    if (m.a < PI / 2) continue;
    m.a = PI / 2;
    if (m.w > 2) {
      const c = cos(o.yaw),
        s = sin(o.yaw),
        r = vit.q0s * (0.5 * (G.x ? l : p) + h * 0.55);
      poussiere(5, 0.62, (G.x * c + G.z * s) * r, (G.z * c - G.x * s) * r);
      vit.choc.v += 0.9;
      vit.ble.v += 1.4;
      A.paroiCaisse(o.k);
      rumble(0.5, 0.2, 70);
    }
    m.w *= -0.22;
    if (abs(m.w) < 0.35) m.fini = 1;
  }
  for (const b of bouts) {
    const u = b.userData,
      G = GONDS[u.cote];
    if (G) {
      _gond.set((G.x * l) / 2, -h / 2, (G.z * p) / 2);
      _qo.setFromAxisAngle(G.n, G.s * o.murs[u.cote].a);
      b.position.copy(u.p0).sub(_gond).applyQuaternion(_qo).add(_gond);
      b.quaternion.copy(_qo).multiply(u.q0);
    } else if (u.cote === 'vole' && b.visible) {
      u.v.y -= 3.5 * dt;
      b.position.addScaledVector(u.v, dt * 0.62);
      b.rotation.x += u.w.x * dt;
      b.rotation.y += u.w.y * dt;
      b.rotation.z += u.w.z * dt;
      if (b.position.y > 1.3 || o.t > 1.2) b.visible = false;
    }
  }
}
// le contre-jour s'éclaire : ses vraies couleurs, et des papiers de celle de sa rareté
function devoiler(o) {
  o.dit = 1;
  o.arme.traverse(m => m.isMesh && (m.material = m.userData.vrai));
  if (!calme()) vit.u.ec.value = 0.4 + o.r * 0.04;
  vit.zoom.v += 1.1 + o.r * 0.25;
  vit.pop = 0;
  const teintes = [RARETES[o.r].c, RARETES[o.r].c, '#e6decb', '#c9a45a', teinteSkin(o.id), '#f1e3bd'];
  for (let i = 0; i < 46 + o.r * 40; i++) {
    const a = rnd(6.28),
      f = rnd(1.2, 4.2);
    miette(
      cos(a) * 0.3,
      0.15 + sin(a) * 0.12,
      -LOIN - 0.35,
      cos(a) * f,
      sin(a) * f * 0.6 + 1.3,
      rnd(-0.3, 0.9),
      rnd(0.03, 0.07),
      rnd(0.03, 0.06),
      teintes[i % 6],
      rnd(1.5, 2.6),
      rnd(1.5, 3)
    );
  }
  A.carton(o.r);
  rumble(0.8, 0.5, 160);
  direResultat(o);
}
function tickOuverture(dt) {
  const o = vit.ouv,
    c = RARETES[o.r].c,
    g = o.g,
    u_ = vit.u;
  o.t += dt;
  if (o.ph === 'tombe') {
    const d = o.voile ? DURE.largue : DURE.tombe,
      u = min(1, o.t / d);
    o.y = o.voile ? 1.9 * (1 - u) ** 1.25 : 2.3 * (1 - u * u);
    vit.q.rotation.z = o.voile ? sin(o.t * 4.2) * 0.13 * (1 - u) : (1 - u) * 0.5;
    u_.feu.value = 0;
    if (u < 1) return;
    o.ph = 'attend';
    o.t = 0;
    o.y = vit.q.rotation.z = 0;
    vit.ecrase.v -= 4.6;
    vit.choc.v += 3;
    vit.zoom.v += 0.7;
    vit.ble.v += 6;
    A.poseCaisse(o.k);
    rumble(0.7, 0.3, 120);
    poussiere(14, 1);
    for (let i = 0; i < 22; i++)
      miette(
        sr() * 0.5,
        vit.base + 0.02,
        -LOIN + 0.3,
        sr() * 2.4,
        rnd(0.4, 1.8),
        0.4,
        rnd(0.05, 0.11),
        0.008,
        PAILLE_[i % 3],
        1.4,
        rnd(0.5, 1.1)
      );
    dirOuverture();
  }
  if (o.voile && o.ph !== 'tombe' && o.voile.visible) {
    // le vent emporte la voile
    o.vu += dt;
    const k = min(1, o.vu / 1.1);
    o.voile.scale.set(1, 1 - 0.45 * k, 1);
    o.voile.position.set(-0.3 * k - 2.9 * k * k, 0.41 + 0.22 * sin(k * PI), -0.7 * k);
    o.voile.rotation.set(0, 0, 1.1 * k);
    o.voile.visible = k < 1;
  }
  if (o.ph === 'attend') {
    // elle remue toute seule, de plus en plus
    if (o.t > 1.5) {
      o.t = 0;
      vit.penche.v += sr() * (0.7 + o.coups * 0.9);
    }
    const k = o.coups / 3,
      pu = 0.85 + 0.15 * sin(vit.t * 5);
    // la couleur de ce qu'elle contient ne se devine qu'au deuxième coup
    g.userData.coeur.material.color.set(o.coups > 1 ? c : '#ffd98f').multiplyScalar(0.08 + k * 1.5 * pu);
    u_.ray.value = damp(u_.ray.value, 0.35 + k * 0.5, 6, dt);
    u_.feu.value = damp(u_.feu.value, [0, 0.42, 0.72][o.coups] * pu, 12, dt);
    u_.c.value.lerp(_coul.set(o.coups > 1 ? c : '#c9a45a'), 1 - exp(-6 * dt));
    vit.lampe.intensity = damp(vit.lampe.intensity, k * 5, 8, dt);
    vit.lampe.color.set(o.coups > 1 ? c : '#ffc070');
    return;
  }
  // elle a cédé
  abattre(o, dt);
  const T0 = devoile(o.r),
    s = ajuster(o.arme),
    haut = 0.2;
  u_.ec.value *= exp(-6.5 * dt);
  u_.c.value.lerp(_coul.set(c), 1 - exp(-9 * dt));
  u_.ray.value = damp(u_.ray.value, o.dit ? 1.05 + o.r * 0.13 : 0.9, 7, dt);
  u_.feu.value = damp(u_.feu.value, o.dit ? 0.34 : 1.15, o.dit ? 2.2 : 9, dt);
  vit.lampe.intensity = damp(vit.lampe.intensity, o.dit ? 0 : 6, o.dit ? 2 : 8, dt);
  if (o.ph === 'casse') {
    // elle monte en tournant, à contre-jour
    const u = clamp((o.t - 0.1) / (T0 - 0.1), 0, 1),
      e = 1 - (1 - u) ** 3,
      k = min(1, max(0, o.t - T0) / DURE.suite);
    vit.tourne = vit.va = 0;
    o.arme.visible = o.t > 0.1;
    o.arme.scale.setScalar(s * lerp(0.2, 0.9, e) * (o.dit ? lerp(1.11, 1 / 0.9, k) : 1));
    o.arme.rotation.set(0, (1 - e) * -7.6, (1 - e) * 0.75);
    o.arme.position.set(0, lerp(vit.base + 0.3, haut, e), -LOIN);
    if (o.t >= T0 && !o.dit) devoiler(o);
    if (k >= 1) {
      o.ph = 'montre';
      vit.t0 = vit.t;
    }
    return;
  }
  const t = vit.t - vit.t0;
  o.arme.scale.setScalar(s);
  o.arme.position.set(0, haut + sin(t * 1.3) * 0.018, -LOIN);
  o.arme.rotation.set(sin(t * 0.7) * 0.05, vit.tourne + sin(t * 0.55) * 0.3, 0);
}
