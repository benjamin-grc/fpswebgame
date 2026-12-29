/* ---------- inventaire : sac en grille, armes et accessoires, objets à terre ---------- */
const SW = 6,
  SH = 5,
  OBJ = {
    soin: {n: 'Trousse de soin', d: 'Rend 50 points de vie', w: 1, h: 1, r: 0},
    // les grenades : même nom et même description que sur la roue
    ...Object.fromEntries(SORTES.map(id => [id, {n: GREN[id].n, d: GREN[id].d, w: 1, h: 1, r: GREN[id].r_ || 0}]))
  };
const inf = id => PIECES[id] || OBJ[id];
me.sac = [];
me.att = W.map(() => ({}));
// place libre dans la grille ? sauf : objet qu'on est en train de déplacer
const libre = (x, y, w, h, sauf) =>
  x >= 0 &&
  y >= 0 &&
  x + w <= SW &&
  y + h <= SH &&
  !me.sac.some(o => o !== sauf && x < o.x + inf(o.id).w && o.x < x + w && y < o.y + inf(o.id).h && o.y < y + h);
// première place où l'objet tiendrait
function place_(id) {
  const p = inf(id);
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) if (libre(x, y, p.w, p.h)) return {id, x, y};
  return null;
}
function ranger(id) {
  const o = place_(id);
  if (o) me.sac.push(o);
  return !!o;
}
// soins et grenades sont de vrais objets du sac ; le reste du jeu continue de les compter
for (const [k, id] of [['med', 'soin'], ...SORTES.map(id => [GREN[id].c, id])])
  Object.defineProperty(me, k, {
    configurable: true,
    enumerable: true,
    get: () => me.sac.reduce((n, o) => n + (o.id === id), 0),
    set: v => {
      let n = me[k];
      while (n < v && ranger(id)) n++;
      while (n > v) {
        me.sac.splice(
          me.sac.findIndex(o => o.id === id),
          1
        );
        n--;
      }
    }
  });
// première grenade d'une sorte : si celle qu'on avait choisie est épuisée, on prend celle-là
function premiere(id) {
  if (!GREN[id]) return;
  if (stock(me.gs) <= 0) me.gs = id;
  if (roue.aide < 0) roue.aide = tm;
}
const mesArmes = () => (jeu.butin ? me.inv.filter(i => i >= 0) : w_().melee ? [] : [me.wi]);
// l'arme qui prend l'accessoire : celle en main d'abord, avec l'emplacement libre si possible
function pourArme(id, vide) {
  const l = [...new Set([me.wi, ...mesArmes()])].filter(i => mesArmes().includes(i) && va(i, id)),
    s = PIECES[id] && PIECES[id].s;
  return l.find(i => !me.att[i][s]) ?? (vide ? undefined : l[0]);
}
const sorteDe = id => Object.keys(PARK).find(k => PARK[k] === id);
function auSol(id) {
  if (!jeu.butin) return;
  const x = me.p.x - sin(me.yaw) * 0.9 + sr() * 0.4,
    z = me.p.z - cos(me.yaw) * 0.9 + sr() * 0.4,
    o = {y: me.p.y, vu: 1};
  PIECES[id] ? addX(id, x, z, o) : addI(sorteDe(id), x, z, {...o, pose: tm});
}
function fixer(i, id) {
  const s = PIECES[id].s,
    a = me.att[i],
    v = a[s];
  a[s] = id;
  monter(i, a);
  if (v && !ranger(v)) {
    auSol(v);
    gain(`Sac plein : ${inf(v).n} au sol`);
  }
  A.click(1300, 0.5, 0.05);
  hud();
}
// ramasser un accessoire : monté tout de suite si la place est libre, sinon dans le sac
function prendre(it) {
  const id = it.k === 'x' ? it.id : PARK[it.k] || null;
  if (!id) {
    if (utile(it) && !demander(it, () => prendre(it))) {
      look_ = null;
      ramasser(it);
    }
    return;
  }
  const i = PIECES[id] ? pourArme(id, 1) : undefined;
  if ((i !== undefined || place_(id)) && demander(it, () => prendre(it))) return;
  if (i !== undefined) {
    drip(it);
    look_ = null;
    fixer(i, id);
    gain(`${inf(id).n} monté sur ${court(i)}`);
  } else if (ranger(id)) {
    drip(it);
    look_ = null;
    premiere(id);
    A.click(1500, 0.4, 0.05);
    gain(`${inf(id).n} dans le sac`);
    hud();
  } else {
    gain('Sac plein');
    A.click(700, 0.25, 0.05);
  }
}
const court = i => W[i].name.split(' ').pop();
/* écran */
let sacO = false,
  prep = false, // avant d'entrer au village : ce qui est à terre, c'est ma réserve (795-extraction.js)
  tire = null,
  solS = '',
  solT = 0;
