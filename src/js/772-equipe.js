/* ---------- 5 contre 5 : les règles ---------- */
// Des manches courtes, une seule vie dans chacune. On la gagne en prenant le drapeau de la place, ou en éliminant ceux d'en face ; la
// première équipe à MANCHES l'emporte. Les camps s'échangent à chaque manche : si un côté valait mieux que l'autre, chacun l'aurait à son tour.
// L'argent, les prix et l'expérience sont dans 715-valeurs.js ; le terrain dans 771, la tête des bots dans 773, l'achat dans 774.
const MANCHES = 4,
  PRISE = 12, // secondes pour prendre le drapeau, seul dans le cercle
  TEMPS = {premiere: 22, achat: 14, manche: 75, prolonge: 25, fin: 4.6};
const EQ = {
  phase: '', // achat, jeu, fin
  t: 0, // ce qu'il en reste, en secondes
  n: 0, // numéro de la manche
  score: [0, 0], // nous, eux
  cote: 0, // qui part d'où : le camp d'une équipe est (équipe ^ cote)
  g: 0, // le drapeau, de -1 (à eux) à 1 (à nous)
  dedans: [0, 0], // combien de vivants dans le cercle
  vifs: [5, 5],
  pertes: [0, 0], // manches perdues d'affilée
  prolonge: false,
  gens: [], // les dix, moi compris ; eq : leur équipe
  plan: null,
  niv: [0.4, 0.4], // l'adresse des bots de chaque équipe, de 0 à 1
  banc: false // pour régler l'équilibre : un bot à ma place
};
const campDe = eq => eq ^ EQ.cote,
  geler = () => !!jeu && !!jeu.equipe && EQ.phase === 'achat',
  melanger = l => {
    for (let i = l.length; --i > 0;) {
      const j = floor(rnd(i + 1));
      [l[i], l[j]] = [l[j], l[i]];
    }
    return l;
  },
  auDrapeau = p => {
    const t = TERRAINS[monte_.v];
    return hypot(p.x - t.x, p.z - t.z);
  };
