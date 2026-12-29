/* ---------- extraction : entrer, fouiller, ressortir vivant ---------- */
// Le village est toujours ouvert : on y entre et on en sort quand on veut. Ce qu'on sort est gardé dans sa réserve, sur le serveur
// (classe Reserve de serveur/index.js) ; ce qu'on emporte en est retiré à l'entrée, et reste au village si l'on tombe.
const SORTIES = [
    {n: 'route du nord', x: 1, z: -97},
    {n: 'route du sud', x: -2.5, z: 96},
    {n: 'route de l’est', x: 97, z: -5.5},
    {n: 'chemin de l’ouest', x: -96, z: -2.5},
    {n: 'ponton du lac', x: -53.6, z: 60}
  ],
  CERCLE = 4, // rayon où il faut se tenir
  TENIR = 10, // secondes
  part = {i: -1, t: 0, dit: 0}, // je suis en train de partir : sortie, temps passé
  alerte = {i: -1, t: -99}; // quelqu'un d'autre s'en va
const hautSortie = s => max(H(s.x, s.z), s.x < -45 && s.z > 58 ? 0.19 : -9);
// loin des autres, et loin des sorties ouvertes : il faut traverser le village
function entree() {
  const l = [...net.gens.values()].filter(j => !j.mort && !j.dehors && j.file.length).map(j => j.file[j.file.length - 1]);
  let lieu = [0, 42],
    note = -1;
  for (let k = 0; k < 200; k++) {
    const t = rnd(-92, 92),
      d = rnd(80, 98) * (random() < 0.5 ? -1 : 1),
      [x, z] = random() < 0.5 ? [t, d] : [d, t];
    if (!free(x, z) || MC.lac(x, z) < 1.15) continue;
    const n =
      min(75, ...l.map(e => hypot(e[1] - x, e[3] - z))) +
      min(70, ...net.sorties.map(i => hypot(SORTIES[i].x - x, SORTIES[i].z - z))) +
      rnd(20);
    if (n > note) {
      note = n;
      lieu = [x, z];
    }
  }
  return [...lieu, atan2(lieu[0] - MILIEU[0], lieu[1] - MILIEU[1])];
}
/* les deux sorties ouvertes : un cercle au sol, une fumée verte qu'on voit de loin */
const cercles = [0, 1].map(() => {
  const m = new T.Mesh(
    new T.RingGeometry(CERCLE - 0.22, CERCLE, 48).rotateX(-PI / 2),
    new T.MeshBasicMaterial({color: C('#7bd06a'), transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false})
  );
  m.visible = false;
  scene.add(m);
  return m;
});
let fumT = 0;
function sortieTick(dt) {
  net.sorties.forEach((i, k) => {
    const s = SORTIES[i];
    cercles[k].visible = true;
    cercles[k].position.set(s.x, hautSortie(s) + 0.06, s.z);
  });
  visiter();
  if ((fumT -= dt) < 0) {
    fumT = 0.16;
    for (const i of net.sorties) {
      const s = SORTIES[i],
        p = V(s.x, hautSortie(s) + 0.3, s.z);
      if (p.distanceTo(cam.position) < 150)
        smoke.add(p, 0.5 + sr() * 0.35, rnd(2.4, 3.6), sr() * 0.35, rnd(3.5, 5), 0.5, rnd(2.4, 3.6), [0.36, 0.72, 0.3], 0.62, -0.1, 0.1);
    }
  }
  // sur le cercle, vivant : dix secondes. Une sortie qui se ferme laisse finir ceux qui avaient commencé
  const la = i =>
    i >= 0 && !me.dead && hypot(me.p.x - SORTIES[i].x, me.p.z - SORTIES[i].z) < CERCLE && abs(me.p.y - hautSortie(SORTIES[i])) < 2.5;
  if (!la(part.i)) {
    part.i = net.etat === 'salle' ? (net.sorties.find(la) ?? -1) : -1;
    part.t = 0;
    if (part.i >= 0) {
      envoyer(['l', part.i]);
      A.cloche(4);
      annonce('La cloche sonne : on sait que vous partez');
    }
  } else if ((part.t += dt) >= TENIR) {
    exped.sortie = part.i;
    part.i = -1;
    rentrer(true);
  }
  // en haut de l'écran : par où sortir, et pendant combien de temps
  const s = max(0, Math.ceil((net.jusque - performance.now()) / 1000)),
    dit = net.sorties.map(i => SORTIES[i].n).join(', ') + ` : ${floor(s / 60)} min ${String(s % 60).padStart(2, '0')}`;
  if (net.etat !== 'coupe' && $('zn').textContent !== dit) {
    $('zn').textContent = dit;
    $('zn').className = '';
  }
}
const sortieTip = () =>
  part.i >= 0
    ? `Sortie dans ${Math.ceil(TENIR - part.t)} s : restez dans le cercle`
    : tm - lootT < 8
      ? 'Pour sortir vivant : les cercles verts, sur la carte'
      : '';
