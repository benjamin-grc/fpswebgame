/* ---------- jouer au doigt ---------- */
// Le pouce gauche marche : le manche naît là où il se pose. Le pouce droit regarde, n'importe où sur sa moitié d'écran, même en
// appuyant sur un bouton. L'arme tire seule quand un ennemi est dans le viseur (réglage « auto »), et se recharge seule.
const tact = {
  o: -1, // le doigt qui regarde, où il était, et quand il a bougé
  x: 0,
  y: 0,
  t: 0,
  m: -1, // le doigt du manche, et le centre du manche
  mx: 0,
  my: 0,
  fr: 1, // le regard ralentit près d'une cible
  tient: false, // le bouton de tir est tenu
  seul: false, // c'est le jeu qui tire
  vise: 0, // depuis combien de temps un ennemi est dans le viseur, et s'il est à découvert
  libre: false,
  chk: 0,
  raf: 0, // à distance, des rafales courtes
  prend: 0,
  saut: 0, // en épaulant, l'arme va vers l'ennemi le plus proche
  tourne: 0,
  lecon: 0 // la première partie au doigt : 1 tant qu'on explique
};
try {
  tact.lecon = localStorage.getItem('ldr-doigt') ? 0 : 1;
} catch (e) {}
// une arme qui danse moins : un pouce ne rattrape pas le recul comme une main sur une souris
const SOURIS = {...TIR},
  DOIGT = {...TIR, recul: 0.8, serie: 0.15, hasard: 0.3, pose: 6, calme: 1.3, souffle: 0.4, pas: 0.9, fatigue: 0.4};