const srcs = new Map();
const el = (t, c, x) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (x != null) e.textContent = x;
  return e;
};
// dans les encres des menus ; brut : telle quelle, pour la roue des grenades
function icone(id, brut) {
  if (PIECES[id]) return vigPiece(id);
  const k = (brut ? 'b' : 'o') + id;
  if (vig_[k]) return vig_[k];
  let m = LM[sorteDe(id)].clone();
  if (id === 'fusee') {
    // au sol il est couché ; en vignette, on le veut de profil
    const o = fondre(pistoletEclairant(), bm);
    o.rotation.set(0, 0.2, 0);
    m = new T.Group().add(o);
  }
  const c = photo(m, 160, 160, 0);
  return (vig_[k] = (brut ? c : affiche_(c)).toDataURL());
}
function objet(id, src) {
  const p = inf(id),
    b = el('button', 'obj r' + p.r),
    im = el('img');
  b.type = 'button';
  im.src = icone(id);
  im.alt = '';
  im.draggable = false;
  b.append(im);
  if (p.t) b.append(el('em', '', p.t));
  b.setAttribute('aria-label', p.n);
  src.id = id;
  srcs.set(b, src);
  return b;
}
function dessiner() {
  if (prep) majPrep();
  srcs.clear();
  const f = document.activeElement,
    cle = f && f.dataset && f.dataset.c,
    vu = !!cle && f.matches(':focus-visible');
  // armes
  const A_ = $('sArmes');
  A_.textContent = '';
  for (let k = 0; k < (jeu.butin ? 2 : 1); k++) {
    const i = jeu.butin ? me.inv[k] : w_().melee ? -1 : me.wi,
      c = el('div', 'arme' + (i < 0 ? ' vide' : ` r${jeu.butin ? me.rar[i] || 0 : 0}${i === me.wi && !prep ? ' on' : ''}`));
    c.dataset.k = k;
    A_.append(c);
    if (i < 0) {
      c.append(
        el(
          'p',
          '',
          prep && !k && me.inv[1] < 0
            ? 'Sans arme, on vous donne un pistolet et deux chargeurs'
            : jeu.butin
              ? `Emplacement ${k + 1} vide`
              : 'Pas d’arme en main'
        )
      );
      continue;
    }
    const w = W[i],
      a = me.am[i],
      h = el('div', 'ti'),
      im = el('img'),
      t = el('button', 'tuile');
    t.type = 'button';
    t.dataset.c = 'a' + k;
    t.setAttribute('aria-label', w.name);
    im.src = vignette(i, me.att[i]);
    im.alt = '';
    im.draggable = false;
    t.append(im);
    h.append(el('b', '', w.name), el('span', '', `${a.m} / ${a.r}`));
    if (jeu.butin) {
      const q = el('button', '', 'Poser');
      q.type = 'button';
      q.dataset.poser = k;
      q.dataset.c = 'p' + k;
      h.append(q);
    }
    const em = el('div', 'ems');
    c.append(t, h, em);
    for (const s in EMPL) {
      const ok = MONT[i].ok[s],
        id = me.att[i][s],
        e = el('div', 'em' + (ok ? '' : ' non'));
      e.append(el('small', '', EMPL[s]));
      if (ok) {
        e.dataset.i = i;
        e.dataset.s = s;
        if (id) {
          const o = objet(id, {t: 'em', i, s});
          o.dataset.c = `e${i}${s}`;
          e.append(o);
        }
      }
      em.append(e);
    }
  }
  if (prep) A_.append(lignePlaques());
  // sac
  const g = $('sGrille');
  g.textContent = '';
  for (let y = 0; y < SH; y++)
    for (let x = 0; x < SW; x++) {
      const c = el('span', 'ca');
      c.style.gridArea = `${y + 1}/${x + 1}`;
      g.append(c);
    }
  for (const o of me.sac) {
    const p = inf(o.id),
      b = objet(o.id, {t: 'sac', o});
    b.style.gridArea = `${o.y + 1}/${o.x + 1}/span ${p.h}/span ${p.w}`;
    b.dataset.c = `s${o.x},${o.y}`;
    g.append(b);
  }
  sol();
  // sur les autres pages que la réserve, les accessoires s'effacent
  $('sacoche').classList.toggle('page', prep && onglet !== 'reserve');
  $('sRanger').hidden = !prep || !surMoi(1).length;
  if (cle) {
    const n = [...document.querySelectorAll('#sacoche [data-c]')].find(e => e.dataset.c === cle);
    if (n) n.focus({focusVisible: vu});
  }
}
// la page ouverte à droite, avant d'entrer (797-carriere.js)
let onglet = 'reserve';
const pres = () => (prep ? rayons() : aTerre());
const aTerre = () =>
  items
    .filter(it => hypot(it.x - me.p.x, it.z - me.p.z) < 3.2 && abs(it.y - me.p.y) < 1.6)
    .sort((a, b) => hypot(a.x - me.p.x, a.z - me.p.z) - hypot(b.x - me.p.x, b.z - me.p.z))
    .slice(0, 24);