// sur la petite carte : les sorties, ramenées au bord quand elles sont loin ; celle par où quelqu'un part clignote
function carteSorties(g) {
  for (const i of new Set([...net.sorties, ...(tm - alerte.t < 12 ? [alerte.i] : [])])) {
    const s = SORTIES[i],
      k = min(1, 54 / (hypot(s.x - me.p.x, s.z - me.p.z) || 1)),
      chaud = alerte.i === i && tm - alerte.t < 12;
    g.fillStyle = chaud && tm % 0.6 < 0.3 ? '#c4573f' : '#8cc46a';
    g.strokeStyle = '#1e2636';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc((s.x - me.p.x) * k, (s.z - me.p.z) * k, 4, 0, 7);
    g.fill();
    g.stroke();
  }
}
Object.assign(RECU, {
  x(a, b, reste) {
    const neuf = net.sorties.length && dansLeJeu();
    net.sorties = [a, b].filter(i => SORTIES[i]);
    net.jusque = performance.now() + reste;
    if (neuf) annonce(`Les sorties changent : ${net.sorties.map(i => SORTIES[i].n).join(', ')}`);
  },
  // quelqu'un est en train de partir
  l(id, i) {
    if (!dansLeJeu() || !SORTIES[i]) return;
    alerte.i = i;
    alerte.t = tm;
    A.cloche(4);
    annonce(`La cloche sonne ! Départ : ${SORTIES[i].n}`);
  },
  // il n'est plus au village
  d(id, vivant, s) {
    const j = net.gens.get(id);
    if (id === net.id) net.s = s;
    if (j) {
      Object.assign(j, {s, dehors: true, mort: false});
      if (vivant) {
        j.file.length = 0;
        if (j.b) {
          j.b.dead = true;
          j.b.g.visible = false;
        }
        annonce(`${j.nom} est sorti du village`);
      } else j.mort = true;
    }
    majAmis();
  },
  // un objet du village est revenu
  w(n) {
    net.pris.delete(n);
    const it = dansLeJeu() && net.semes.get(n);
    if (it && !items.some(e => e.n === n)) put({...it, att: {...it.att}});
  },
  // plus personne au village : il est remis à neuf
  u(graine) {
    net.graine = graine;
    for (const l of [net.pris, net.poses, net.portes, net.casse]) l.clear();
    if (!dansLeJeu()) return;
    clearLoot();
    resetWorld();
    semer();
  }
});

