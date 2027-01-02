/* ---------- grenades : explosive, fumigène, flash, et le pistolet éclairant (515-fusee.js) ; la roue pour choisir ---------- */
// c : compteur dans me ; k : sorte d'objet au sol ; t : retard en secondes ; v : vitesse ; r_ : rareté.
// L'ordre est celui de la roue : haut, gauche, droite, bas
const GREN = {
    gren: {n: 'Grenade', r: 'Explosive', c: 'gr', k: 'g', t: 2.6, d: 'Explose au bout de deux secondes et demie'},
    fumi: {n: 'Fumigène', r: 'Fumigène', c: 'fum', k: 'f', t: 1.5, d: 'Un nuage épais : personne ne voit à travers'},
    flash: {n: 'Grenade flash', r: 'Flash', c: 'fla', k: 'l', t: 1.4, d: 'Aveugle ceux qui la regardent, vous compris'},
    fusee: {
      n: 'Pistolet éclairant',
      r: 'Fusée',
      c: 'fus',
      k: 'e',
      t: 1.3,
      r_: 1,
      d: 'Une fusée dans le ciel : ceux qui sont dessous vous sont montrés'
    }
  },
  SORTES = Object.keys(GREN);
Object.assign(me, {gs: 'gren', av: 0, raf: 0});
const stock = id => me[GREN[id].c];
const texteGren = () =>
  jeu.stand ? GREN[me.gs].n : SORTES.some(id => stock(id) > 0) ? `${GREN[me.gs].n} ×${stock(me.gs)}` : 'pas de grenade';
function nade() {
  const id = me.gs;
  if (me.gt > 0 || me.dead || geler()) return;
  if (stock(id) <= 0) {
    A.click(700, 0.25, 0.05);
    gain(SORTES.some(q => stock(q) > 0) ? `Plus de ${GREN[id].n.toLowerCase()}` : 'Aucune grenade');
    return;
  }
  if (!jeu.stand) me[GREN[id].c]--;
  // la dernière est partie : on passe à une sorte qu'on a encore
  if (stock(id) <= 0) me.gs = SORTES.find(q => stock(q) > 0) || id;
  const tir = id === 'fusee';
  me.gt = tir ? 1.1 : 0.55;
  me.jT = 0.0001; // le geste, un peu plus long que l'attente
  me.jD = tir ? 1.2 : 0.85;
  me.jI = id;
  me.rel = 0;
  apres(tir ? 0.48 : 0.2, () => {
    if (me.dead) return;
    const d = V(0, 0.17, -1).normalize().transformDirection(cam.matrixWorld),
      p = cam.position.clone().addScaledVector(d, 0.4),
      v = d.clone();
    if (tir) {
      // elle sort du canon, sauf s'il est dans un mur, et va là où l'on regarde
      const b = boucheFusee(),
        l = b.distanceTo(cam.position);
      if (!castWorld(cam.position, b.clone().sub(cam.position).normalize(), l + 0.1)) p.copy(b);
      v.multiplyScalar(30).add(cam.position).sub(p).normalize();
    }
    v.multiplyScalar(tir ? 38 : 17).add(_p.set(me.vel.x * 0.5, 1.5, me.vel.z * 0.5));
    if (jeu.multi) direLance(id, p, v);
    throwN(me, p, v, id);
    if (!tir) return A.foot(0.25);
    A.fusee(p);
    rumble(0.5, 0.7, 140);
    shake(0.16);
    gun.po = 1;
    me.since = min(me.since, 1);
    for (let i = 0; i < 6; i++)
      fire.add(p, d.x * 7 + sr(), d.y * 7 + sr(), d.z * 7 + sr(), rnd(0.08, 0.2), 0.05, 0.01, [1, 0.7, 0.4], 1.5, 3, 2);
    for (let i = 0; i < 4; i++)
      smoke.add(
        p,
        d.x * i + sr() * 0.2,
        d.y * i + rnd(0.2, 0.6),
        d.z * i + sr() * 0.2,
        rnd(0.7, 1.3),
        0.05,
        rnd(0.3, 0.5),
        [0.88, 0.84, 0.8],
        0.35,
        0,
        2
      );
  });
  A.click(3800, 0.25, 0.03);
  hud();
}
const nades = [];
// l'objet qui vole, et qui reste au sol sous la fumée
function boite(id, p) {
  if (id === 'fusee') return braise(p);
  const m = new T.Group(),
    q = LM[GREN[id].k].clone();
  q.scale.setScalar(0.62);
  q.position.y = -0.062;
  m.add(q);
  m.position.copy(p);
  scene.add(m);
  return m;
}
// ami : lancée par un autre joueur ; elle vole ici aussi, mais c'est chez lui qu'elle éclate
function throwN(o, p, v, id = 'gren', ami = false) {
  nades.push({m: boite(id, p), v, o, id, t: GREN[id].t, ami});
}
// m : la grenade, si on l'avait déjà sous les yeux
function eclater(id, p, o, m) {
  if (id === 'fumi') return fumer(p, m || boite(id, p));
  if (id === 'fusee') return allumer(p, o, m);
  if (m) scene.remove(m);
  id === 'flash' ? eclat(p) : explode(p, o);
}
function upNades(dt) {
  for (let i = nades.length; i--;) {
    const n = nades[i];
    n.t -= dt;
    const fusee = n.id === 'fusee';
    n.v.y -= (fusee ? 5 : 12) * dt;
    if (fusee && n.t > 0) trainee(n);
    const l = n.v.length() * dt;
    if (l > 1e-4) {
      _v.copy(n.v).normalize();
      if (castWorld(n.m.position, _v, l + 0.06)) {
        n.m.position.addScaledVector(_v, max(0, hitR.t - 0.07));
        // la fusée s'ouvre là où elle cogne
        if (fusee) {
          n.m.position.addScaledVector(hitR.n, 0.25);
          n.v.set(0, 0, 0);
          n.t = min(n.t, 0);
        }
        const d = n.v.dot(hitR.n);
        n.v.addScaledVector(hitR.n, -1.42 * d).multiplyScalar(0.62);
        if (abs(d) > 1.5) A.mat(n.m.position, n.id === 'gren' ? 'dirt' : 'metal');
      } else n.m.position.addScaledVector(n.v, dt);
    }
    n.m.rotation.x += dt * min(9, 1 + n.v.length() * 2);
    // celle d'un ami attend qu'il dise où elle éclate ; sans nouvelles de lui, elle disparaît
    if (n.t > (n.ami ? -3 : 0)) continue;
    nades.splice(i, 1);
    const p = n.m.position.clone();
    if (n.ami) {
      scene.remove(n.m);
      continue;
    }
    if (jeu.multi) direEclat(n.id, p);
    eclater(n.id, p, n.o, n.m);
  }
  upNuees(dt);
  upFusees(dt);
}
function viderGren() {
  for (const n of nades) scene.remove(n.m);
  for (const c of nuees) scene.remove(c.m);
  nades.length = nuees.length = 0;
  viderFusees();
  me.av = 0;
  $('eclat').hidden = true;
  fermeRoue();
}

