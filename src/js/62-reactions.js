/* ---------- réactions aux impacts : titubement, chute, casque et arme qui volent ---------- */
// ralenti sur une élimination. h : durée tenue, o : retour, en secondes réelles ; k : vitesse au plus lent ; a : intensité de 0 à 1 ; f : vitesse du moment
const slo = {t: 0, T: 0, h: 0, k: 1, a: 0, f: 1, e: -9, i: 1}; // i : force de l'effet à l'image
function slow_(h, o, k, i = 1) {
  const m = 1.5, // la longueur du ralenti, la même pour tout le monde
    q = tm - slo.e < 1.6 ? 0.6 : 1;
  h *= m * q;
  o *= m;
  // un ralenti déjà en cours n'est jamais raccourci
  if (slo.t < slo.T && slo.h - slo.t > h) return;
  slo.t = slo.a > 0.5 ? 0.05 : 0;
  slo.h = h;
  slo.T = h + o;
  slo.k = k;
  slo.i = i;
  if (!jeu.multi) A.ralenti(h, o);
}
function slowReset() {
  slo.t = slo.T = slo.a = 0;
  slo.f = 1;
  slo.e = -9;
  A.vit = 1;
}
// transforme le temps réel d'une image en temps de jeu
function slowTick(raw, vrai = raw) {
  if (state === 'pause') return raw;
  if (state !== 'play') {
    if (slo.T) slowReset();
    return raw;
  }
  if (slo.t < slo.T) {
    slo.t += min(vrai, 0.2); // l'horloge réelle, même si l'image rame
    slo.a = smooth(0, 0.05, slo.t) * (1 - smooth(slo.h, slo.T, slo.t));
    if (slo.t >= slo.T) {
      slo.a = slo.T = slo.t = 0;
      slo.e = tm;
    }
  } else slo.a = 0;
  // entre amis, le temps est le même pour tous : seule l'image change, et rien que chez celui qui a tué
  if (jeu.multi) return raw;
  slo.f = slo.k ** slo.a;
  A.vit = lerp(1, 0.6, slo.a);
  return raw * slo.f;
}
const props = []; // objets projetés (casques, armes)
function fling(geo, src, v, l) {
  const m = new T.Mesh(geo, bm);
  src.updateWorldMatrix(true, false);
  src.matrixWorld.decompose(m.position, m.quaternion, m.scale);
  m.castShadow = true;
  scene.add(m);
  // on recentre l'objet pour qu'il tourne sur lui-même
  geo.boundingSphere || geo.computeBoundingSphere();
  const c = geo.boundingSphere.center,
    g = new T.Group();
  g.position.copy(m.localToWorld(c.clone()));
  g.quaternion.copy(m.quaternion);
  m.position.copy(c).multiplyScalar(-1).multiply(m.scale);
  m.quaternion.identity();
  g.add(m);
  scene.add(g);
  props.push({g, v, w: V(sr() * 9, sr() * 6, sr() * 9), l, n: 0});
  if (props.length > 14) scene.remove(props.shift().g);
}
function upProps(dt) {
  const d = auRalenti(dt);
  lent_.t = max(0, lent_.t - dt);
  dt = d;
  for (let i = props.length; i--;) {
    const p = props[i];
    p.l -= dt;
    if (p.l <= 0) {
      scene.remove(p.g);
      props.splice(i, 1);
      continue;
    }
    p.v.y -= 13 * dt;
    p.g.position.addScaledVector(p.v, dt);
    const h = H(p.g.position.x, p.g.position.z) + 0.09;
    if (p.g.position.y < h) {
      p.g.position.y = h;
      if (p.v.y < -1.2) {
        if (p.n++ < 3) A.clatter(p.g.position, 0.5 / p.n);
        p.v.y *= -0.34;
        p.v.x *= 0.6;
        p.v.z *= 0.6;
        p.w.multiplyScalar(0.55);
      } else {
        p.v.set(0, 0, 0);
        p.w.multiplyScalar(exp(-12 * dt));
      }
    }
    p.g.rotation.x += p.w.x * dt;
    p.g.rotation.y += p.w.y * dt;
    p.g.rotation.z += p.w.z * dt;
  }
}
// touché mais vivant : le tir s'interrompt, le corps encaisse selon la zone
Bot.prototype.flinch = function (z, imp, d) {
  const q = min(1.7, d / 30),
    f = imp.x * -sin(this.yaw) + imp.z * -cos(this.yaw),
    s = imp.x * cos(this.yaw) - imp.z * sin(this.yaw),
    n = hypot(f, s) || 1;
  if (z === 'leg') {
    this.limp = 2.6;
    this.dipv = -2.4 * q;
    this.fx.v -= 2.2 * q;
  } else {
    const k = z === 'head' ? 8 : 5;
    this.fx.v += (-f / n) * k * q;
    this.fz.v += (-s / n) * k * q + sr() * 2;
    this.tw.v += (random() < 0.5 ? -1 : 1) * rnd(3, 6) * q;
    this.dipv = -0.9 * q;
  }
  this.stg = max(this.stg || 0, (0.22 + 0.2 * q) * (1 - 0.35 * TIR.esquive));
  this.fc = max(this.fc, (0.28 + 0.22 * q) * (1 - 0.4 * TIR.esquive));
  this.duck_();
  this.bu = 0;
  this.ag = max(0, this.ag - 0.8);
  this.v.x += imp.x * 0.16 * q;
  this.v.z += imp.z * 0.16 * q;
};
// sous le feu du joueur : un pas de côté vif, plus d'immobilité
Bot.prototype.duck_ = function () {
  if (this.dummy || this.w === FIST) return;
  if (!(this.ev > 0)) this.evs = random() < 0.5 ? -1 : 1;
  this.ev = max(this.ev || 0, (0.7 + random() * 0.7) * TIR.esquive);
};
// aveuglé : des étoiles tournent autour de la tête
Bot.prototype.etoiles = function (dt) {
  this.av = max(0, this.av - dt);
  this.tg = null;
  if ((this.et = (this.et || 0) - dt) > 0) return;
  this.et = 0.05;
  for (const k of [0, PI]) {
    const a = tm * 6 + k;
    fire.add(
      _p.set(this.p.x + cos(a) * 0.3, this.p.y + (this.ca > 0.5 ? 0.6 : this.cr ? 1.5 : 2.02) + 0.05 * sin(a * 2), this.p.z + sin(a) * 0.3),
      0,
      0.05,
      0,
      0.3,
      0.2,
      0.03,
      [1, 0.8, 0.25],
      1.6
    );
  }
};
// il titube au hasard, et tire parfois devant lui sans rien voir
Bot.prototype.tituber = function (dt) {
  if ((this.ti = (this.ti || 0) - dt) < 0) {
    this.ti = rnd(0.35, 0.9);
    this.ta = this.yaw + sr() * 2.4;
    this.cr = random() < 0.3 ? 1 : 0;
    this.bu = this.w !== FIST && !BW[this.w].n && random() < 0.4 ? floor(rnd(2, 5)) : 0;
  }
  let a = this.ta - this.yaw;
  a = atan2(sin(a), cos(a));
  this.yaw += a * (1 - exp(-4 * dt));
  this.pt = -0.3;
  if (this.bu > 0 && (this.fc -= dt) < 0) {
    this.bu--;
    this.fc = max(0.12, BW[this.w].c);
    this.fire({p: V(this.p.x - sin(this.yaw) * 12, this.p.y + rnd(-1, 2), this.p.z - cos(this.yaw) * 12), v: V()}, 12);
  }
  this.dir.set(-sin(this.yaw), 0, -cos(this.yaw));
  return this.cr ? 0 : 1.3;
};
// mort : bascule physique autour des pieds, plus ou moins projetée
Bot.prototype.drop = function (z, imp) {
  const f = imp.x * -sin(this.yaw) + imp.z * -cos(this.yaw),
    s = imp.x * cos(this.yaw) - imp.z * sin(this.yaw),
    n = hypot(f, s) || 1,
    run = hypot(this.v.x, this.v.z),
    pw = clamp(n / 4.5, 0.5, 2.2);
  // tête : les jambes lâchent d'un coup ; sinon le corps part avec la balle ou son élan
  this.crum = z === 'head' ? 1 : random() < 0.35 ? 0.75 : random() * 0.3;
  let a = -f / n,
    b = -s / n;
  if (run > 3 && z !== 'head' && random() < 0.7) {
    a = -1;
    b = sr() * 0.35;
  }
  a += sr() * 0.25;
  b += sr() * 0.4;
  const l = hypot(a, b);
  this.fd = [a / l, b / l];
  this.th_ = 0.05;
  this.om = z === 'head' ? 0.5 : 0.6 + pw * 0.95 + run * 0.14;
  this.hitG = 0;
  this.tw0 = sr() * 1.1;
  const sc = imp.y > 1 ? 1 : 0.32;
  this.v.set(this.v.x * 0.5 + imp.x * sc, 0, this.v.z * 0.5 + imp.z * sc);
  this.pop = imp.y > 1 ? imp.y * 0.8 : 0;
  this.py = 0;
  this.fx.v += a * -6;
  this.fz.v += b * -5;
  this.kn = 0;
  if (z === 'head') {
    this.hel.visible = false;
    fling(this.hel.geometry, this.hel, V(imp.x * 0.7 + sr(), rnd(2.6, 4.2), imp.z * 0.7 + sr()), 9);
  }
  if (this.gun.visible) {
    this.gun.visible = false;
    // au butin, l'arme se ramasse : elle est posée à côté du corps
    if (!jeu.butin && this.w !== FIST)
      fling(this.gun0 || this.gun.geometry, this.gun, V(imp.x * 0.35 + sr() * 1.4, rnd(1, 2.4), imp.z * 0.35 + sr() * 1.4), 9);
  }
};
Bot.prototype.fallStep = function (dt) {
  this.kn = min(this.crum, this.kn + dt * 3.6);
  this.om += (2.6 + 7.5 * sin(min(1.5, this.th_))) * dt * (0.75 + 0.5 * this.crum);
  this.th_ += this.om * dt;
  const E = 1.5;
  if (this.pop || this.py > 0) {
    this.pop -= 13 * dt;
    this.py = max(0, this.py + this.pop * dt);
    if (this.py === 0) this.pop = 0;
  }
  if (this.th_ > E) {
    this.th_ = E;
    if (!this.hitG) {
      this.hitG = 1;
      A.thud(this.p, min(1, this.om / 6));
      this.fx.v += this.fd[0] * 3.4;
      _p.set(this.p.x - sin(this.yaw) * -this.fd[0] * 0.9, this.p.y + 0.1, this.p.z - cos(this.yaw) * -this.fd[0] * 0.9);
      for (let i = 0; i < 9; i++)
        smoke.add(_p, sr() * 1.7, rnd(0.2, 0.7), sr() * 1.7, rnd(0.5, 1.1), 0.2, rnd(0.7, 1.3), COL.dirt, 0.4, 0.2, 2.6);
    }
    this.om *= this.om > 1.2 ? -0.2 : 0;
  }
  const q = this.th_;
  this.b.rotation.x = this.fd[0] * q;
  this.b.rotation.z = this.fd[1] * q;
  this.b.position.y = 0.15 * sin(min(q, 1.5)) + this.py;
  const k = this.kn;
  this.l[0].scale.y = 1 - k * 0.45;
  this.l[1].scale.y = 1 - k * 0.52;
  this.l[0].position.y = this.l[1].position.y = 0.93 - k * 0.46;
  this.up.position.y = 0.92 - k * 0.46;
  this.l[0].rotation.x = k * 0.9 + 0.25 * sin(q);
  this.l[1].rotation.x = -k * 0.3 + 0.4 * sin(q);
  this.up.rotation.x = clamp(this.fx.up(dt), -0.9, 0.9) - k * 0.35 * (1 - q / E);
  this.up.rotation.z = clamp(this.fz.up(dt), -0.7, 0.7);
  this.up.rotation.y = damp(this.up.rotation.y, this.tw0 * 0.5, 5, dt);
  const m = max(0, 1 - dt * (this.hitG ? 7 : 1.6));
  this.p.x += this.v.x * dt;
  this.p.z += this.v.z * dt;
  this.v.x *= m;
  this.v.z *= m;
  // le sol sous le corps, étage ou toit compris : sinon il s'enfonce jusqu'à la rue
  this.p.y = damp(this.p.y, move(this, 0.3, 0.6), 14, dt);
};
/* côté joueur : rien à l'écran ni dans la manette ne dit qu'une balle a touché, il faut le voir et l'entendre ; seul un kill se remarque */
function onHit(e, k, h) {
  A.flesh(e.p, h);
  if (h) A.helm(e.p);
  if (k) onKill(e, h);
}
// arme, dist : entre amis seulement, pour le carton qui annonce l'élimination
function onKill(e, h, arme, dist) {
  if (!jeu.multi) rumble(h ? 0.75 : 0.5, 0.7, h ? 150 : 110);
  me.punch = max(me.punch || 0, jeu.multi ? (h ? 3.4 : 2.4) : h ? 2.4 : 1.5);
  // éliminations enchaînées
  const n = (me.cb = tm - (me.ct ?? -9) < 4.5 ? (me.cb || 1) + 1 : 1);
  me.ct = tm;
  // plus l'élimination compte, plus le temps s'étire : tête, série, dernier ennemi ; hors du regard, à peine un accroc
  const vx = e.p.x - cam.position.x,
    vz = e.p.z - cam.position.z,
    vu = (-sin(me.yaw) * vx - cos(me.yaw) * vz) / (hypot(vx, vz) || 1) > 0.6,
    der = (zone.on || jeu.equipe) && !bots.some(b => !b.dead && b !== e && foe(b, me));
  jeu.multi
    ? abattu(e, h, n, arme, dist)
    : der
      ? slow_(1.3, 0.8, 0.2)
      : !vu
        ? slow_(0.08, 0.2, 0.45, 0.35)
        : h || n > 2
          ? slow_(0.6, 0.48, 0.24)
          : slow_(0.4, 0.42, 0.3);
  A.kill(h, n);
}
/* entre amis, le temps ne peut pas ralentir : c'est le corps de la victime qui tombe au ralenti, chez celui qui l'a eue, pendant que
   l'image se resserre, que le monde s'étouffe un instant, et qu'un carton annonce qui, comment et de combien */