/* ---------- ma réserve ---------- */
const LETTRES = 'BCDFGHJKLMNPQRST';
const coffre = {
  code: '',
  v: 0, // numéro de l'état lu sur le serveur
  l: [], // les objets
  dit: '', // en attendant la réserve, ou à sa place
  pret: false,
  occupe: false,
  bilan: '',
  attente: [], // ce qui est sorti du village et que le serveur n'a pas encore rangé : {code, op, plus, si, g}
  lu: false, // le serveur a répondu au moins une fois
  // la carrière : jetons, expérience, médailles, avancée des missions, missions payées, totaux
  j: 0,
  x: 0,
  md: [],
  c: {},
  f: [],
  s: {}
};
const memoire = (k, v) => {
  try {
    if (v === undefined) return localStorage.getItem(k);
    localStorage.setItem(k, v);
  } catch (e) {}
  return null;
};
const codeReserve = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), v => LETTRES[v % 16]).join('');
{
  const c = memoire('ldr-reserve');
  coffre.code = /^[A-Z]{16}$/.test(c || '') ? c : codeReserve();
  if (c !== coffre.code) memoire('ldr-reserve', coffre.code);
  try {
    coffre.attente = (JSON.parse(memoire('ldr-a-ranger')) || []).filter(a => a.code && a.op && a.plus);
  } catch (e) {}
}
const neufOp = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
// un objet, écrit avec des noms : la réserve doit rester lisible quand le jeu change
const pourCoffre = it =>
  it.k === 'w'
    ? ['w', court(it.i), it.m || 0, it.rar || 0, ...Object.values(it.att || {})]
    : it.k === 'a'
      ? ['a', court(it.i), balles(it)]
      : it.k === 'x'
        ? ['x', it.id]
        : [it.k];