/* ---------- fumée : quelques grosses boules, les mêmes pour l'image et pour les yeux des ennemis ---------- */
// NUEES, BOUF : les mêmes nombres que dans l'image (16-image.js)
const NUEES = 4,
  BOUF = 18,
  EPAIS = 1.5, // opacité par mètre traversé
  DUREE = 15, // puis 4 secondes pour se dissiper
  nuees = [];
const tirage = n => {
  let g = 1 + (abs(n) % 2147483645);
  return () => (g = (g * 48271) % 2147483647) / 2147483647;
};
function fumer(p, m) {
  if (nuees.length >= NUEES) scene.remove(nuees.shift().m);
  const o = V(p.x, p.y + 0.9, p.z),
    c = {m, t: 0, b: [], d: 0, p: o, s: 0},
    // le hasard vient de l'endroit : entre amis, le nuage a la même forme pour tous
    hz = tirage(Math.round(p.x * 100) * 7919 + Math.round(p.y * 100) * 31 + Math.round(p.z * 100) * 104729),
    a0 = hz() * 6.28,
    // distance libre dans une direction
    libre_ = (v, l) => (castWorld(o, v, l) ? hitR.t : l);
  // le cœur, aussi gros que la pièce le permet, puis des bouffées tout autour, réparties en spirale
  let q = 2.9;
  for (let k = 0; k < 6; k++) q = min(q, libre_(V(cos(k * 1.047), 0, sin(k * 1.047)), 3) + 0.5);
  c.b.push({v: V(0, 0.6, 0), r: max(1.1, q), p: o.clone(), R: 0.2});
  for (let i = 1; i < BOUF; i++) {
    const y = (i - 0.5) / (BOUF - 1),
      a = a0 + i * 2.4,
      h = sqrt(1 - y * y) * 3.2,
      r = 1.25 + hz() * 0.5,
      v = V(cos(a) * h, y * 3 - 0.2, sin(a) * h),
      l = v.length();
    v.multiplyScalar(1 / l);
    // les murs l'arrêtent : dans une pièce, elle remplit la pièce
    const u = libre_(v, l + r),
      e = min(l, max(0, u - r * 0.5));
    c.b.push({v: v.multiplyScalar(e), r: u < l + r ? min(r, max(0.8, u - e + 0.3)) : r, p: o.clone(), R: 0.2});
  }
  nuees.push(c);
  A.fumi(p);
}
function upNuees(dt) {
  for (let i = nuees.length; i--;) {
    const c = nuees[i];
    c.t += dt;
    if (c.t > DUREE + 4) {
      scene.remove(c.m);
      nuees.splice(i, 1);
      continue;
    }
    const e = 1 - (1 - min(1, c.t / 1.6)) ** 3,
      f = smooth(DUREE, DUREE + 4, c.t);
    c.d = EPAIS * min(1, c.t / 0.4) * (1 - f);
    c.b.forEach((b, k) => {
      b.p.copy(c.p).addScaledVector(b.v, e * (1 + f * 0.25));
      b.p.y += f * 0.8 + 0.07 * sin(tm * 0.8 + k * 2);
      b.R = b.r * (0.25 + 0.75 * e) * (1 + 0.04 * sin(tm * 0.6 + k * 1.7)) * (1 - f * 0.3);
    });
    // le jet qui sort de la boîte
    if (c.t < DUREE - 3 && (c.s -= dt) < 0) {
      c.s = 0.09;
      smoke.add(c.m.position, sr() * 0.8, rnd(1.2, 2.4), sr() * 0.8, rnd(0.6, 1), 0.08, rnd(0.6, 1), [0.86, 0.86, 0.84], 0.6, 0, 1.5);
    }
  }
}
// épaisseur de fumée entre deux points : au-delà de CACHE, on ne voit plus rien
const CACHE = 2.6,
  _w = V();
