/* ---------- 5 contre 5 : la tête des bots ---------- */
// Chacun a un rôle pour la manche : « prise » va au drapeau et y reste, « appui » le couvre d'un peu plus loin, « flanc » arrive par le côté.
// Les deux équipes pensent pareil, et paient les mêmes prix que le joueur ; seule leur adresse change, avec le rang (EQ.niv).
const VUE_EQ = 62, // jusqu'où l'on se voit
  ROLES = ['prise', 'appui', 'prise', 'flanc', 'appui'];
function ordres() {
  for (const q of [0, 1]) {
    const c = campDe(q),
      p = EQ.plan,
      l = melanger(EQ.gens.filter(e => e.eq === q && e !== me)),
      postes = melanger(p.postes[c].slice(0, 7)),
      places = melanger(p.tenir.slice(0, 10)),
      cotes = melanger([...p.flancs[c]]);
    l.forEach((b, i) =>
      Object.assign(b, {
        role: ROLES[i],
        poste: postes[i % (postes.length || 1)] || places[i],
        place: places[i % places.length],
        cote: cotes[0],
        etape: 0,
        but: null,
        dec: i * 0.11,
        patience: rnd(0, 9),
        chasse: null,
        jette: 0,
        soin: 0,
        gT: 0,
        gl: null,
        coince: 0,
        avance: 0,
        lent: rnd(0, 0.7) // tous ne partent pas au même instant
      })
    );
  }
}
// où aller, maintenant
Bot.prototype.decider = function () {
  const s = this.eq ? -1 : 1,
    g = EQ.g * s,
    nous = EQ.dedans[this.eq],
    eux = EQ.dedans[1 - this.eq],
    ecoule = TEMPS.manche - EQ.t,
    // il faut y être : ils le prennent, le temps presse, ou ils ne sont plus assez nombreux pour tenir
    presse = EQ.prolonge || (eux && !nous) || (EQ.t < 20 && g < 0.6) || (g < 0 && !nous),
    c = this.chasse;
  if (c && c.t > tm && !(nous === 1 && auDrapeau(this.p) < RAYON_DRAPEAU) && !(presse && auDrapeau(this.p) > 20)) return c;
  if (this.role === 'flanc' && !this.etape && this.cote && !(presse && ecoule > 14)) return this.cote;
  if (this.role === 'appui' && !presse && !(ecoule > 15 + this.patience && !nous)) return this.poste;
  return this.place;
};
// on l'a perdu de vue : on va voir là où il était
Bot.prototype.perdre = function (t) {
  if (t && !t.dead) this.chasse = {x: t.p.x, z: t.p.z, t: tm + rnd(2, 4.5)};
};
// un coup de feu : ceux d'en face tournent la tête
function bruitDe(e) {
  for (const b of EQ.gens) {
    if (b === me || b.dead || b.tg || b.eq === e.eq || random() > 0.16) continue;
    if (hypot(b.p.x - e.p.x, b.p.z - e.p.z) > 46) continue;
    b.alert = max(b.alert || 0, 1.3);
    b.garde = atan2(b.p.x - e.p.x, b.p.z - e.p.z);
    b.gT = 2.2;
  }
}
// plus l'un est adroit, plus son tir est serré ; on touche moins bien quelqu'un qui court, quelqu'un de loin, ou en courant soi-même
Bot.prototype.adresse = function (t, d) {
  return (
    lerp(1.55, 0.72, this.niv) *
    (t === me ? 1 : 1 + hypot(t.v.x, t.v.z) * 0.06) *
    (1 + max(0, d - 16) * 0.022) *
    (1 + hypot(this.v.x, this.v.z) * 0.05)
  );
};
const _rg = V();
// en plein échange, celui qui tient le drapeau ne quitte pas le cercle, et ceux qui y vont continuent d'avancer en tirant ; les autres se
// rapprochent jusqu'à être à portée
Bot.prototype.tenirBon = function (d) {
  const t = TERRAINS[monte_.v],
    x = t.x - this.p.x,
    z = t.z - this.p.z,
    r = hypot(x, z),
    va = this.role !== 'appui' || this.but !== this.poste;
  this.avance = 0;
  if (va && r < RAYON_DRAPEAU + 1 ? r > 3.5 : va && d > 13) {
    if (r < RAYON_DRAPEAU + 1 || !pente(EQ.plan.vers, this.p.x, this.p.z, _rg)) _rg.set(x, 0, z);
    _rg.normalize();
    // vers le mât, en restant face à l'autre
    this.fw = -sin(this.yaw) * _rg.x - cos(this.yaw) * _rg.z;
    this.mo = cos(this.yaw) * _rg.x - sin(this.yaw) * _rg.z;
    this.cr = 0;
    this.st = min(this.st, 0.45);
    this.avance = r > RAYON_DRAPEAU ? 1 : 0;
  } else if (d > BW[this.w].r * 0.8) {
    this.fw = 1.2;
    this.cr = 0;
  }
};
Bot.prototype.mission = function (dt) {
  const p = this.p;
  this.dir.set(0, 0, 0);
  if (EQ.phase !== 'jeu') {
    // on attend le départ en regardant autour de soi ; une manche gagnée se fête
    if (EQ.phase === 'fin' && this.eq === EQ.tient && !this.vy && random() < dt * 1.6) this.vy = 4.4;
    if (EQ.phase === 'achat')
      this.yaw += angle(EQ.plan.regard[campDe(this.eq)] + sin(tm * 0.5 + this.hz0) * 0.4 - this.yaw) * (1 - exp(-3 * dt));
    return 0;
  }
  if ((this.lent -= dt) > 0) return 0;
  // se soigner, à l'abri des regards
  if (this.soin > 0) {
    if (this.alert > 2) this.soin = 0;
    else if ((this.soin -= dt) <= 0) {
      this.hp = min(100, this.hp + 50);
      this.trousse--;
    }
    this.cr = 1;
    return 0;
  }
  if (this.hp < 50 && this.trousse > 0 && !(this.alert > 2.5)) {
    this.soin = 2.2;
    return 0;
  }
  if ((this.dec -= dt) < 0) {
    this.dec = rnd(0.45, 0.85);
    const q = this.decider();
    if (q !== this.but) {
      this.but = q;
      this.ho = 0;
    }
    if (this.poche.length) this.songerGrenade();
  }
  const b = this.but;
  if (!b) return 0;
  const d = hypot(b.x - p.x, b.z - p.z);
  if (d < 0.9 || (this.ho > 0 && d < 1.8)) {
    if (b === this.cote) {
      this.etape = 1;
      this.dec = 0;
    }
    if (b === this.chasse) this.chasse = null;
    // arrivé : on se baisse derrière ce qu'il y a, et l'on surveille d'où ils viennent
    if (!this.ho) {
      this.ho = 1;
      this.bas = random() < 0.55;
      this.gT = 0;
    }
    if ((this.gT -= dt) < 0) {
      this.gT = rnd(1.4, 3.2);
      const q = pente(EQ.plan.de[1 - campDe(this.eq)], p.x, p.z, _rg) ? atan2(-_rg.x, -_rg.z) : this.yaw,
        t = TERRAINS[monte_.v],
        r = b === this.poste && random() < 0.55 ? atan2(p.x - t.x, p.z - t.z) : q;
      this.garde = r + sr() * 0.85;
      if (random() < 0.3) this.bas = !this.bas;
    }
    this.yaw += angle(this.garde - this.yaw) * (1 - exp(-4.5 * dt));
    this.cr = this.bas && !(this.alert > 2) ? 1 : 0;
    return 0;
  }
  this.ho = 0;
  // bloqué par un meuble ou un ami : un pas de côté
  if ((this.sc -= dt) < 0) {
    if (this.gl && hypot(p.x - this.sx, p.z - this.sz) < 0.7) {
      this.coince = 0.45;
      this.cs = random() < 0.5 ? 1 : -1;
      this.gl = null;
    }
    this.sx = p.x;
    this.sz = p.z;
    this.sc = 1.1;
  }
  if (!this.gl || this.gl.x !== b.x || this.gl.z !== b.z) route(this, b.x, b.z);
  const mien = this.gl && this.gl.x === b.x && this.gl.z === b.z;
  if (!pente(mien ? this.ff : EQ.plan.vers, p.x, p.z, this.dir)) this.dir.set(b.x - p.x, 0, b.z - p.z);
  if (this.coince > 0) {
    this.coince -= dt;
    const {x, z} = this.dir;
    this.dir.set(z * this.cs + x * 0.3, 0, -x * this.cs + z * 0.3);
  }
  const r = auDrapeau(p);
  return b === this.chasse ? 4 : r > 26 ? 5.9 : r > RAYON_DRAPEAU + 3 ? 5 : 4.4;
};
/* les grenades : une par manche au plus, et jamais sans raison */
Bot.prototype.songerGrenade = function () {
  if (this.jette > tm || this.tg) return;
  const t = TERRAINS[monte_.v],
    r = auDrapeau(this.p),
    eux = EQ.dedans[1 - this.eq],
    nous = EQ.dedans[this.eq];
  if (r < 10 || r > 27) return;
  const id = this.poche[0];
  if (id === 'fumi' ? nous || random() > 0.5 : !eux || nous || random() > 0.55) return;
  const x = t.x + sr() * 2.4,
    z = t.z + sr() * 2.4,
    dx = x - this.p.x,
    dz = z - this.p.z,
    d = hypot(dx, dz),
    a = 0.78,
    v = sqrt((12 * d) / sin(2 * a)) * 0.95,
    o = V(this.p.x, this.p.y + 1.6, this.p.z),
    w = V((dx / d) * cos(a), sin(a), (dz / d) * cos(a));
  // un toit ou un mur juste devant : ce n'est pas le moment
  if (castWorld(o, w, 9)) return;
  this.poche.shift();
  this.jette = tm + 8;
  this.yaw = atan2(-dx, -dz);
  this.fx.v -= 4;
  throwN(this, o.addScaledVector(w, 0.4), w.multiplyScalar(v), id);
};
/* mêmes prix, même argent que le joueur : on s'arme selon son rôle et sa bourse, et l'on épargne parfois pour la manche d'après */
const DE_PRES = new Set([3, 4, 9, 10, 12, 15]), // les armes de près
  DE_LOIN = new Set([1, 6, 7]);
function achatBot(b) {
  const paye = n => b.fric >= n && ((b.fric -= n), true);
  if (b.arme === KIT) {
    const l = [];
    PRIX.forEach((p, i) => {
      if (i !== KIT && i !== 14 && p <= b.fric)
        l.push([i, p * rnd(0.72, 1.28) * (b.role === 'prise' && DE_PRES.has(i) ? 1.2 : b.role === 'appui' && DE_LOIN.has(i) ? 1.25 : 1)]);
    });
    l.sort((u, v) => v[1] - u[1]);
    const cher = b.fric < 330 && EQ.n > 1 && EQ.score[1 - b.eq] < MANCHES - 1;
    if (l.length && !(cher && random() < 0.45)) {
      b.arme = l[0][0];
      b.fric -= PRIX[b.arme];
    }
  }
  while (b.ar < 50 && paye(TARIF.p)) b.ar += 50;
  if (!b.trousse && random() < 0.5 && paye(TARIF.soin)) b.trousse = 1;
  if (!b.poche.length && random() < 0.45) {
    const id = ['gren', 'fumi', 'flash'][floor(rnd(3))];
    if (paye(TARIF[id])) b.poche.push(id);
  }
}