function duCoffre([k, a, m, rar, ...att]) {
  const i = W.findIndex((w, j) => !w.melee && court(j) === a);
  if (k === 'w') {
    const it = {k, i, m, rar: RAR[rar] ? rar : 0, old: 1, att: {}};
    for (const id of att) if (PIECES[id] && i >= 0 && va(i, id)) it.att[PIECES[id].s] = id;
    return i >= 0 && it;
  }
  if (k === 'a') return i >= 0 && m > 0 && {k, i, q: m};
  if (k === 'x') return PIECES[a] && {k, id: a, rar: PIECES[a].r};
  return LM[k] && {k};
}
// une demande au serveur ; faux si la réserve a changé entre-temps, erreur s'il ne répond pas
async function allerAuCoffre(corps, code = coffre.code, surPlace) {
  const c = new AbortController(),
    t = setTimeout(() => c.abort(), 8000);
  try {
    const r = await fetch('/reserve/' + code, {method: 'POST', body: JSON.stringify(corps), signal: c.signal});
    if (!r.ok && r.status !== 409) throw Object.assign(new Error('réserve : ' + r.status), {refus: r.status === 400});
    const {l, ...vu} = await r.json();
    if (code === coffre.code) {
      Object.assign(coffre, vu, {lu: true});
      // chez le marchand, la liste d'ici est déjà à jour
      if (!surPlace || !r.ok) {
        coffre.l = [];
        for (const it of l.map(duCoffre)) if (it) garderAuCoffre(it);
      }
      majProfil();
    }
    return r.ok;
  } finally {
    clearTimeout(t);
  }
}
// ce qu'on a sorti est noté ici tant que le serveur ne l'a pas : ni coupure ni page fermée ne le fait perdre
let vidage = null;
const noterAttente = () => memoire('ldr-a-ranger', JSON.stringify(coffre.attente));
// l : objets ; g : jetons, expérience, médailles… comme l'attend le serveur
function rangerAuCoffre(l, g) {
  if (!l.length && !g) return;
  coffre.attente.push({code: coffre.code, op: neufOp(), plus: l.map(pourCoffre), ...(g && {g})});
  noterAttente();
  viderAttente().catch(() => {});
}
async function vider_() {
  while (coffre.attente.length) {
    const {code, ...corps} = coffre.attente[0];
    try {
      await allerAuCoffre(corps, code);
    } catch (e) {
      // refusé pour de bon : le garder bloquerait tous les suivants
      if (!e.refus) throw e;
    }
    coffre.attente.shift();
    noterAttente();
  }
}
// une seule à la fois : la suivante attend la même
const viderAttente = () => (vidage ||= vider_().finally(() => (vidage = null)));
// put() et drip() passent par ici quand on se prépare ; toutes les balles d'une même arme font un seul tas
function garderAuCoffre(it) {
  const q = it.k === 'a' && coffre.l.find(e => e.k === 'a' && e.i === it.i);
  if (q) q.q += balles(it);
  else coffre.l.push(it.k === 'a' ? {k: 'a', i: it.i, q: balles(it)} : it);
  return it;
}
const sortirDuCoffre = it => (coffre.l = coffre.l.filter(e => e !== it));
// les objets pareils ne prennent qu'une case, avec leur nombre ; les armes d'abord, les plus rares en tête
function rayons() {
  const g = new Map();
  for (const it of coffre.l) {
    const c = it.k === 'w' ? it : it.k + (it.id ?? it.i ?? ''),
      q = g.get(c);
    if (q) q.nb++;
    else {
      it.nb = 1;
      g.set(c, it);
    }
  }
  return [...g.values()].sort((a, b) => 'wampgflx'.indexOf(a.k) - 'wampgflx'.indexOf(b.k) || (b.rar || 0) - (a.rar || 0));
}
/* ce que j'emporte */
function prendreEnMain(i) {
  me.wi = i;
  me.sw = 0;
  const q = coffre.l.find(e => e.k === 'a' && e.i === i);
  if (q) puiser(q, 3);
}
// n chargeurs du tas de balles, pour une arme que j'emporte
function puiser(it, n) {
  if (!me.inv.includes(it.i)) return dire(`Prenez d’abord l’arme : ${W[it.i].name}`);
  const b = min(it.q, BASEW[it.i].mag * n);
  me.am[it.i].r += b;
  if (!(it.q -= b)) drip(it);
  A.click(1900, 0.3, 0.04);
}
function rendreBalles(i) {
  if (me.am[i].r) put({k: 'a', i, q: me.am[i].r});
  me.am[i].r = 0;
}
function lignePlaques() {
  const n = floor(me.ar / 50),
    p = el('p', 'pl');
  p.append(el('span', '', n ? `Blindage : ${nb(n, 'plaque')}` : 'Blindage : aucun'));
  if (n) {
    const b = el('button', 'pt', 'Retirer');
    b.type = 'button';
    b.dataset.plaque = 1;
    b.dataset.c = 'pl';
    p.append(b);
  }
  return p;
}
function rangerPlaque() {
  if (me.ar < 50) return;
  me.ar -= 50;
  put({k: 'p'});
  dessiner();
}
function toutRanger() {
  for (const k of [0, 1]) if (me.inv[k] >= 0) poserArme(k);
  for (const {id} of me.sac.splice(0)) auSol(id);
  while (me.ar >= 50) {
    me.ar -= 50;
    put({k: 'p'});
  }
  me.wi = FIST;
}
// la connexion est perdue pour de bon : ce n'est pas une mort, on garde ce qu'on portait
function sauver() {
  const {l, g} = recolte(true);
  rangerAuCoffre(l, g);
  me.inv = [-1, -1];
  me.sac = [];
  me.am.forEach(a => (a.r = 0));
  me.ar = me.jet = 0;
  me.mdl = [];
}
/* l'écran d'avant l'entrée */
function majPrep() {
  $('sBilan').textContent = coffre.bilan;
  $('sEntrer').disabled = coffre.occupe;
  $('sEntrer').textContent = coffre.occupe ? 'On y va…' : 'Entrer dans le village';
  $('sCode').textContent = coffre.code.replace(/.{4}(?=.)/g, '$&-');
  $('sPartie').hidden = net.etat !== 'salle';
  $('sLien').textContent = net.code;
  majCompte();
  majProfil();
}
// bilan : ce qu'il faut dire en revenant du village
function preparer(bilan = '', page = 'reserve') {
  // une partie en solo laissée en pause s'arrête là
  if (state !== 'menu') auMenu();
  jeu = MODES.extraction;
  Object.assign(me, {dead: false, hp: 100, ar: 0, heal: 0, sw: 0, rel: 0, wi: FIST, inv: [-1, -1], sac: [], jet: 0, mdl: []});
  me.att = W.map(() => ({}));
  W.forEach((w, i) => monter(i, {}));
  me.am = W.map(w => ({m: w.melee ? 1 : 0, r: 0}));
  me.rar.fill(0);
  part.i = -1;
  coffre.bilan = bilan;
  onglet = page;
  prep = true;
  $('menu').hidden = true;
  ouvrir();
  ouvrirCoffre();
}
async function ouvrirCoffre() {
  coffre.pret = false;
  coffre.l = [];
  coffre.dit = 'On ouvre votre réserve…';
  dessiner();
  try {
    await viderAttente();
    await allerAuCoffre({});
    coffre.pret = true;
    coffre.dit = '';
    if (onglet === 'bilan') monterBarre();
  } catch (e) {
    coffre.l = [];
    coffre.dit = 'Votre réserve ne répond pas. Vous pouvez entrer avec le pistolet, ou réessayer en revenant au menu.';
  }
  if (prep) dessiner();
}
let paquet = null; // ce que j'emporte, le temps d'entrer
async function entrerAuVillage() {
  if (coffre.occupe || !prep) return;
  coffre.occupe = true;
  majPrep();
  // seul pour l'instant : on ouvre une partie, où les amis pourront venir
  if (net.etat === 'hors') {
    $('aExtra').checked = true;
    appeler('creer', codeNeuf());
    for (let k = 0; k < 100 && net.etat === 'appel'; k++) await new Promise(r => setTimeout(r, 100));
  }
  if (net.etat !== 'salle' || !prep) {
    coffre.occupe = false;
    if (prep) {
      majPrep();
      dire(
        net.etat === 'hors'
          ? 'Le village est injoignable : vérifiez votre connexion'
          : 'Connexion perdue, on réessaie : attendez un instant'
      );
    }
    return;
  }
  // ce que j'emporte quitte la réserve avant que j'entre. Sans réponse, on répète la même demande : elle ne comptera qu'une fois
  if (coffre.pret && surMoi(1).length) {
    const corps = {op: neufOp(), v: coffre.v, l: coffre.l.map(pourCoffre)};
    // si la réponse se perd ou si la page se ferme juste là, ce qui a quitté la réserve y retournera
    const retour = {code: coffre.code, op: neufOp(), si: corps.op, plus: surMoi(1).map(pourCoffre)};
    coffre.attente.push(retour);
    noterAttente();
    let ok = null;
    for (let k = 0; k < 5 && ok === null; k++)
      try {
        ok = await allerAuCoffre(corps);
      } catch (e) {
        await new Promise(r => setTimeout(r, 700));
      }
    if (ok !== null) {
      coffre.attente = coffre.attente.filter(a => a !== retour);
      noterAttente();
    }
    if (!ok || !prep) {
      coffre.occupe = false;
      if (prep)
        preparer(
          ok === null
            ? 'Votre réserve ne répond pas : réessayez dans un instant.'
            : 'Votre réserve a changé entre-temps : refaites votre choix.'
        );
      return;
    }
  }
  coffre.occupe = false;
  partir_();
  paquet = {
    inv: [...me.inv],
    att: me.att.map(a => ({...a})),
    am: me.am.map(a => ({...a})),
    rar: [...me.rar],
    sac: me.sac.map(o => ({...o})),
    ar: me.ar
  };
  prep = sacO = false;
  $('sacoche').hidden = true;
  go('extraction');
}
// appelé par spawnMe : sans arme, on a le pistolet ; sans trousse, on en a une
function equiper() {
  const p = paquet;
  kitDeBase();
  if (!p) return;
  paquet = null;
  const arme = p.inv.some(i => i >= 0);
  if (arme) {
    me.inv = p.inv;
    me.am = p.am;
    p.rar.forEach((r, i) => (me.rar[i] = r));
    me.att = p.att;
    for (const i of me.inv) if (i >= 0) monter(i, me.att[i]);
    me.wi = me.inv.find(i => i >= 0);
  }
  me.sac = p.sac;
  if (!me.med) me.med = 1;
  me.ar = p.ar;
  if (stock(me.gs) <= 0) me.gs = SORTES.find(q => stock(q) > 0) || 'gren';
}
// fini pour cette fois : sorti vivant avec ce qu'on portait, ou tombé
function rentrer(vivant) {
  const {l, g, lignes} = recolte(vivant),
    n = l.length;
  retour = {lignes, vivant, x: coffre.x};
  rangerAuCoffre(l, g);
  if (vivant) A.kill(true, 3);
  envoyer(['d', vivant ? 1 : 0]);
  const bilan = !vivant
    ? `${me.by}. Ce que vous portiez est resté au village.`
    : n
      ? `${nb(n, 'objet')} de plus dans votre réserve.`
      : 'Rien à ranger, cette fois.';
  me.inv = [-1, -1];
  for (const c of cercles) c.visible = false;
  viderGren();
  bul.length = 0;
  clearLoot();
  preparer(bilan, 'bilan');
}
$('sEntrer').onclick = entrerAuVillage;
$('sRanger').onclick = () => {
  toutRanger();
  dessiner();
};
$('sCopier').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('sCode').textContent);
    $('sCopier').textContent = 'Copié';
  } catch (e) {
    $('sCopier').textContent = 'Copiez-le à la main';
  }
};
$('sOuvrir').onclick = async () => {
  const c = $('sAutre')
    .value.toUpperCase()
    .replace(/[^A-Z]/g, '');
  if (!/^[B-DF-HJ-NP-T]{16}$/.test(c)) return dire('Un code compte seize lettres.');
  const ancien = coffre.code,
    ecrit = $('sCode').textContent;
  if (c === ancien || coffre.occupe) return dire('Cette réserve est déjà ouverte');
  coffre.code = c;
  try {
    await allerAuCoffre({});
  } catch (e) {
    coffre.v = -1;
  }
  // une faute de frappe ne doit pas ouvrir une réserve toute neuve à la place de la sienne
  if (coffre.v < 1) {
    coffre.code = ancien;
    preparer(coffre.v ? 'La réserve ne répond pas : réessayez dans un instant.' : 'Aucune réserve à ce code : vérifiez les seize lettres.');
    return;
  }
  memoire('ldr-reserve', c);
  $('sAutre').value = '';
  preparer(`Réserve ouverte. Votre ancien code : ${ecrit}`);
};
// tout effacer, ici et sur le serveur : il faut appuyer deux fois
let sur_ = 0;
const doute = oui => {
  clearTimeout(sur_);
  sur_ = oui ? setTimeout(() => doute(), 5000) : 0;
  $('sEffacer').textContent = oui ? 'Appuyez encore pour tout perdre' : 'Effacer ma réserve';
};
$('sEffacer').onclick = async () => {
  if (!sur_) return doute(true);
  doute();
  if (coffre.occupe) return;
  try {
    await viderAttente();
    await allerAuCoffre({efface: 1});
    preparer('Réserve effacée. Vous repartez de zéro.');
  } catch (e) {
    dire('La réserve ne répond pas : réessayez dans un instant.');
  }
};
// ce qui n'avait pas pu être rangé la dernière fois
if (enLigne)
  viderAttente()
    .then(() => allerAuCoffre({}))
    .catch(() => {});
// fermer la page en plein village, c'est tout y laisser : le navigateur demande d'abord
addEventListener('beforeunload', e => {
  if (jeu && jeu.sortir && dansLeJeu() && !me.dead) e.preventDefault();
});