function voile(a, b) {
  if (!nuees.length) return 0;
  _w.subVectors(b, a);
  const l = _w.length() || 1;
  _w.multiplyScalar(1 / l);
  let s = 0;
  for (const c of nuees)
    for (const q of c.b) {
      const x = q.p.x - a.x,
        y = q.p.y - a.y,
        z = q.p.z - a.z,
        h = x * _w.x + y * _w.y + z * _w.z,
        d = h * h - (x * x + y * y + z * z) + q.R * q.R;
      if (d <= 0) continue;
      const e = sqrt(d);
      s += max(0, min(l, h + e) - max(0, h - e)) * c.d;
    }
  return s;
}
// envoie la fumée à l'image, dans le repère de l'œil, de la plus loin à la plus proche
function imageNuees(U) {
  U.nn.value = nuees.length;
  if (!nuees.length) return;
  U.mw.value.setFromMatrix4(cam.matrixWorld);
  const l = [...nuees].sort((a, b) => b.p.distanceToSquared(cam.position) - a.p.distanceToSquared(cam.position));
  l.forEach((c, i) => {
    let R = 0;
    c.b.forEach((b, k) => {
      R = max(R, b.p.distanceTo(c.p) + b.R);
      _w.copy(b.p).applyMatrix4(cam.matrixWorldInverse);
      U.np.value[i * BOUF + k].set(_w.x, _w.y, _w.z, b.R);
    });
    _w.copy(c.p).applyMatrix4(cam.matrixWorldInverse);
    U.nb.value[i].set(_w.x, _w.y, _w.z, R);
    U.nd.value[i] = c.d;
  });
}