const NOMS = {
  j: it => nb(it.q, 'jeton'),
  y: it => `Médaille : ${MEDAILLES[it.i].n}`,
  a: it => `${balles(it)} balles\n${court(it.i)}`,
  p: () => 'Plaque de blindage'
};
// une arme, des balles ou une plaque : ce qui n'a pas de place dans le sac
function boite_(it) {
  const b = el('button', 'obj ' + (it.k === 'w' ? 'ar r' + (it.rar || 0) : 'tx'));
  b.type = 'button';
  if (it.k === 'w') {
    const im = el('img');
    im.src = vignette(it.i, it.att);
    im.alt = '';
    im.draggable = false;
    b.append(im, el('em', '', court(it.i)));
  } else b.append(el('span', '', NOMS[it.k](it)));
  return b;
}
function sol() {
  const s = $('sSol'),
    l = jeu.butin ? pres() : Object.keys(PIECES);
  solS = prep ? 'c' : jeu.butin ? l.map(it => items.indexOf(it) + it.k).join() : 'r';
  for (const [b, q] of srcs) if (q.t === 'sol') srcs.delete(b);
  s.textContent = '';
  $('sOng').replaceChildren(...(prep ? [onglets()] : []));
  $('sTitre').textContent = prep ? titre_() : jeu.butin ? 'À terre' : 'Réserve';
  $('sTraiter').hidden = true;
  if (prep && onglet !== 'reserve') return PAGES[onglet](s);
  const g = el('div', 'li');
  s.append(g);
  if (!l.length)
    g.append(el('p', '', prep ? coffre.dit || 'Elle est vide : ressortez vivant du village pour la remplir.' : 'Rien à portée de main.'));
  l.forEach((it, n) => {
    let b;
    if (!jeu.butin) b = objet(it, {t: 'sol'});
    else if (it.k === 'x') b = objet(it.id, {t: 'sol', it});
    else if (PARK[it.k]) b = objet(PARK[it.k], {t: 'sol', it});
    else {
      b = boite_(it);
      srcs.set(b, {t: 'sol', it, id: null});
    }
    if (b.className.includes('obj r')) {
      const p = inf(srcs.get(b).id);
      if (p && p.w > 1) b.classList.add('lg');
    }
    b.dataset.c = 't' + n;
    if (prep && it.nb > 1) b.append(el('i', 'nb', '×' + it.nb));
    g.append(b);
  });
}
function fiche(b) {
  const q = b && srcs.get(b),
    f = $('fiche');
  f.textContent = '';
  const tu = b && !q && b.closest('.arme');
  if (tu) return f.append(...jauges(jeu.butin ? me.inv[+tu.dataset.k] : me.wi));
  if (q && (q.t === 'achat' || q.t === 'vente')) return choisirEtal(b);
  if (!q) {
    f.textContent =
      prep && onglet !== 'reserve'
        ? DITS[onglet] || ''
        : prep
          ? 'Cliquez sur ce que vous voulez emporter, ou glissez-le. Si vous tombez au village, tout ce que vous portez est perdu.'
          : !jeu.butin
            ? 'Choisissez un accessoire : il se monte sur votre arme.'
            : isT
              ? 'Touche un objet pour le monter, le prendre ou l’utiliser. Glisse-le à terre pour le jeter.'
              : pad.on
                ? 'Croix : monter, prendre ou utiliser. Carré : jeter. Rond : refermer.'
                : 'Glissez un objet où vous voulez. Un clic le monte, le prend ou l’utilise ; clic droit pour le jeter.';
    return;
  }
  if (q.it && q.it.k === 'w') {
    const l = Object.values(q.it.att || {}).map(id => inf(id).n);
    f.append(el('b', '', [W[q.it.i].name, RAR[q.it.rar].n, ...l].join(', ')), ...jauges(q.it.i, q.it));
    return;
  }
  const p = inf(q.id);
  if (!p) {
    f.append(el('b', '', NOMS[q.it.k](q.it)));
    return;
  }
  f.append(el('b', '', p.n + (PIECES[q.id] ? ', ' + RAR[p.r].n : '')), el('span', '', p.d));
  if (GREN[q.id] && !isT) f.append(el('small', '', `${K('grenade')} pour lancer, maintenir pour choisir`));
  if (PIECES[q.id]) {
    const l = mesArmes()
      .filter(i => va(i, q.id))
      .map(court);
    f.append(el('small', '', l.length ? `Va sur : ${l.join(', ')}` : 'Ne va sur aucune de vos armes'));
  }
}
// de quoi juger une arme : dégâts, recul, chargeur ; it : un objet, sinon l'arme que je porte, avec l'effet de ses accessoires
function jauges(i, it) {
  const B = BASEW[i],
    w = W[i],
    rar = it ? it.rar || 0 : me.rar[i] || 0,
    d = el('div', 'jau'),
    barre = (n, v, c) => {
      const e = el('div', '', n),
        u = el('u'),
        b = el('i', c);
      b.style.width = clamp(v, 0.04, 1) * 100 + '%';
      u.append(b);
      e.append(u);
      d.append(e);
    };
  barre('Dégâts', sqrt((w.dmg * (w.pel || 1) * (1 + 0.09 * rar)) / 150));
  if (it) barre('Recul', sqrt((RL[i].rk * (1 - 0.12 * rar)) / 3));
  else
    for (const [n, v] of [
      ['Contrôle', 1 / (w.mo.v * (0.6 + 0.4 * w.mo.l))],
      ['Au jugé', 1 / w.mo.j],
      ['Visée', B.ads / w.ads]
    ])
      barre(n, v / 2.3, v > 1.02 ? 'bon' : v < 0.98 ? 'mal' : '');
  const m = el('div', '', 'Chargeur'),
    n = it ? (it.att && it.att.cha === 'grand' ? Math.round(B.mag * PIECES.grand.mag) : B.mag) : w.mag;
  m.append(el('strong', '', nb(n, w.nc && w.pel ? 'cartouche' : 'balle')));
  d.append(m);
  return [d];
}
function sortir(q) {
  if (q.t === 'sac') me.sac.splice(me.sac.indexOf(q.o), 1);
  else if (q.t === 'em') {
    delete me.att[q.i][q.s];
    monter(q.i, me.att[q.i]);
  } else if (q.it) drip(q.it);
}
// l'accessoire q va-t-il sur l'arme ou l'emplacement v ?
function monterait(q, v) {
  const i = v.t === 'em' ? v.i : jeu.butin ? me.inv[v.k] : me.wi;
  return PIECES[q.id] && i >= 0 && va(i, q.id) && (v.t === 'arme' || PIECES[q.id].s === v.s) && !(q.t === 'em' && q.i === i) ? i : -1;
}
// déplace un objet vers un emplacement d'arme, une case du sac ou le sol
function deplacer(q, v) {
  if (q.t === 'achat' || q.t === 'vente') return commercer(q);
  const id = q.id,
    arme = v.t === 'em' || v.t === 'arme';
  let ok = false;
  // à terre : on le demande, sauf s'il n'irait pas là
  if (q.it && v.t !== 'sol' && (id ? !arme || monterait(q, v) >= 0 : q.it.k !== 'w' || v.t === 'arme'))
    if (demander(q.it, () => deplacer(q, v))) return true;
  if (q.it && q.it.k === 'w') {
    if (v.t === 'arme' && jeu.butin) {
      if (me.inv[v.k] >= 0 && !me.inv.includes(-1) && !me.inv.includes(q.it.i)) {
        me.wi = me.inv[v.k];
        me.sw = 0;
      }
      me.sw = 0;
      grab(q.it);
      ok = true;
    }
  } else if (!id) {
    if (q.it && v.t !== 'sol') {
      prendre(q.it);
      ok = true;
    }
  } else if (arme) {
    const i = monterait(q, v);
    if (i >= 0) {
      sortir(q);
      fixer(i, id);
      ok = true;
    }
  } else if (v.t === 'sac') {
    const p = inf(id);
    if (libre(v.x, v.y, p.w, p.h, q.t === 'sac' ? q.o : null)) {
      if (q.t === 'sac') {
        q.o.x = v.x;
        q.o.y = v.y;
      } else {
        sortir(q);
        me.sac.push({id, x: v.x, y: v.y});
      }
      ok = true;
    } else if (q.t !== 'sac' && ranger(id)) {
      sortir(q);
      ok = true;
    }
  } else if (v.t === 'sol' && q.t !== 'sol') {
    sortir(q);
    auSol(id);
    ok = true;
  }
  A.click(ok ? 1500 : 700, ok ? 0.35 : 0.2, 0.05);
  hud();
  dessiner();
  return ok;
}
// un clic : monter, démonter, prendre ou utiliser ; chez le marchand, la souris choisit seulement, et c'est le bouton qui paie
function agir(b, souris) {
  const q = srcs.get(b);
  if (!q) return;
  if (q.t === 'achat' || q.t === 'vente') return souris ? choisirEtal(b) : commercer(q);
  if (q.it && q.it.k === 'w') {
    deplacer(q, {t: 'arme', k: max(0, me.inv.indexOf(me.wi))});
    return;
  }
  if (q.it && (!q.id || jeu.multi)) {
    prendre(q.it);
    dessiner();
    return;
  }
  // avant d'entrer, un clic remet dans la réserve
  if (prep && q.t === 'sac' && !PIECES[q.id]) {
    deplacer(q, {t: 'sol'});
    return;
  }
  if (q.id === 'soin' && q.t === 'sac') {
    if (me.hp < 100) {
      fermer();
      heal();
    } else dire('Vie déjà pleine');
    return;
  }
  if (GREN[q.id] && q.t === 'sac') {
    choisir(q.id);
    dire(q.id === 'fusee' ? 'Pistolet éclairant : prêt à tirer' : `${GREN[q.id].n} : c’est elle qui partira au prochain lancer`);
    return;
  }
  if (q.t === 'em') {
    if (ranger(q.id)) sortir(q);
    else {
      sortir(q);
      auSol(q.id);
    }
    A.click(1100, 0.4, 0.05);
    hud();
    dessiner();
    return;
  }
  const i = PIECES[q.id] ? pourArme(q.id) : undefined;
  if (i !== undefined && (q.t === 'sac' || !jeu.butin || !me.att[i][PIECES[q.id].s])) {
    sortir(q);
    fixer(i, q.id);
    dessiner();
    return;
  }
  if (q.t === 'sol') {
    if (ranger(q.id)) {
      if (q.it) sortir(q);
      A.click(1500, 0.35, 0.05);
      hud();
      dessiner();
    } else dire('Sac plein');
  } else dire('Ne va sur aucune de vos armes');
}
function jeter(b) {
  const q = srcs.get(b);
  if (q && !['sol', 'achat', 'vente'].includes(q.t) && q.id) deplacer(q, {t: 'sol'});
}
function dire(t) {
  $('fiche').textContent = t;
  A.click(700, 0.2, 0.05);
}
function quitter(k) {
  poserArme(k);
  const n = me.inv.find(i => i >= 0) ?? FIST;
  if (!me.inv.includes(me.wi)) {
    me.sw = 0;
    me.wi = n;
  }
  hud();
  dessiner();
}
function ouvrir() {
  if (!prep && (state !== 'play' || me.dead || sacO)) return;
  $('sPrep').hidden = $('sProfil').hidden = $('sDit').hidden = !prep;
  $('sacoche').classList.toggle('prep', prep);
  $('sFermer').textContent = prep ? 'Retour' : 'Refermer';
  sacO = true;
  toutLacher();
  inp.jx = inp.jy = 0;
  document.body.style.cursor = '';
  rendre();
  $('sacoche').hidden = false;
  $('touch').hidden = true;
  dessiner();
  fiche();
  A.click(900, 0.4, 0.07);
  if (pad.on) {
    const b = $('sSol').querySelector('button') || $('sFermer');
    b.focus({focusVisible: true});
  }
}
function fermer(sec) {
  if (!sacO) return;
  sacO = false;
  tire && lacher();
  $('sacoche').hidden = true;
  if (prep) {
    prep = false;
    $('menu').hidden = false;
    A.click(800, 0.3, 0.06);
    return;
  }
  $('touch').hidden = !isT;
  if (!sec && state === 'play' && !pad.on) lock();
  A.click(800, 0.3, 0.06);
}
// à chaque image : objets à portée, fermeture si l'on tombe
function sacTick(dt) {
  if (!sacO || prep) return;
  if (state !== 'play' || me.dead) {
    fermer(1);
    return;
  }
  if ((solT -= dt) < 0 && !tire && jeu.butin) {
    solT = 0.35;
    if (
      solS !==
      pres()
        .map(it => items.indexOf(it) + it.k)
        .join()
    )
      sol();
  }
}
/* souris et doigt */
function lacher() {
  if (tire && tire.g) tire.g.remove();
  tire = null;
  for (const e of document.querySelectorAll('#sacoche .ok,#sacoche .ko,#sacoche .pris')) e.classList.remove('ok', 'ko', 'pris');
}
function vise(x, y) {
  const e = document.elementFromPoint(x, y);
  if (!e) return null;
  const em = e.closest('.em[data-s]');
  if (em) return {t: 'em', i: +em.dataset.i, s: em.dataset.s, e: em};
  const ar = e.closest('.arme');
  if (ar) return {t: 'arme', k: +ar.dataset.k, e: ar};
  if (e.closest('#sGrille')) {
    const r = $('sGrille').getBoundingClientRect(),
      u = r.width / SW,
      h = r.height / SH,
      p = inf(tire.q.id) || {w: 1, h: 1};
    return {
      t: 'sac',
      x: clamp(Math.round((x - r.left) / u - p.w / 2), 0, SW - p.w),
      y: clamp(Math.round((y - r.top) / h - p.h / 2), 0, SH - p.h),
      e: null
    };
  }
  if (e.closest('#sSol')) return {t: 'sol', e: $('sSol')};
  return null;
}
{
  const s = $('sacoche');
  s.addEventListener('pointerdown', e => {
    const b = e.target.closest('.obj');
    if (!b || e.button === 1) return;
    e.preventDefault();
    if (e.button === 2) {
      jeter(b);
      return;
    }
    b.focus({focusVisible: false});
    fiche(b);
    tire = {q: srcs.get(b), b, x: e.clientX, y: e.clientY, g: null, id: e.pointerId};
  });
  addEventListener('pointermove', e => {
    if (!tire || e.pointerId !== tire.id) return;
    if (!tire.g) {
      if (hypot(e.clientX - tire.x, e.clientY - tire.y) < 6) return;
      const r = tire.b.getBoundingClientRect(),
        g = (tire.g = tire.b.cloneNode(true));
      g.classList.add('vole');
      g.style.width = r.width + 'px';
      g.style.height = r.height + 'px';
      g.style.gridArea = '';
      s.append(g);
      tire.b.classList.add('pris');
      if (PIECES[tire.q.id])
        for (const m of s.querySelectorAll('.em[data-s]'))
          if (PIECES[tire.q.id].s === m.dataset.s && va(+m.dataset.i, tire.q.id)) m.classList.add('ok');
    }
    tire.g.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-50%)`;
    for (const c of s.querySelectorAll('.ca.ok,.ca.ko')) c.classList.remove('ok', 'ko');
    const v = vise(e.clientX, e.clientY);
    if (v && v.t === 'sac' && tire.q.id) {
      const p = inf(tire.q.id),
        l = libre(v.x, v.y, p.w, p.h, tire.q.t === 'sac' ? tire.q.o : null),
        c = [...s.querySelectorAll('.ca')];
      for (let y = 0; y < p.h; y++)
        for (let x = 0; x < p.w; x++) {
          const n = c[(v.y + y) * SW + v.x + x];
          if (n) n.classList.add(l ? 'ok' : 'ko');
        }
    }
  });
  addEventListener('pointerup', e => {
    if (!tire || e.pointerId !== tire.id) return;
    const {q, b, g} = tire,
      v = g ? vise(e.clientX, e.clientY) : null;
    lacher();
    if (!g) agir(b, 1);
    else if (v) deplacer(q, v);
    else dessiner();
  });
  addEventListener('pointercancel', () => tire && lacher());
  s.addEventListener('click', e => {
    if (e.target.closest('[data-plaque]')) {
      rangerPlaque();
      return;
    }
    const o = e.target.closest('[data-page]');
    if (o) {
      onglet = o.dataset.page;
      fiche();
      dessiner();
      $('sSol').scrollTop = 0;
      return;
    }
    if (e.target.closest('#sTraiter')) {
      const q = srcs.get(etale());
      if (q) commercer(q);
      return;
    }
    const mi = e.target.closest('[data-mission]');
    if (mi) {
      toucherMission(mi.dataset.mission);
      return;
    }
    const p = e.target.closest('[data-poser]');
    if (p) {
      quitter(+p.dataset.poser);
      return;
    }
    if (e.target.closest('#sFermer')) {
      fermer();
      return;
    }
    const b = e.target.closest('.obj');
    if (b && e.detail === 0) agir(b);
  });
  s.addEventListener('contextmenu', e => e.preventDefault());
  s.addEventListener('dragstart', e => e.preventDefault());
  for (const n of ['pointerover', 'focusin'])
    s.addEventListener(n, e => {
      if (tire) return;
      const b = e.target.closest('.obj,.tuile'),
        q = b && srcs.get(b);
      // survoler l'étal ne change pas ce qu'on a choisi
      if (b && !(n === 'pointerover' && q && /achat|vente/.test(q.t))) fiche(b);
    });
}
/* à la manette (aller et cran : 87-manette.js) */
function sacPad(dt, hit, now, x, y) {
  if (hit('o')) {
    fermer();
    return;
  }
  const l = [...document.querySelectorAll('#sacoche button')].filter(e => e.offsetParent);
  if (!l.length) return;
  let a = document.activeElement;
  if (!l.includes(a)) {
    a = l[0];
    a.focus({focusVisible: true});
  }
  const dx = now[PB.rt] || x > 0.6 ? 1 : now[PB.lf] || x < -0.6 ? -1 : 0,
    dy = now[PB.dn] || y > 0.6 ? 1 : now[PB.up] || y < -0.6 ? -1 : 0;
  if (cran(dt, dx, dy, 0.13)) aller(l, a, dx, dy);
  if (hit('x')) a.click();
  if (hit('c')) jeter(a);
}
// grossissement de la lunette variable, puis laser
function change() {
  const w = w_();
  if (!w.zooms) return;
  w.zi = w.zi ? 0 : 1;
  w.zoom = w.zooms[w.zi];
  A.click(2300, 0.35, 0.03);
}
function bascule() {
  if (!w_().mo.las) return;
  me.las = !me.las;
  A.click(2700, 0.3, 0.02);
  gain(me.las ? 'Laser allumé' : 'Laser éteint');
}