function habillerEquipes() {
  for (const e of EQ.gens) if (e !== me) e.livree(e.eq);
}
// le décor est en place et vidé (start, 80-partie.js) : on compose les équipes et l'on donne la première manche
function debutEquipe() {
  const eux = EQ.eux || melanger(bots.slice(EQ.banc ? 5 : 4)).slice(0, 5);
  EQ.eux = null;
  EQ.gens = [...(EQ.banc ? [bots[4]] : [me]), ...bots.slice(0, 4), ...eux];
  EQ.gens.forEach((e, i) => {
    e.eq = i < 5 ? 0 : 1;
    Object.assign(e, {fric: PAIE.depart, k: 0, d: 0, cap: 0, mk: 0, mcap: 0, garde: 0, arme: KIT, ar: 0, trousse: 0, poche: []});
  });
  for (const b of bots)
    if (!EQ.gens.includes(b)) {
      Object.assign(b, {dead: true, off: 1});
      b.g.visible = false;
    }
  habillerEquipes();
  Object.assign(EQ, {
    n: 0,
    score: [0, 0],
    pertes: [0, 0],
    cote: random() < 0.5 ? 1 : 0,
    niv: niveauBots(),
    vite: 0,
    dernier: null,
    fini: -1
  });
  manche();
}
/* ---- une manche ---- */
// ce que je porte, pour le garder si je survis, ou pour annuler un achat
const monKit = () => ({
  inv: [...me.inv],
  att: me.att.map(a => ({...a})),
  rar: [...me.rar],
  sac: me.sac.map(o => ({...o})),
  ar: me.ar,
  gs: me.gs,
  fric: me.fric
});
function remettre(k) {
  me.inv = [...k.inv];
  me.att = k.att.map(a => ({...a}));
  me.rar = [...k.rar];
  me.sac = k.sac.map(o => ({...o}));
  me.ar = k.ar;
  me.gs = k.gs;
  me.fric = k.fric;
  pleines();
  if (!me.inv.includes(me.wi)) me.wi = me.inv.find(i => i >= 0) ?? FIST;
  me.sw = me.rel = 0;
  hud();
}
// des chargeurs pleins, et trois de rechange
function pleines() {
  W.forEach((w, i) => {
    const a = me.inv.includes(i);
    monter(i, a ? me.att[i] : (me.att[i] = {}));
    me.am[i] = w.melee ? {m: 1, r: 0} : {m: a ? W[i].mag : 0, r: a ? W[i].mag * 3 : 0};
  });
}
const KIT_EQ = () => ({inv: [-1, KIT], att: W.map(() => ({})), rar: W.map(() => 0), sac: [], ar: 0, gs: 'gren', fric: me.fric});
function manche() {
  const premiere_ = !EQ.n,
    v = monte_.v;
  EQ.n++;
  EQ.cote ^= 1;
  Object.assign(EQ, {phase: 'achat', t: premiere_ ? TEMPS.premiere : TEMPS.achat, g: 0, prolonge: false, vite: 0, bip: 9, seul: 0});
  if (!premiere_) {
    clearLoot();
    viderGren();
    bul.length = plusTard.length = 0;
    while (props.length) scene.remove(props.pop().g);
    slowReset();
    resetWorld();
  }
  EQ.plan = reperer(v);
  lootT = tm;
  const moi = EQ.gens.includes(me),
    k = moi && !premiere_ && !me.dead ? monKit() : null,
    f = me.fric;
  spawnMe();
  me.fric = f;
  remettre(k || KIT_EQ());
  me.wi = me.inv.find(i => i >= 0);
  ordres();
  for (const e of EQ.gens) {
    const c = campDe(e.eq),
      // moi au milieu, devant
      q = EQ.plan.places[c][EQ.gens.filter(o => o.eq === e.eq).indexOf(e)];
    Object.assign(e, {mk: 0, mcap: 0, chasse: null});
    if (e === me) {
      me.p.set(q.x, surface(q.x, q.z), q.z);
      me.yaw = EQ.plan.regard[c];
      continue;
    }
    const garde = !premiere_ && !e.dead,
      ar = garde ? e.ar : 0;
    if (!garde) Object.assign(e, {arme: KIT, trousse: 0, poche: []});
    e.off = 0;
    e.spawn(q.x, q.z);
    e.yaw = EQ.plan.regard[c] + sr() * 0.3;
    e.ar = ar;
    e.niv = clamp(EQ.niv[e.eq] + sr() * 0.12, 0.05, 1);
    achatBot(e);
    e.arm(e.arme);
  }
  // au banc d'essai, je ne joue pas : je regarde
  if (!moi) Object.assign(me, {dead: true, dt: 1e9, dy: 1, p: me.p.set(0, 60, 0)});
  compterVifs();
  $('dead').hidden = true;
  $('noir').classList.remove('on');
  hud();
  const [a, b] = EQ.score,
    bal = MANCHES - 1;
  annoncer(
    `Manche ${EQ.n}`,
    a === bal && b === bal
      ? 'La dernière : le vainqueur prend tout.'
      : a === bal
        ? 'Encore une, et c’est gagné.'
        : b === bal
          ? 'Dos au mur : il faut celle-ci.'
          : premiere_
            ? 'Prenez le drapeau de la place, ou éliminez ceux d’en face.'
            : '',
    '',
    3.4
  );
  if (!premiere_) ouvrirAchat();
}
function compterVifs() {
  EQ.vifs = [0, 1].map(q => EQ.gens.filter(e => e.eq === q && !e.dead).length);
}
// quelqu'un tombe ; par : qui l'a eu
function mortEquipe(e, par, tete) {
  if (EQ.phase !== 'jeu') return;
  // mes éliminations, mes morts et ma paie sont déjà comptées (70-degats.js)
  if (e !== me) e.d++;
  if (par && par !== e && par.eq !== e.eq) {
    par.mk++;
    if (par !== me) {
      par.k++;
      par.fric += GAIN_EQ.kill + (tete ? GAIN_EQ.tete : 0);
    }
  }
  compterVifs();
  const [a, b] = EQ.vifs;
  if (par === me && me.mk > 1) gain(COMBOS[min(me.mk, 5)]);
  if (e !== me && !me.dead && a === 1 && b && !EQ.seul && EQ.gens.includes(me)) {
    EQ.seul = b;
    annoncer(b > 1 ? `Seul contre ${['', '', 'deux', 'trois', 'quatre', 'cinq'][b]}` : 'Un contre un', '', 'eux', 2.2);
    A.tambour(0, 0.9);
    A.tambour(0.34, 0.7);
  }
}
/* ---- le drapeau ---- */
function drapeau(dt) {
  const d = [0, 0],
    l = EQ.gens.filter(e => !e.dead && auDrapeau(e.p) < RAYON_DRAPEAU);
  for (const e of l) d[e.eq]++;
  EQ.dedans = d;
  const avant = EQ.g;
  if (d[0] && d[1]) return;
  if (!d[0] && !d[1]) {
    // personne : il redescend, doucement
    if (!EQ.prolonge) EQ.g -= Math.sign(EQ.g) * min(abs(EQ.g), dt / 45);
    return;
  }
  const s = d[0] ? 1 : -1,
    n = min(3, d[0] || d[1]),
    // à plusieurs, cela va plus vite ; et l'on défait ce qu'ont fait les autres deux fois plus vite qu'eux
    v = ((1 + 0.35 * (n - 1)) / PRISE) * (EQ.g * s < 0 ? 2 : 1) * (EQ.prolonge ? 1.8 : 1);
  EQ.g = clamp(EQ.g + s * v * dt, -1, 1);
  for (const e of l) {
    e.cap += dt;
    e.mcap += dt;
  }
  // un coup de tambour tous les cinquièmes : on entend le drapeau monter, même sans le voir
  const pas = q => floor(abs(q) * 5 + 1e-6);
  if (pas(EQ.g) > pas(avant) && abs(EQ.g) < 1) A.hisse(s > 0, abs(EQ.g));
  if (abs(EQ.g) >= 1) finManche(s > 0 ? 0 : 1, 'drapeau');
}
function equipeTick(dt) {
  if (!EQ.phase) return;
  bfsN = 0;
  viserPorte();
  EQ.t -= dt;
  if (EQ.phase === 'achat') {
    // on reste chez soi jusqu'au départ
    if (!me.dead) {
      const [x, z] = TERRAINS[monte_.v].camps[campDe(0)],
        d = hypot(me.p.x - x, me.p.z - z);
      if (d > RAYON_CAMP) {
        me.p.x = x + ((me.p.x - x) * RAYON_CAMP) / d;
        me.p.z = z + ((me.p.z - z) * RAYON_CAMP) / d;
      }
      me.cd = max(me.cd, 0.1);
      me.raf = 0;
    }
    const s = Math.ceil(EQ.t);
    if (s < EQ.bip && s > 0 && s < 4) {
      EQ.bip = s;
      A.tambour(0, 0.5);
    }
    if (EQ.t <= 0) {
      fermer();
      EQ.phase = 'jeu';
      EQ.t = TEMPS.manche;
      A.cor(1);
      annoncer('Au drapeau', '', 'nous', 1.3);
    }
  } else if (EQ.phase === 'jeu') {
    drapeau(dt);
    if (EQ.phase === 'jeu') {
      const [a, b] = EQ.vifs;
      if (!a || !b) finManche(a ? 0 : b ? 1 : EQ.g >= 0 ? 0 : 1, 'eliminee');
      else if (EQ.t <= 0) {
        if (!EQ.prolonge) {
          EQ.prolonge = true;
          EQ.t = TEMPS.prolonge;
          annoncer('Prolongation', 'Le drapeau se prend presque deux fois plus vite.', '', 2.6);
          A.cor(0);
        } else {
          // rien n'est joué : à qui tient le drapeau, sinon aux plus nombreux, sinon aux moins blessés
          const vie = q => EQ.gens.reduce((n, e) => n + (e.eq === q && !e.dead ? e.hp + e.ar * 0.5 : 0), 0),
            s = abs(EQ.g) > 0.02 ? EQ.g : a - b || vie(0) - vie(1);
          finManche(s >= 0 ? 0 : 1, 'temps');
        }
      }
    }
  } else if (EQ.phase === 'fin') {
    if (EQ.t < 0.3) $('noir').classList.add('on');
    if (EQ.t <= 0) {
      if (EQ.fini >= 0) return finEquipe();
      manche();
    }
  }
  hisser(EQ.g, dt);
  afficherEquipe(dt);
}
const DIT = {
  drapeau: ['Le drapeau est à vous.', 'Ils ont pris le drapeau.'],
  eliminee: ['Plus personne en face.', 'Votre équipe est tombée.'],
  temps: ['Le temps est écoulé, et vous meniez.', 'Le temps est écoulé, et ils menaient.']
};
function finManche(eq, quoi) {
  EQ.phase = 'fin';
  EQ.t = TEMPS.fin;
  EQ.score[eq]++;
  EQ.pertes[eq] = 0;
  EQ.pertes[1 - eq]++;
  EQ.quoi = quoi;
  EQ.tient = eq;
  if (EQ.score[eq] >= MANCHES) EQ.fini = eq;
  for (const e of EQ.gens) {
    e.fric += e.eq === eq ? PAIE.victoire : PAIE.defaite[min(EQ.pertes[1 - eq], PAIE.defaite.length) - 1];
    if (quoi === 'drapeau' && e.eq === eq && e.mcap > 3) e.fric += PAIE.drapeau;
    // on ne peut pas tout garder : au-delà, mieux vaut dépenser
    e.fric = min(e.fric, PAIE.plafond);
    if (e !== me) {
      e.tg = null;
      e.bu = 0;
    }
  }
  // celui qui a le plus fait pour la gagner
  const m = EQ.gens.filter(e => e.eq === eq).reduce((a, e) => (note_(e, 1) > note_(a, 1) ? e : a)),
    fait = m.mk ? `${m.mk} élimination${m.mk > 1 ? 's' : ''}` : 'le drapeau',
    clutch = eq === 0 && EQ.seul > 1 && !me.dead;
  if (clutch) me.fric += PAIE.clutch;
  annoncer(
    eq ? 'Manche perdue' : clutch ? `Seul contre ${EQ.seul > 2 ? 'tous' : 'deux'}, et gagné` : 'Manche gagnée',
    `${DIT[quoi][eq]} ${m === me ? 'Le meilleur, c’est vous' : `Le meilleur : ${m.name}`}, ${fait}.`,
    eq ? 'eux' : 'nous',
    TEMPS.fin - 0.4
  );
  eq ? A.perdue() : A.gagnee();
  if (!me.dead) slow_(0.7, 0.6, 0.35, 0.6);
  hud();
}
// ce que chacun a fait, en un nombre ; ici : dans cette manche seulement
const note_ = (e, ici) => (ici ? e.mk * 100 + e.mcap * 9 : e.k * 100 + e.cap * 9 - e.d * 12);
/* ---- une fois à terre, on suit ses équipiers ---- */
let suivi_ = null;
const _ca = V(),
  _cb = V();