// passe aux commandes tactiles, ou en revient
function tactile(on) {
  isT = on;
  Object.assign(TIR, on ? DOIGT : SOURIS);
  document.body.classList.toggle('tch', on);
  $('touches').hidden = on;
  for (const b of document.querySelectorAll('[data-volet=touches]')) b.hidden = on;
  $('sAuto').parentNode.hidden = !on;
  $('aides').hidden = !on && !pad.ok;
  $('sSens').parentNode.firstChild.data = on ? 'Sensibilité du regard' : 'Sensibilité de la souris';
  $('sPad').parentNode.hidden = on && !pad.ok;
  for (const b of document.querySelectorAll('[data-volet=regl]')) b.textContent = on ? 'Image et commandes' : 'Image et souris';
  // un téléphone sait envoyer un lien directement à quelqu'un (78-reseau.js)
  $('aCopier').textContent = on && navigator.share ? 'Envoyer le lien' : 'Copier le lien';
  // les téléphones qui n'ont pas de plein écran du tout
  $('ecran').hidden = on && !document.fullscreenEnabled;
  plein.veut = on && document.fullscreenEnabled;
  $('touch').hidden = !on || state !== 'play' || sacO;
  lacherDoigts();
  quality();
}
// un écran tactile sur un ordinateur : le premier qui sert, du doigt ou de la souris, l'emporte
addEventListener(
  'pointerdown',
  e => {
    if (e.pointerType === 'touch' && !isT) tactile(true);
    else if (e.pointerType === 'mouse' && isT && !matchMedia('(pointer:coarse)').matches) tactile(false);
  },
  true
);
// plein écran, et l'écran couché quand le téléphone le permet
function coucher() {
  try {
    const p = screen.orientation.lock('landscape');
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}
function lacherDoigts() {
  tact.o = tact.m = -1;
  tact.tient = tact.seul = false;
  tact.vise = tact.saut = 0;
  inp.jx = inp.jy = 0;
  const s = $('stick');
  s.style.transform = s.firstElementChild.style.transform = '';
  s.classList.remove('on', 'fond');
}
// le doigt fait tourner la tête : lent, il est précis ; vif, il fait demi-tour
function regarder(e) {
  const t = performance.now(),
    dx = e.clientX - tact.x,
    dy = e.clientY - tact.y,
    v = hypot(dx, dy) / max(4, t - tact.t),
    g = 2.3 * (1 + clamp((v - 0.35) * 0.7, 0, 1.1)) * tact.fr;
  tact.x = e.clientX;
  tact.y = e.clientY;
  tact.t = t;
  look(dx * g, dy * g * 0.85);
}
const RAYON = 52; // du manche, en pixels ; au-delà, son centre suit le doigt
function pousser(e) {
  const r = RAYON * tact.k;
  let x = e.clientX - tact.mx,
    y = e.clientY - tact.my;
  const l = hypot(x, y);
  if (l > r) {
    const k = (l - r) / l;
    // vers le haut, le centre ne suit pas : pousser à fond, c'est courir
    tact.mx += x * k;
    if (y > 0) tact.my += y * k;
    x *= r / l;
    y *= r / l;
  }
  const s = $('stick'),
    b = tact.repos;
  s.style.transform = `translate(${tact.mx - b.x}px,${tact.my - b.y}px)`;
  s.firstElementChild.style.transform = `translate(${x}px,${y}px)`;
  const d = min(1, l / r),
    // un pouce posé n'est jamais tout à fait au milieu
    f = d < 0.14 ? 0 : (d - 0.14) / 0.86 / (min(l, r) || 1);
  inp.jx = x * f;
  inp.jy = -y * f;
  s.classList.toggle('fond', inp.jy > 0.86);
}
{
  const z = $('touch'),
    // ce que font les boutons ; les autres appellent l'action du même nom
    BAS = {
      tir() {
        tact.tient = true;
        press('tir');
      },
      vise() {
        inp.ads = !inp.ads;
        if (inp.ads) {
          tact.saut = 0.24;
          A.click(700, 0.07, 0.04);
        }
      },
      accroupi(b) {
        const o = me.co;
        press('accroupi');
        // tenu, on s'allonge
        if (!o) b.tenu = setTimeout(() => poser(2), 360);
      }
    },
    HAUT = {
      tir() {
        tact.tient = false;
        RELACHE.tir();
      },
      grenade: grenHaut
    };
  z.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button) return;
    e.preventDefault();
    const b = e.target.closest('button');
    if (b) {
      const k = b.dataset.k;
      b.setPointerCapture(e.pointerId);
      b.classList.add('bas');
      b.doigt = e.pointerId;
      b.x0 = e.clientX;
      b.y0 = e.clientY;
      BAS[k] ? BAS[k](b) : press(k);
      // les boutons du combat font aussi tourner la tête
      if (tact.o < 0 && (k === 'tir' || k === 'vise' || k === 'saut')) {
        tact.o = e.pointerId;
        tact.x = e.clientX;
        tact.y = e.clientY;
        tact.t = performance.now();
      }
      return;
    }
    z.setPointerCapture(e.pointerId);
    if (e.clientX < innerWidth * 0.42 && tact.m < 0) {
      const s = $('stick'),
        r = RAYON * tact.k;
      if (tact.repos === undefined || !s.style.transform) {
        const q = s.getBoundingClientRect();
        tact.repos = {x: q.left + q.width / 2, y: q.top + q.height / 2};
      }
      tact.m = e.pointerId;
      // pas plus bas que l'écran, ni sous la petite carte
      tact.mx = max(r * 0.8, e.clientX);
      tact.my = min(innerHeight - r * 0.6, e.clientY);
      s.classList.add('on');
      pousser(e);
    } else if (tact.o < 0) {
      tact.o = e.pointerId;
      tact.x = e.clientX;
      tact.y = e.clientY;
      tact.t = performance.now();
    }
  });
  z.addEventListener('pointermove', e => {
    if (e.pointerId === tact.m) pousser(e);
    const b = e.target.closest('button');
    if (b && b.dataset.k === 'grenade' && roue.o) viserRoue(e.clientX - b.x0, e.clientY - b.y0);
    else if (e.pointerId === tact.o && state === 'play') regarder(e);
  });
  const leve = e => {
    if (e.pointerId === tact.m) {
      tact.m = -1;
      inp.jx = inp.jy = 0;
      const s = $('stick');
      s.style.transform = s.firstElementChild.style.transform = '';
      s.classList.remove('on', 'fond');
    }
    if (e.pointerId === tact.o) tact.o = -1;
    for (const b of z.querySelectorAll('button'))
      if (b.doigt === e.pointerId) {
        b.doigt = -1;
        b.classList.remove('bas');
        clearTimeout(b.tenu);
        if (HAUT[b.dataset.k]) HAUT[b.dataset.k]();
      }
  };
  z.addEventListener('pointerup', leve);
  z.addEventListener('pointercancel', leve);
  // ni loupe, ni zoom à deux doigts, ni menu : un téléphone croit lire une page
  for (const n of ['gesturestart', 'dblclick', 'selectstart']) z.addEventListener(n, e => e.preventDefault());
  // un appel, un message : la partie attend
  document.addEventListener('visibilitychange', () => document.hidden && isT && pause());
  // sur téléphone, le son ne s'éveille qu'au doigt levé
  addEventListener('pointerup', () => A.c && A.c.state !== 'running' && A.c.resume(), true);
}
// l'ennemi visible le plus proche du viseur, à moins de c radians
function visible_(c) {
  const o = cam.position;
  let r = null,
    m = c;
  for (const e of bots) {
    if (e.dead || e.off || !foe(e, me)) continue;
    const dx = e.p.x - o.x,
      dz = e.p.z - o.z,
      d = hypot(dx, dz);
    if (d > 85 || d < 0.6) continue;
    const a = atan2(sin(atan2(-dx, -dz) - me.yaw - me.ry), cos(atan2(-dx, -dz) - me.yaw - me.ry)),
      h = e.cr ? 0.85 : 1.2,
      b = atan2(e.p.y + h - o.y, d) - me.pitch - me.rp,
      q = hypot(a, b);
    if (q < m) {
      m = q;
      r = {e, a, b, d, h};
    }
  }
  if (!r) return null;
  const t = V(r.e.p.x, r.e.p.y + r.h, r.e.p.z);
  return voile(o, t) > CACHE || !los(o.clone(), t) ? null : r;
}
// à chaque image : l'aide à la visée, le tir tout seul, ce qu'on ramasse
function doigts(dt) {
  if (!isT || state !== 'play' || sacO || me.dead || pad.on) {
    if (tact.seul) {
      tact.seul = false;
      if (!tact.tient) inp.fire = false;
    }
    return;
  }
  const w = w_(),
    am = me.am[me.wi],
    bouge = tact.o >= 0 && performance.now() - tact.t < 90;
  pad.act = bouge;
  tact.fr = assist(dt);
  // qui est dans le viseur ? On ne le demande que dix fois par seconde, et l'on suit entre-temps
  if ((tact.chk -= dt) < 0) {
    tact.chk = 0.1;
    tact.c = visible_(0.22);
  }
  const c = tact.c && !tact.c.e.dead ? tact.c : null;
  let a = 0,
    b = 0,
    d = 99;
  if (c) {
    const o = cam.position,
      dx = c.e.p.x - o.x,
      dz = c.e.p.z - o.z,
      t = atan2(-dx, -dz) - me.yaw - me.ry;
    d = hypot(dx, dz);
    a = atan2(sin(t), cos(t));
    b = atan2(c.e.p.y + c.h - o.y, d) - me.pitch - me.rp;
  }
  if (c && cfg.aide && !w.melee) {
    // un aimant léger : le doigt garde la main, il s'efface dès qu'on tourne vite
    const q = hypot(a, b),
      cone = max(0.035, 1.5 / d),
      tenu = me.ads > 0.3 || inp.fire;
    let k = tenu && q < cone ? 3.4 * (1 - q / cone) + 1.2 : 0;
    if (bouge) k *= 0.45;
    // contre des amis à la souris, un coup de pouce, pas plus
    if (jeu.multi) k *= 0.5;
    else if (tact.saut > 0 && q < 0.2) k = 13;
    if (k) {
      const f = 1 - exp(-k * dt);
      me.yaw += a * f;
      me.pitch = clamp(me.pitch + b * f * 0.8, -1.5, 1.5);
    }
  }
  tact.saut = max(0, tact.saut - dt);
  /* le tir tout seul */
  const portee = w.melee ? 2.3 : w.pel ? 24 : w.scope ? (me.ads > 0.9 ? 85 : 0) : me.ads > 0.6 ? 80 : 42,
    dessus = c && d < portee && abs(a) * d < (w.melee ? 0.8 : 0.34 + 0.004 * d) && b * d < 0.75 && b * d > -0.8;
  tact.vise = dessus ? min(1, tact.vise + dt) : max(0, tact.vise - dt * 2.5);
  tact.raf = (tact.raf + dt) % 0.62;
  // de loin, une rafale puis une pause : sinon le canon monte et plus rien ne touche
  const veut = cfg.auto && dessus && tact.vise > 0.09 && !me.rel && !me.sw && !(me.heal > 0) && !(d > 13 && w.auto && tact.raf > 0.32);
  if (veut) {
    tact.seul = inp.fire = true;
    if (me.cd <= 0) inp.q = 0.1;
  } else if (tact.seul) {
    tact.seul = false;
    if (!tact.tient) inp.fire = false;
  }
  /* chargeur vide : on recharge, ou l'on prend l'autre arme */
  if (!w.melee && am.m <= 0 && !me.rel && !me.sw && me.cd <= 0) {
    const autre = jeu.butin && me.inv.find(i => i >= 0 && i !== me.wi && me.am[i].m + me.am[i].r > 0);
    if (am.r > 0 || sansFin()) reload();
    else if (autre !== undefined && autre !== false) swap(autre);
  }
  /* ce qui sert se ramasse tout seul */
  if (jeu.butin && look_ && (tact.prend -= dt) < 0) {
    const it = look_,
      pres_ = hypot(it.x - me.p.x, it.z - me.p.z) < 1.5,
      sert =
        it.k === 'w'
          ? me.inv.includes(it.i) || (me.inv.includes(-1) && !it.old)
          : it.k === 'x' && !it.vu && pourArme(it.id, 1) !== undefined;
    if (pres_ && sert) {
      tact.prend = 0.3;
      grab();
    }
  }
  /* l'affichage */
  inscrire($('mun'), w.melee ? '' : sansFin() ? `${am.m}` : `${am.m} / ${am.r}`);
  montre($('tSoin'), !!jeu.butin && me.med > 0 && me.hp < 75 && !(me.heal > 0));
  const g = stock(me.gs);
  montre(
    $('tGren'),
    SORTES.some(id => stock(id) > 0)
  );
  inscrire($('tGren').lastElementChild, jeu.stand ? '' : `${g}`);
  inscrire($('tSoin').lastElementChild, `${me.med}`);
  for (const [id, q] of [
    ['tVise', inp.ads],
    ['tAccr', me.cr || me.co]
  ])
    $(id).classList.toggle('on', !!q);
  // l'écran debout : un mot au début, puis on laisse jouer
  if (!tact.lecon) tact.tourne -= dt;
  montre($('tTourne'), !tact.lecon && !jeu.multi && tact.tourne > 0 && innerHeight > innerWidth);
  // chaque explication s'en va quand le geste est fait
  if (tact.lecon) {
    const [g, r] = $('tLecon').children;
    montre($('tLecon'), !jeu.multi);
    if (tact.m >= 0 && inp.jy > 0.3) g.className = 'fait';
    if (bouge && (tact.lecon += dt) > 1.5) r.className = 'fait';
    if (g.className && r.className) {
      tact.lecon = 0;
      apres(0.5, () => montre($('tLecon'), false));
      try {
        localStorage.setItem('ldr-doigt', '1');
      } catch (e) {}
    }
  }
}
// ce qu'on peut faire ici : le bouton le dit, sous le pouce
function aFaire(t) {
  const b = $('tAgir'),
    ok = !!t && (jeu.butin || jeu.multi) && !me.dead && !(me.heal > 0) && !!(look_ || porte_ || etal_);
  montre(b, ok);
  if (ok) inscrire(b.firstElementChild, t);
  return ok ? '' : t;
}