const lent_ = {t: 0, T: 1};
// part du temps qui passe pour les corps et les objets projetés : presque arrêté, puis de plus en plus vite
const auRalenti = dt => (lent_.t > 0 ? dt * lerp(0.36, 1, smooth(0.3, 1, 1 - lent_.t / lent_.T)) : dt);
const COMBOS = ['', '', 'Doublé', 'Triplé', 'Quadruplé', 'Carnage'];
function abattu(e, h, n, arme, dist) {
  me.vs = (me.vs || 0) + 1;
  slow_(h || n > 1 ? 0.3 : 0.22, 0.34, 1, h || n > 1 ? 1 : 0.85);
  lent_.t = lent_.T = h ? 0.7 : 0.55;
  e.lent = 1;
  // deux coups dans la manette, comme un cœur
  rumble(1, 0.8, 90);
  apres(0.17, () => rumble(h ? 0.8 : 0.5, 0.4, 130));
  shake(h ? 0.2 : 0.13);
  // le casque vole à tous les coups, la poussière monte de l'endroit touché
  if (!h && e.hel && e.hel.visible && e.hel.parent) {
    e.hel.visible = false;
    fling(e.hel.geometry, e.hel, V(sr() * 1.6, rnd(2.4, 3.6), sr() * 1.6), 9);
  }
  const d = V(e.p.x - me.p.x, 0, e.p.z - me.p.z).normalize(),
    p = V(e.p.x, e.p.y + (h ? 1.62 : 1.2), e.p.z).addScaledVector(d, -0.3);
  // en éventail, du côté du tireur : derrière le corps, on n'en verrait rien
  for (let i = 0; i < 30; i++) {
    const a = sr() * 3.4,
      b = rnd(-1.2, 0.8),
      x = -d.z * a + d.x * b,
      z = d.x * a + d.z * b;
    if (i < 14)
      smoke.add(
        p,
        x * 0.7,
        rnd(-0.3, 1.8),
        z * 0.7,
        rnd(0.45, 1),
        0.14,
        rnd(0.5, 0.95),
        i % 3 ? [0.8, 0.73, 0.6] : COL.dirt,
        0.6,
        0.5,
        2.8
      );
    else fire.add(p, x * 1.7, rnd(-0.5, 5), z * 1.7, rnd(0.2, 0.55), 0.1, 0.01, [1, 0.74, 0.42], 1.7, 10, 1);
  }
  A.abattu(h, n);
  carton(e, h, n, arme, dist);
}
// le carton : la silhouette de l'arme, le nom, et ce que le coup avait de particulier
let carton_ = 0;
function carton(e, h, n, arme, dist) {
  const c = $('tue'),
    gre = arme === GRENADE,
    w = W[arme],
    o = gre ? OMBRE_GREN : w ? ombre(arme, null, w.melee && w.hab) : OMBRE_TETE,
    im = el('i', 'ki'),
    dit = [h ? 'en pleine tête' : gre ? 'à la grenade' : '', dist >= 8 && !gre ? `à ${Math.round(dist)} m` : ''].filter(Boolean).join(', '),
    serie = n > 1 ? COMBOS[min(n, 5)] : me.vs > 2 ? `${me.vs} d’affilée` : '';
  im.style.setProperty('--m', `url('${o.m}')`);
  im.style.setProperty('--k', o.k);
  const t = el('div', 'tn');
  t.append(im, el('b', '', e.name || 'Un joueur'));
  c.replaceChildren(t);
  if (dit) c.append(el('span', '', dit[0].toUpperCase() + dit.slice(1)));
  if (serie) c.append(el('em', '', serie));
  c.hidden = false;
  // relance l'animation même si le carton d'avant est encore là
  c.classList.remove('va');
  void c.offsetWidth;
  c.classList.add('va');
  clearTimeout(carton_);
  carton_ = setTimeout(() => (c.hidden = true), 1900);
}
function splash(p, d, e, z, big) {
  // poussière du tissu, voile bref, étincelles sur une plaque
  const ar = e.ar > 0 && z === 'body';
  for (let i = 0; i < (big ? 9 : 6); i++)
    smoke.add(
      p,
      -d.x * rnd(0.6, 2.6) + sr() * 1.1,
      rnd(-0.2, 1.3),
      -d.z * rnd(0.6, 2.6) + sr() * 1.1,
      rnd(0.25, 0.6),
      0.05,
      rnd(0.28, 0.5),
      [0.62, 0.54, 0.4],
      0.5,
      1.2,
      3.5
    );
  if (ar || z === 'head')
    for (let i = 0; i < 8; i++)
      fire.add(
        p,
        -d.x * rnd(1, 5) + sr() * 3,
        rnd(0, 4),
        -d.z * rnd(1, 5) + sr() * 3,
        rnd(0.1, 0.28),
        0.04,
        0.01,
        [1, 0.8, 0.5],
        1.4,
        12,
        1
      );
  if (ar) {
    A.mat(p, 'metal');
    return;
  }
  for (let i = 0; i < (big ? 10 : 7); i++)
    smoke.add(
      p,
      d.x * rnd(0.8, 4.2) + sr() * 0.8,
      rnd(-0.3, 1.2),
      d.z * rnd(0.8, 4.2) + sr() * 0.8,
      rnd(0.18, 0.42),
      0.05,
      rnd(0.2, 0.42),
      COL.flesh,
      0.62,
      2.5,
      3.2
    );
  if (castWorld(p, d, 3)) {
    const q = p.clone().addScaledVector(d, hitR.t);
    decal(stain, q, hitR.n.clone(), rnd(0.25, 0.5) * (big ? 1.4 : 1), hitR.b);
  }
}
const stain = dec(
  40,
  tex(64, g => {
    g.clearRect(0, 0, 64, 64);
    for (let i = 0; i < 26; i++) {
      const a = R() * 6.3,
        r = R() ** 1.6 * 26,
        s = (1 - r / 30) * 5 + 0.7;
      g.fillStyle = `rgba(58,14,11,${0.35 + R() * 0.4})`;
      g.beginPath();
      g.arc(32 + cos(a) * r, 32 + sin(a) * r, s, 0, 7);
      g.fill();
    }
  })
);
/* cibles d'acier du stand */
const plates = [
  [-5, 70, 0.24],
  [5.2, 57, 0.26],
  [-2.6, 40, 0.28],
  [4.4, 24, 0.3],
  [-5, -4, 0.32],
  [5, -34, 0.36],
  [-3.6, -66, 0.42]
].map(([x, z, r]) => {
  x += LX;
  const y = H(x, z) + 1.45,
    g = new T.Group();
  g.position.set(x, y + r + 0.12, z);
  const st = new Mk()
    .add(cy(0.03, r * 2 + 0.7), S('#7d6644', 0.9, 0), 0, 0.03, 0, 0, PI / 2)
    .add(cy(0.03, 1.7 + r), S('#7d6644', 0.9, 0), -r - 0.32, -0.8, 0, PI / 2)
    .add(cy(0.03, 1.7 + r), S('#7d6644', 0.9, 0), r + 0.32, -0.8, 0, PI / 2)
    .out();
  st.position.copy(g.position);
  st.traverse(o => {
    if (o.isMesh) o.castShadow = true;
  });
  MA.g.add(st);
  const m = new T.MeshStandardMaterial({
      color: C('#e8e6de'),
      roughness: 0.55,
      metalness: 0.3,
      emissive: C('#ffb27a'),
      emissiveIntensity: 0
    }),
    d = new T.Mesh(cy(r, 0.025, r, 28), m);
  d.position.y = -r - 0.12;
  d.castShadow = true;
  const c = new Mk()
    .add(cy(0.006, 0.14), gm, -r * 0.5, -0.07, 0, PI / 2)
    .add(cy(0.006, 0.14), gm, r * 0.5, -0.07, 0, PI / 2)
    .add(cy(r * 0.36, 0.028, r * 0.36, 24), S('#c8402c', 0.6, 0.2), 0, -r - 0.12, 0)
    .out();
  g.add(d, c);
  MA.g.add(g);
  return {g, m, x, y, z, r, s: new Sp(26, 1.5), f: 0};
});
function hitPlate(o, d, mx) {
  for (const p of plates) {
    const t = (p.z - o.z) / (d.z || 1e-6);
    if (t < 0 || t > mx) continue;
    const x = o.x + d.x * t - p.x,
      y = o.y + d.y * t - p.y;
    if (x * x + y * y < p.r * p.r) {
      p.t = t;
      p.c = hypot(x, y) < p.r * 0.36;
      return p;
    }
  }
  return null;
}
function ring(p, b, d, w) {
  p.s.v += Math.sign(d.z) * -(w && w.cal ? 9 : w && w.pel ? 2.4 : 4.6);
  p.f = 1;
  A.gong(V(p.x, p.y, p.z), p.r, p.c);
  const q = b.p.clone();
  for (let i = 0; i < 14; i++)
    fire.add(q, sr() * 5, sr() * 4 + 1, -d.z * rnd(1, 6), rnd(0.12, 0.4), 0.05, 0.01, [1, 0.75, 0.4], 1.5, 11, 1);
  if (b.o === me) me.hits++;
}
function upPlates(dt) {
  for (const p of plates) {
    p.g.rotation.x = clamp(p.s.up(dt), -1.2, 1.2);
    p.f = max(0, p.f - dt * 4);
    p.m.emissiveIntensity = p.f * 1.4;
  }
}
/* sons d'impact */
Object.assign(A, {
  vit: 1,
  // le monde s'étouffe, l'écho du coup s'étire, un grave descend, puis tout remonte
  ralenti(h, o) {
    if (!this.c) return;
    const c = this.c,
      t = c.currentTime,
      f = this.ear.frequency;
    if (f.value > 8000) {
      f.cancelScheduledValues(t);
      f.setValueAtTime(f.value, t);
      f.setTargetAtTime(300, t, 0.022);
      f.setTargetAtTime(20000, t + h, o * 0.55);
    }
    for (const q of this.lt || []) {
      const p = q.s.playbackRate,
        v = p.value;
      p.cancelScheduledValues(t);
      p.setTargetAtTime(v * 0.5, t, 0.05);
      p.setTargetAtTime(v, t + h, o * 0.4);
    }
    const m = min(1, 0.55 + h * 0.6);
    this.tone(t, 0.55 + h * 0.5, 0.34 * m, 118, 34, 'sine', this.mix);
    this.sub(t, 0.85 * m, 50, 0.5 + h * 0.4);
    this.noise(t, 0.3, 0.22 * m, 'lowpass', 1500, 110, 0.8, this.mix);
    const s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.nb;
    s.loop = true;
    b.type = 'bandpass';
    b.Q.value = 1.1;
    b.frequency.setValueAtTime(240, t + h * 0.6);
    b.frequency.exponentialRampToValueAtTime(2300, t + h + o * 0.7);
    g.gain.setValueAtTime(0, t);
    g.gain.setValueAtTime(0.0001, t + h * 0.6);
    g.gain.exponentialRampToValueAtTime(0.08 * m, t + h + o * 0.45);
    g.gain.linearRampToValueAtTime(0, t + h + o * 0.8);
    s.connect(b);
    b.connect(g);
    g.connect(this.mix);
    s.start(t + h * 0.6);
    s.stop(t + h + o);
  },
  kill(h, n) {
    if (!this.c) return;
    const t = this.c.currentTime + 0.06,
      o = this.gun,
      q = min(1.6, 1 + (n - 1) * 0.12);
    this.tone(t, 0.13, 0.5, 150 * q, 58, 'sine', o);
    this.noise(t, 0.06, 0.4, 'lowpass', 1700, 250, 1, o);
    this.tone(t + 0.015, 0.2, 0.13, h ? 1320 * q : 880 * q, 0, 'triangle', o);
    if (h) this.tone(t + 0.03, 0.32, 0.07, 1980 * q, 0, 'sine', o);
  },
  // entre amis : un coup sourd qui coupe le souffle du monde un quart de seconde, un grave qui descend, et du métal pour la tête
  abattu(h, n) {
    if (!this.c) return;
    const t = this.c.currentTime,
      f = this.ear.frequency,
      q = min(1.5, 1 + (n - 1) * 0.12),
      o = this.gun;
    if (f.value > 8000) {
      f.cancelScheduledValues(t);
      f.setValueAtTime(f.value, t);
      f.setTargetAtTime(h ? 260 : 420, t, 0.012);
      f.setTargetAtTime(20000, t + 0.2, 0.16);
    }
    this.sub(t, 1, 54, 0.45);
    this.tone(t, 0.42, 0.42, 128, 36, 'sine', this.mix);
    this.noise(t, 0.05, 0.7, 'lowpass', 3200, 300, 1, o);
    this.smp('choc_corps', o, t, 0.8, 0.72);
    this.smp('grave', o, t, 0.35, 1.15, 0.7);
    // le monde revient dans une aspiration
    this.noise(t + 0.2, 0.32, 0.09, 'bandpass', 500, 2600, 1, this.mix);
    if (h) {
      this.smp('cloche_acier', o, t + 0.02, 0.5, 1.25 * q, 0.9);
      this.tone(t + 0.02, 0.5, 0.1, 990 * q, 985 * q, 'triangle', o);
    }
    // une série monte d'un ton à chaque fois
    if (n > 1) for (let i = 0; i < min(n, 5); i++) this.tone(t + 0.1 + i * 0.07, 0.16, 0.1, 440 * 1.122 ** (i * 2), 0, 'triangle', o);
  },
  helm(p) {
    if (!this.c) return;
    const {o, t} = this.at(p);
    this.smp('choc_metal', o, t, 1, rnd(1.3, 1.6), 0.4);
    this.smp('cloche_acier', o, t, 0.35, rnd(1.5, 1.8), 0.35);
    for (const [f, d, g] of [
      [610, 0.09, 0.7],
      [1420, 0.12, 0.5],
      [2650, 0.07, 0.35]
    ])
      this.tone(t, d, g, f * rnd(0.95, 1.05), f * 0.93, 'triangle', o);
    this.noise(t, 0.02, 0.9, 'highpass', 2500, 0, 1, o);
  },
  thud(p, v) {
    if (!this.c) return;
    const {o, t} = this.at(p);
    this.smp('choc_corps', o, t, v + 0.3, rnd(0.6, 0.75));
    this.smp('choc_terre', o, t + 0.02, v + 0.2, rnd(0.8, 1));
    this.smp('tissu', o, t + 0.03, 0.5, 0.9);
    this.smp('sangle', o, t + 0.05, 0.25, 1);
    this.noise(t, 0.16, v + 0.2, 'lowpass', 420, 90, 1, o);
    this.tone(t, 0.12, 0.9 * v + 0.2, 92, 42, 'sine', o);
    for (let i = 0; i < 3; i++) this.noise(t + 0.02 + i * rnd(0.03, 0.06), 0.03, 0.35, 'bandpass', rnd(1500, 3200), 0, 3, o);
  },
  clatter(p, v) {
    if (!this.c) return;
    const {o, t} = this.at(p);
    this.smp('metal_tombe', o, t, v * 1.6, rnd(1, 1.25));
    this.smp('clic', o, t + 0.05, v, 0.7);
    for (let i = 0; i < 2; i++) {
      this.noise(t + i * 0.035, 0.04, v * 1.3, 'bandpass', rnd(1300, 2600), 700, 3, o);
      this.tone(t + i * 0.035, 0.05, v * 0.7, rnd(700, 1500), 500, 'triangle', o);
    }
  },
  gong(p, r, c) {
    if (!this.c) return;
    const {o, t} = this.at(p),
      f = 430 / (r / 0.28);
    this.smp('cloche_acier', o, t, c ? 1 : 0.8, clamp(0.28 / r, 0.7, 1.6));
    this.noise(t, 0.03, 1.3, 'bandpass', 3200, 1400, 1.4, o);
    for (const [k, d, g] of [
      [1, 1.5, 0.55],
      [2.32, 1.1, 0.42],
      [3.9, 0.7, 0.34],
      [5.7, 0.4, 0.26],
      [8.1, 0.22, 0.2]
    ])
      this.tone(t, d, g * (c ? 1.25 : 1), f * k * rnd(0.995, 1.005), 0, 'sine', o);
  },
  ric(p) {
    if (!this.c) return;
    const {o, t} = this.at(p),
      f = rnd(1700, 3400);
    this.tone(t + 0.01, 0.42, 0.3, f, f * rnd(0.35, 0.6), 'sine', o);
    this.tone(t + 0.012, 0.38, 0.16, f * 1.51, f * 0.7, 'triangle', o);
  }
});