function suivre_(dt) {
  const l = EQ.gens.filter(e => e.eq === 0 && e !== me && !e.dead);
  if (me.dt > 2.2 && l.length) return false; // on voit d'abord ce qui nous est arrivé
  $('dead').hidden = true;
  if (!l.includes(suivi_)) {
    suivi_ = l[0] || null;
    _cb.set(0, 0, 0);
  }
  const b = suivi_;
  if (!b) {
    // plus personne à suivre : le drapeau, d'en haut
    const t = TERRAINS[monte_.v],
      a = tm * 0.12;
    cam.position.set(t.x + cos(a) * 15, H(t.x, t.z) + 9, t.z + sin(a) * 15);
    cam.up.set(0, 1, 0);
    cam.lookAt(t.x, H(t.x, t.z) + 2, t.z);
    return true;
  }
  me.p.copy(b.p);
  me.yaw = me.yaw + angle(b.yaw - me.yaw) * (1 - exp(-4 * dt));
  const o = _ca.set(b.p.x, b.p.y + (b.cr ? 1.35 : 1.75), b.p.z),
    d = V(sin(me.yaw) * 3.3 + cos(me.yaw) * 0.75, 0.75, cos(me.yaw) * 3.3 - sin(me.yaw) * 0.75),
    n = d.length();
  d.normalize();
  const k = castWorld(o, d, n + 0.25) ? max(0.3, hitR.t - 0.25) : n;
  _cb.lengthSq() ? _cb.lerp(o, 1 - exp(-14 * dt)) : _cb.copy(o);
  cam.position.copy(_cb).addScaledVector(d, k);
  cam.rotation.set(-0.16, me.yaw, 0);
  return true;
}
// à terre, tirer passe au suivant ; sauter accélère, le temps que la manche se finisse
function pressMort(a) {
  if (me.dt > 2.2) me.dt = 2.2;
  if (a === 'tir' || a === 'suivante' || a === 'vise') {
    const l = EQ.gens.filter(e => e.eq === 0 && e !== me && !e.dead);
    if (l.length) suivi_ = l[(l.indexOf(suivi_) + 1) % l.length];
    _cb.set(0, 0, 0);
  } else if (a === 'saut' && EQ.phase === 'jeu') EQ.vite ^= 1;
  else if (a === 'pause') pause();
}
// combien de fois le temps passe entre deux images
const allure = () => (jeu && jeu.equipe && state === 'play' && me.dead && EQ.vite && EQ.phase === 'jeu' ? 3 : 1);
/* ---- ce qu'on lit à l'écran ---- */
let dit_ = 0;
function annoncer(titre, sous, ton, duree) {
  const e = $('eqDit');
  e.replaceChildren(el('b', '', titre), ...(sous ? [el('span', '', sous)] : []));
  e.className = ton;
  e.hidden = false;
  void e.offsetWidth; // relance l'animation même si une annonce est encore là
  e.classList.add('va');
  dit_ = tm + duree;
}
const sec_ = t => `${floor(t / 60)}:${String(floor(t % 60)).padStart(2, '0')}`;
// où tombe ce point sur l'écran : [x, y], ou null s'il est derrière
function projeter(x, y, z) {
  const c = _v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse);
  if (c.z > -0.1) return null;
  c.applyMatrix4(cam.projectionMatrix);
  return [(c.x * 0.5 + 0.5) * innerWidth, (0.5 - c.y * 0.5) * innerHeight];
}
function afficherEquipe() {
  inscrire($('eqA'), String(EQ.score[0]));
  inscrire($('eqB'), String(EQ.score[1]));
  inscrire($('eqT'), EQ.phase === 'fin' ? '0:00' : sec_(max(0, Math.ceil(EQ.t))));
  habit_($('eqT'), EQ.prolonge || (EQ.phase === 'jeu' && EQ.t < 15) ? 'vif' : '');
  for (const q of [0, 1]) {
    const l = $(q ? 'eqVB' : 'eqVA').children;
    for (let i = 0; i < 5; i++) habit_(l[i], i < EQ.vifs[q] ? '' : 'mort');
  }
  const q = abs(EQ.g),
    j = $('jauge').firstElementChild;
  styler(j, 'width', centi(q * 100) + '%');
  habit_($('jauge'), (EQ.g > 0 ? 'nous' : 'eux') + (EQ.dedans[0] && EQ.dedans[1] ? ' dispute' : ''));
  const [a, b] = EQ.dedans;
  inscrire(
    $('eqQuoi'),
    EQ.phase !== 'jeu'
      ? EQ.phase === 'achat'
        ? 'On s’équipe'
        : ''
      : a && b
        ? 'Drapeau disputé'
        : a
          ? EQ.g < 0
            ? 'On le leur reprend'
            : 'On prend le drapeau'
          : b
            ? EQ.g > 0
              ? 'Ils nous le reprennent'
              : 'Ils prennent le drapeau'
            : EQ.prolonge
              ? 'Prolongation'
              : 'Drapeau libre'
  );
  if (dit_ && tm > dit_) {
    dit_ = 0;
    $('eqDit').hidden = true;
  }
  /* le drapeau et les miens, par-dessus le décor */
  cam.updateMatrixWorld(true);
  cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  const t = TERRAINS[monte_.v],
    d = hypot(cam.position.x - t.x, cam.position.z - t.z),
    e = $('eqPt'),
    vu = EQ.phase !== 'fin' && d > RAYON_DRAPEAU;
  montre(e, vu);
  if (vu) {
    const p = projeter(t.x, monte_.y + 5.4, t.z),
      L_ = innerWidth,
      H_ = innerHeight;
    let x, y;
    if (p) [x, y] = p;
    else {
      // derrière nous : au bord, du côté où il faut tourner
      const a = angle(atan2(cam.position.x - t.x, cam.position.z - t.z) - cam.rotation.y);
      x = a > 0 ? 0 : L_;
      y = H_ * 0.5;
    }
    styler(e, 'transform', `translate(${Math.round(clamp(x, 46, L_ - 46))}px,${Math.round(clamp(y, 104, H_ * 0.62))}px)`);
    inscrire(e.lastElementChild, `${Math.round(d)} m`);
    habit_(e, abs(EQ.g) < 0.02 ? '' : EQ.g > 0 ? 'nous' : 'eux');
  }
  const noms = $('eqNoms').children;
  let i = 0;
  for (const o of EQ.gens) {
    if (o.eq || o === me || o === suivi_ * me.dead) continue;
    const n = noms[i++];
    if (!n) break;
    const l = hypot(o.p.x - cam.position.x, o.p.z - cam.position.z),
      p = !o.dead && !(me.dead && o === suivi_) && l > 1.2 && projeter(o.p.x, o.p.y + (o.cr ? 1.75 : 2.2), o.p.z);
    montre(n, !!p);
    if (!p) continue;
    inscrire(n, l < 24 ? o.name : '');
    styler(n, 'transform', `translate(${Math.round(p[0])}px,${Math.round(p[1])}px) translate(-50%,-100%)`);
    styler(n, 'opacity', me.ads > 0.5 && hypot(p[0] - innerWidth / 2, p[1] - innerHeight / 2) < 180 ? 0.25 : 1);
  }
  for (; i < noms.length; i++) montre(noms[i], false);
  /* à terre */
  const mort = me.dead && EQ.gens.includes(me) && $('dead').hidden;
  montre($('eqSuivi'), mort);
  $('hud').classList.toggle('mort', !!me.dead);
  if (mort) {
    inscrire($('eqSuivi').firstElementChild, suivi_ ? `Vous suivez ${suivi_.name}` : 'Plus personne à suivre');
    inscrire(
      $('eqSuivi').lastElementChild,
      EQ.phase !== 'jeu' ? '' : isT ? 'Sauter : accélérer' : `${K('saut')} : ${EQ.vite ? 'vitesse normale' : 'accélérer'}`
    );
  }
}
/* sur la petite carte : le drapeau, et les miens */
function carteEquipe(g) {
  if (!jeu.equipe || !monte_) return;
  const t = TERRAINS[monte_.v],
    x = t.x - me.p.x,
    z = t.z - me.p.z,
    d = hypot(x, z),
    k = min(1, 52 / (d || 1));
  g.lineWidth = 1.5;
  g.strokeStyle = '#1e2636';
  g.fillStyle = abs(EQ.g) < 0.02 ? 'rgba(241,234,217,.55)' : EQ.g > 0 ? 'rgba(79,143,202,.6)' : 'rgba(207,81,56,.6)';
  g.beginPath();
  g.arc(x * k, z * k, d > 52 ? 5 : RAYON_DRAPEAU, 0, 7);
  g.fill();
  g.stroke();
  g.fillStyle = '#6fb0e6';
  for (const e of EQ.gens) {
    if (e.eq || e === me || e.dead) continue;
    const u = e.p.x - me.p.x,
      w = e.p.z - me.p.z,
      q = min(1, 56 / (hypot(u, w) || 1));
    g.save();
    g.translate(u * q, w * q);
    g.rotate(-e.yaw);
    g.beginPath();
    g.moveTo(0, -4);
    g.lineTo(2.9, 3);
    g.lineTo(-2.9, 3);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  }
}
/* des sons ronds et graves : un tambour, un cor ; rien d'aigu */
Object.assign(A, {
  tambour(d = 0, v = 0.6, f = 96) {
    if (!this.c) return;
    const t = this.c.currentTime + 0.01 + d;
    this.tone(t, 0.34, v * 0.5, f, f * 0.52, 'sine', this.gun);
    this.tone(t, 0.09, v * 0.16, f * 2.6, f * 1.3, 'triangle', this.gun);
    this.sub(t, v * 0.35, f * 0.6, 0.3);
    this.noise(t, 0.05, v * 0.1, 'lowpass', 700, 200, 0.7, this.gun);
  },
  // le cor du village ; haut : il appelle
  cor(haut) {
    if (!this.c) return;
    const t = this.c.currentTime + 0.02;
    for (const [d, f, l] of haut
      ? [
          [0, 196, 0.22],
          [0.2, 262, 0.75]
        ]
      : [
          [0, 262, 0.26],
          [0.24, 196, 0.8]
        ])
      for (const [k, g] of [
        [1, 0.1],
        [2, 0.05],
        [3, 0.022]
      ])
        this.tone(t + d, l, g, f * k * 0.985, f * k, 'triangle', this.gun);
  },
  hisse(nous, q) {
    this.tambour(0, 0.5, (nous ? 92 : 74) * (1 + q * 0.35));
  },
  gagnee() {
    if (!this.c) return;
    const t = this.c.currentTime + 0.05;
    [196, 247, 294, 392].forEach((f, i) => {
      for (const [k, g] of [
        [1, 0.1],
        [2, 0.04]
      ])
        this.tone(t + i * 0.11, i === 3 ? 1.1 : 0.34, g, f * k, 0, 'triangle', this.gun);
    });
    this.tambour(0.33, 0.8);
  },
  perdue() {
    if (!this.c) return;
    const t = this.c.currentTime + 0.05;
    [220, 185, 147].forEach((f, i) => {
      for (const [k, g] of [
        [1, 0.1],
        [2, 0.03]
      ])
        this.tone(t + i * 0.2, i === 2 ? 1 : 0.4, g, f * k, 0, 'triangle', this.gun);
    });
    this.tambour(0.42, 0.7, 70);
  }
});