/* ---------- flash : tout blanc pour qui la regarde, un peu moins de dos, rien derrière un mur ---------- */
function eclat(p) {
  const q = V(p.x, p.y + 0.2, p.z),
    o = cam.position,
    d = q.distanceTo(o);
  boomL.color.copy(C('#fff4dc'));
  boomL.position.copy(q);
  boomL.intensity = 110;
  fire.add(q, 0, 0, 0, 0.16, 5, 2, [1, 0.97, 0.88], 2.4);
  for (let i = 0; i < 26; i++) fire.add(q, sr() * 11, rnd(-1, 9), sr() * 11, rnd(0.2, 0.6), 0.1, 0.02, [1, 0.95, 0.8], 1.7, 9, 1.4);
  for (let i = 0; i < 8; i++)
    smoke.add(q, sr() * 2.4, rnd(0.4, 1.6), sr() * 2.4, rnd(0.9, 1.8), 0.3, rnd(1.2, 2.2), [0.9, 0.9, 0.88], 0.45, -0.2, 2.2);
  let s = 0;
  if (!me.dead && !net.fin && d < 26 && los(q.clone(), o.clone())) {
    const f = _v
      .subVectors(q, o)
      .normalize()
      .dot(_n.set(0, 0, -1).transformDirection(cam.matrixWorld));
    s = clamp(1.3 - d / 20, 0, 1) * lerp(0.2, 1, smooth(-0.1, 0.7, f)) * exp(-voile(o, q) * 0.7);
    me.av = max(me.av, s * 3.2);
    me.sup = max(me.sup, s);
    if (s > 0.3) {
      gun.po = 1;
      rumble(0.6 * s, 0.9 * s, 260);
    }
  }
  A.flash(q, s);
  for (const b of bots) {
    // un ami calcule son éblouissement lui-même
    if (b.dead || b.off || b.net) continue;
    _p.set(b.p.x, b.p.y + (b.cr ? 1.15 : 1.6), b.p.z);
    const u = _p.distanceTo(q);
    if (u > 19 || !los(q.clone(), _p.clone())) continue;
    const f = u < 1 ? 1 : ((q.x - _p.x) * -sin(b.yaw) + (q.z - _p.z) * -cos(b.yaw)) / u,
      e = clamp(1.25 - u / 17, 0, 1) * lerp(0.4, 1, smooth(-0.2, 0.6, f)) * exp(-voile(q, _p) * 0.7);
    if (e < 0.12) continue;
    b.av = max(b.av || 0, 1 + e * 4);
    b.tg = null;
    b.bu = b.ag = 0;
    b.stg = max(b.stg || 0, 0.5);
    b.tw.v += sr() * 9;
    b.fx.v -= 4;
  }
}
// voile blanc à l'écran : plein au début, puis il s'efface
function upEclat(dt) {
  if (!(me.av > 0) && $('eclat').hidden) return;
  me.av = me.dead ? 0 : max(0, me.av - dt);
  const o = min(1, me.av / 1.4) ** 1.3;
  $('eclat').hidden = o < 0.01;
  $('eclat').style.opacity = o;
}

/* ---------- roue : tenir la touche de lancer pour choisir, un appui bref pour lancer ---------- */
// place de chaque sorte sur la roue, en degrés (0 à droite, 90 en bas)
const roue = {b: 0, t: 0, o: false, x: 0, y: 0, vu: false, aide: -99, el: null},
  ANG = [-90, 180, 0, 90];
function grenBas() {
  if (me.dead || roue.b || sacO) return;
  roue.b = 1;
  roue.t = performance.now();
}
function grenHaut() {
  if (!roue.b) return;
  roue.b = 0;
  roue.o ? fermeRoue() : nade();
}
function roueTick() {
  if (!roue.b) return;
  if (me.dead || sacO || state !== 'play') fermeRoue();
  else if (!roue.o && performance.now() - roue.t > 200) ouvreRoue();
}
function ouvreRoue() {
  roue.o = roue.vu = true;
  roue.x = roue.y = 0;
  roue.el || faireRoue();
  viserRoue(0, 0);
  $('roue').hidden = false;
  dessineRoue();
  A.click(1200, 0.3, 0.05);
}
function fermeRoue() {
  roue.b = 0;
  if (!roue.o) return;
  roue.o = false;
  $('roue').hidden = true;
  A.click(1700, 0.25, 0.03);
}
function choisir(id) {
  if (me.gs === id) return;
  me.gs = id;
  A.click(2200, 0.22, 0.02);
  hud();
  if (roue.o) dessineRoue();
}
// x, y : direction montrée, en pixels depuis le centre
function viserRoue(x, y) {
  const l = hypot(x, y),
    k = min(1, 62 / (l || 1));
  roue.x = x * k;
  roue.y = y * k;
  $('rpt').style.transform = `translate(${roue.x}px,${roue.y}px)`;
  $('rpt').style.opacity = l < 14 ? 0 : 1;
  if (l < 20) return;
  const u = SORTES.map((_, i) => (x * cos(ANG[i] * deg) + y * sin(ANG[i] * deg)) / l);
  choisir(SORTES[u.indexOf(max(...u))]);
}
const bougeRoue = (dx, dy) => viserRoue(roue.x + dx, roue.y + dy);
function faireRoue() {
  const R0 = 42,
    R1 = 98,
    pt = (r, a) => `${(r * cos(a * deg)).toFixed(1)} ${(r * sin(a * deg)).toFixed(1)}`,
    o = 180 / SORTES.length,
    part = a =>
      `<path d="M${pt(R1, a - o + 2)}A${R1} ${R1} 0 0 1 ${pt(R1, a + o - 2)}L${pt(R0, a + o - 4)}A${R0} ${R0} 0 0 0 ${pt(R0, a - o + 4)}Z"/>`;
  $('roue').insertAdjacentHTML('afterbegin', `<svg viewBox="-100 -100 200 200"><circle r="38"/>${ANG.map(part).join('')}</svg>`);
  roue.el = SORTES.map((id, i) => {
    const d = el('div', 'rq'),
      im = el('img');
    im.src = icone(id, 1);
    im.alt = '';
    d.append(im, el('span', '', GREN[id].r), el('b'));
    d.style.left = 50 + 35 * cos(ANG[i] * deg) + '%';
    d.style.top = 50 + 35 * sin(ANG[i] * deg) + '%';
    $('roue').append(d);
    return d;
  });
}
function dessineRoue() {
  const p = $('roue').querySelectorAll('path');
  SORTES.forEach((id, i) => {
    const n = stock(id),
      c = (id === me.gs ? 'on' : '') + (n > 0 ? '' : ' zero');
    p[i].setAttribute('class', c);
    roue.el[i].className = 'rq ' + c;
    roue.el[i].lastChild.textContent = jeu.stand ? '' : '×' + n;
  });
  $('rdes').textContent = GREN[me.gs].d;
}
// rappel de la touche, tant qu'on n'a pas ouvert la roue
const aideRoue = () =>
  roue.vu || tm - roue.aide > 11 || !SORTES.some(id => stock(id) > 0)
    ? ''
    : isT
      ? 'Gardez le doigt sur la grenade pour choisir laquelle'
      : `Maintenir ${K('grenade')} pour choisir la grenade`;

/* ---------- sons ---------- */
Object.assign(A, {
  fumi(p) {
    if (!this.c) return;
    const c = this.c,
      {o, t} = this.at(p, {g: 1.2, k: 0.1, life: 9000, rev: 0.4});
    this.noise(t, 0.1, 1, 'lowpass', 900, 160, 1, o);
    this.smp('clic', o, t, 0.6, 0.7);
    // le souffle, sourd, qui s'éteint avec la boîte
    const s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.nb;
    s.loop = true;
    f.type = 'lowpass';
    f.Q.value = 0.4;
    f.frequency.setValueAtTime(720, t);
    f.frequency.exponentialRampToValueAtTime(280, t + 7);
    g.gain.setValueAtTime(0.0008, t);
    g.gain.exponentialRampToValueAtTime(0.42, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.18, t + 2);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 7.5);
    s.connect(f);
    f.connect(g);
    g.connect(o);
    s.start(t);
    s.stop(t + 7.6);
  },
  // s : à quel point le joueur l'a prise en face (0 à 1)
  flash(p, s) {
    if (!this.c) return;
    const {o, t, d} = this.at(p, {g: 1.5, k: 0.05, air: 100, rev: 1}),
      n = this.c.currentTime;
    this.smp('explosion', o, t, 0.8, rnd(1.45, 1.6), 0.35);
    this.noise(t, 0.04, 1.2, 'highpass', 1500, 0, 0.6, o);
    this.noise(t, 0.3, 0.9, 'lowpass', 3000, 180, 0.7, o);
    this.tone(t, 0.13, 0.8, 230, 55, 'sine', o);
    this.sub(t, 0.8 / (1 + d * 0.07), 58, 0.26);
    if (s < 0.12) return;
    // oreilles bouchées, puis un sifflement léger qui s'en va
    const f = this.ear.frequency;
    f.cancelScheduledValues(n);
    f.setValueAtTime(lerp(3500, 260, s), n + d / 343);
    f.setValueAtTime(lerp(3500, 260, s), n + d / 343 + s * 1.5);
    f.exponentialRampToValueAtTime(20000, n + d / 343 + 1 + s * 3);
    this.tone(n + 0.05, 1.2 + s * 2.2, 0.035 * s, 2900, 2860, 'sine', this.mix);
  }
});
