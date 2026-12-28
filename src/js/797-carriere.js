/* ---------- la carrière : niveaux, marchand, missions, médailles ---------- */
// Tout ce qui se règle est dans 715-valeurs.js ; ce que le joueur possède est dans « coffre » (795-extraction.js), copie de ce que garde le serveur.
/* l'expédition en cours : ce qu'on y fait, et ce qu'on avait en entrant */
const compte = l => {
  const acc = l.reduce((n, it) => n + (it.k === 'x' ? 1 : Object.keys(it.att || {}).length), 0);
  return {
    acc,
    valeur: Math.round(l.reduce((s, it) => s + prix(it), 0)),
    plaques: l.filter(it => it.k === 'p').length,
    rares: l.filter(it => it.k === 'w' && it.rar > 0).length
  };
};
let exped = {kills: 0, tetes: 0, pist: 0, sortie: -1, lieux: new Set(), avant: compte([])},
  retour = null; // la dernière expédition : {lignes : [texte, expérience, jetons], x : expérience avant elle}
function partir_() {
  exped = {kills: 0, tetes: 0, pist: 0, sortie: -1, lieux: new Set(), avant: compte(surMoi(1))};
}
function visiter() {
  const {x, y, z} = me.p;
  if (y < -2.2 && MC.lac(x, z) > 1.1) exped.lieux.add('souterrain');
  if (y > 13 && hypot(x + 10, z + 31.5) < 4.2) exped.lieux.add('clocher');
  if (y > 12.5 && hypot(x + 70, z + 64.5) < 4) exped.lieux.add('moulin');
}
// les missions en cours : la première de chaque filière qui n'est pas encore payée
const enCours = () => MISSIONS.map(([nom, ...l]) => [nom, l.find(m => !coffre.f.includes(m.id)), l]),
  avance = m => min(m.b, m.total ? m.f() : coffre.c[m.id] || 0);
// en gagnant dx d'expérience, les niveaux atteints et leurs primes
function primes(dx) {
  const l = [];
  if (coffre.lu) for (let n = niveauDe(coffre.x) + 1; n <= niveauDe(coffre.x + dx); n++) l.push(n);
  return l;
}
// ce que rapporte l'expédition qui finit : objets à ranger, gains à dire au serveur, et les lignes du bilan
function recolte(vivant) {
  const tout = vivant ? surMoi() : [],
    l = tout.filter(it => it.k !== 'j' && it.k !== 'y'),
    eu = compte(l),
    plus = k => max(0, eu[k] - exped.avant[k]),
    e = {
      ...exped,
      vivant,
      valeur: plus('valeur'),
      acc: plus('acc'),
      plaques: plus('plaques'),
      rares: plus('rares'),
      jetons: vivant ? me.jet : 0
    },
    lignes = [],
    g = {j: 0, x: 0, md: [], c: {}, s: {}},
    ligne = (t, x = 0, j = 0) => {
      lignes.push([t, x, j]);
      g.x += x;
      g.j += j;
    };
  if (vivant) ligne('Sorti vivant', XP.sortie);
  else ligne('Tombé au village', XP.tombe);
  if (e.kills) ligne(nb(e.kills, 'kill'), e.kills * XP.kill);
  if (e.valeur >= 10) ligne(`Butin d’une valeur de ${e.valeur}`, floor(e.valeur * XP.butin));
  if (e.jetons) ligne('Jetons trouvés', 0, e.jetons);
  for (const i of vivant ? me.mdl : []) {
    const m = MEDAILLES[i];
    if (coffre.md.includes(m.cle) || g.md.includes(m.cle)) ligne(`Médaille en double, revendue`, 0, DOUBLE);
    else {
      g.md.push(m.cle);
      ligne(`Nouvelle médaille : ${m.n}`, XP.medaille);
    }
  }
  e.medailles = vivant ? me.mdl.length : 0;
  const s = coffre.s,
    serie = vivant ? (s.serie || 0) + 1 : 0;
  if (serie > 1) ligne(`${serie} sorties de suite`, 10 * min(10, serie));
  g.s = {
    sorties: (s.sorties || 0) + (vivant ? 1 : 0),
    morts: (s.morts || 0) + (vivant ? 0 : 1),
    kills: (s.kills || 0) + e.kills,
    serie,
    belle: max(s.belle || 0, serie),
    record: max(s.record || 0, e.valeur + e.jetons)
  };
  for (const [, m] of enCours()) {
    if (!m || m.total) continue;
    const n = +m.f(e) || 0;
    if (n) g.c[m.id] = n;
    else if (m.suite) g.c[m.id] = -1;
  }
  for (const n of primes(g.x)) ligne(`Niveau ${n} : ${gradeDe(n)}`, 0, primeDe(n));
  return {l, g, lignes};
}
// l'expérience gagnée dans les autres modes
function carriere(x) {
  if (!enLigne || !x) return;
  rangerAuCoffre([], {x, j: primes(x).reduce((s, n) => s + primeDe(n), 0)});
}
const direNiveau = () => coffre.lu && envoyer(['z', niveauDe(coffre.x)]);
/* le bandeau du haut : grade, niveau, barre d'expérience, jetons, médailles */
const img_ = (src, c) => {
  const i = el('img', c);
  i.src = src;
  i.alt = '';
  i.draggable = false;
  return i;
};
const somme = n => {
  const s = el('span', 'jt', String(n));
  s.prepend(img_(imgJeton()));
  return s;
};
function bandeau(b, x) {
  const n = niveauDe(x),
    a = xpPour(n),
    z = xpPour(min(NIVEAU_MAX, n + 1)),
    k = n >= NIVEAU_MAX ? 1 : (x - a) / (z - a);
  if (!b.firstChild) {
    const g = el('div', 'pg');
    g.append(el('b', 'pn'), el('span', 'pr'));
    const c = el('div', 'px');
    c.append(el('i'), el('span'));
    const m = el('span', 'jt pm');
    b.append(g, c, somme(0), m);
  }
  const [g, c, j, m] = b.children;
  g.children[0].textContent = `Niveau ${n}`;
  g.children[1].textContent = gradeDe(n);
  c.children[0].style.width = k * 100 + '%';
  c.children[1].textContent = n >= NIVEAU_MAX ? 'Niveau maximum' : `${x - a} / ${z - a} XP`;
  j.lastChild.textContent = coffre.j;
  m.replaceChildren(img_(imgMedaille(6, 1)), `${coffre.md.length} / ${MEDAILLES.length}`);
}
let niv_ = 0,
  xpVue = 0; // l'expérience que montre la barre : elle rattrape la vraie
function majProfil() {
  if (!coffre.lu) return;
  $('mProfil').hidden = false;
  if (!(prep && onglet === 'bilan')) xpVue = coffre.x;
  for (const id of ['sProfil', 'mProfil']) bandeau($(id), xpVue);
  const n = niveauDe(coffre.x);
  if (n !== niv_) {
    niv_ = n;
    direNiveau();
    majAmis();
  }
}
// au retour, la barre monte sous nos yeux, niveau après niveau
let monteT = 0;
function monterBarre() {
  clearTimeout(monteT);
  if (!prep || onglet !== 'bilan' || xpVue >= coffre.x) return majProfil();
  const haut_ = xpPour(niveauDe(xpVue) + 1);
  xpVue = min(coffre.x, haut_);
  const passe = xpVue === haut_ && niveauDe(xpVue) <= NIVEAU_MAX,
    b = $('sProfil');
  // la barre se remplit jusqu'au bout avant de repartir de zéro
  bandeau(b, passe ? xpVue - 1 : xpVue);
  monteT = setTimeout(() => {
    if (passe) {
      A.kill(true, 5);
      b.classList.add('monte');
      setTimeout(() => b.classList.remove('monte'), 700);
      bandeau(b, xpVue);
    }
    monterBarre();
  }, 850);
}
/* les pages de droite */
const TITRES = {bilan: 'Bilan', reserve: 'Réserve', marche: 'Marchand', missions: 'Missions', medailles: 'Médailles'},
  DITS = {
    bilan: 'Ce que votre expédition a rapporté.',
    marche: 'Cliquez pour acheter ou vendre. Plus votre niveau monte, plus le marchand a de choix.',
    missions: 'Trois missions à la fois. La suivante arrive quand vous touchez la récompense.',
    medailles: 'Chaque médaille ne se trouve qu’en un lieu du village, et pas à chaque fois. Il faut la ressortir vivant.'
  };
function onglets() {
  const d = el('div', 'ong');
  d.setAttribute('role', 'tablist');
  for (const k in TITRES) {
    if (k === 'bilan' && !retour) continue;
    const b = el('button', onglet === k ? 'on' : '', TITRES[k]);
    b.type = 'button';
    b.dataset.page = k;
    b.dataset.c = 'o' + k;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', onglet === k);
    if (k === 'missions' && enCours().some(([, m]) => m && avance(m) >= m.b)) b.append(el('i', 'neuf'));
    d.append(b);
  }
  return d;
}
let sens = 'achat';
// ce que le marchand propose : les plus faciles d'accès d'abord
function etal() {
  const mes = new Set([...coffre.l, ...me.inv.filter(i => i >= 0).map(i => ({k: 'w', i}))].filter(it => it.k === 'w').map(it => it.i)),
    tri = l => l.sort((a, b) => niveauPour(a) - niveauPour(b) || prix(a) - prix(b));
  return [
    ['Armes', tri(PRIX.map((_, i) => ({k: 'w', i, rar: 0, m: BASEW[i].mag, att: {}})))],
    ['Soins, plaques et grenades', tri(['m', 'p', 'g', 'f', 'l'].map(k => ({k})))],
    ['Balles pour vos armes', tri([...mes].map(i => ({k: 'a', i, q: deuxCharg(i)})))],
    ['Accessoires', tri(Object.keys(PIECES).map(id => ({k: 'x', id, rar: PIECES[id].r})))]
  ];
}
function etiquette(it, t, n) {
  const id = it.k === 'x' ? it.id : PARK[it.k],
    q = {t, it, id: null},
    b = id ? objet(id, q) : boite_(it),
    niv = t === 'achat' ? niveauPour(it) : 0,
    p = t === 'achat' ? prixAchat(it) : prixVente(it),
    e = el('i', 'eq');
  srcs.set(b, q);
  if (id && inf(id).w > 1) b.classList.add('lg');
  if (niv > niveauDe(coffre.x)) {
    b.classList.add('ferme');
    e.textContent = `niveau ${niv}`;
  } else {
    if (t === 'achat' && p > coffre.j) b.classList.add('cher');
    e.append(img_(imgJeton()), String(p));
  }
  b.append(e);
  if (it.nb > 1 && t === 'vente') b.append(el('i', 'nb', '×' + it.nb));
  b.dataset.c = t + n;
  return b;
}
const PAGES = {
  marche(s) {
    const d = el('div', 'sens');
    for (const [k, t] of [
      ['achat', 'Acheter'],
      ['vente', 'Vendre']
    ]) {
      const b = el('button', 'pt' + (sens === k ? ' on' : ''), t);
      b.type = 'button';
      b.dataset.c = 'v' + k;
      b.onclick = () => {
        sens = k;
        dessiner();
      };
      d.append(b);
    }
    s.append(d);
    const z = el('div', 'def');
    s.append(z);
    if (!coffre.pret) return z.append(el('p', '', coffre.dit));
    let n = 0;
    const l = sens === 'achat' ? etal() : [['', rayons()]];
    for (const [t, q] of l) {
      if (!q.length) {
        if (sens === 'vente') z.append(el('p', '', 'Rien à vendre : votre réserve est vide.'));
        continue;
      }
      if (t) z.append(el('h3', '', t));
      const g = el('div', 'li ma');
      g.append(...q.map(it => etiquette(it, sens, n++)));
      z.append(g);
    }
  },
  missions(s) {
    const z = el('div', 'def');
    s.append(z);
    for (const [nom, m, l] of enCours()) {
      const c = el('div', 'mi');
      z.append(c);
      const k = m ? l.indexOf(m) + 1 : l.length;
      c.append(el('small', '', `${nom}, ${k} sur ${l.length}`));
      if (!m) {
        c.append(el('b', '', 'Toutes les missions sont finies'));
        continue;
      }
      const v = avance(m),
        ba = el('div', 'px'),
        i = el('i'),
        re = el('p', 're'),
        fini = v >= m.b;
      i.style.width = (v / m.b) * 100 + '%';
      ba.append(i, el('span', '', `${v} / ${m.b}`));
      re.append(somme(m.j), el('span', '', `+${m.x} XP`));
      if (fini) {
        const b = el('button', 'pt go', 'Récupérer');
        b.type = 'button';
        b.dataset.mission = m.id;
        b.dataset.c = 'mi' + m.id;
        re.append(b);
      }
      c.append(el('b', '', m.n), ba, re);
    }
  },
  medailles(s) {
    const z = el('div', 'def md');
    s.append(z);
    MEDAILLES.forEach((m, i) => {
      const eue = coffre.md.includes(m.cle),
        c = el('div', eue ? 'eue' : '');
      c.append(img_(imgMedaille(i, eue)), el('b', '', m.n[0].toUpperCase() + m.n.slice(1)), el('small', '', m.o));
      z.append(c);
    });
  },
  bilan(s) {
    const z = el('div', 'def bi');
    s.append(z);
    // tant que le serveur n'a pas répondu, ce qu'on rapporte attend ici
    if (!coffre.pret) z.append(el('h3', '', coffre.dit));
    retour.lignes.forEach(([t, x, j], k) => {
      const p = el('p', /^Niveau/.test(t) ? 'niv' : '');
      p.style.animationDelay = k * 0.09 + 's';
      p.append(el('span', '', t));
      if (x) p.append(el('b', '', `+${x} XP`));
      if (j) p.append(somme('+' + j));
      z.append(p);
    });
    const neuf = primesVues();
    if (neuf.length) z.append(el('h3', '', 'Nouveau chez le marchand'), el('p', '', neuf.join(', ')));
    const S = coffre.s;
    z.append(
      el('h3', '', 'En tout'),
      el(
        'p',
        '',
        `${nb(S.sorties || 0, 'sortie')}, ${nb(S.morts || 0, 'mort')}, ${nb(S.kills || 0, 'kill')}. Plus longue série : ${S.belle || 0}. Plus belle prise : ${S.record || 0} jetons.`
      )
    );
  }
};
// ce que les niveaux gagnés pendant l'expédition ont ouvert chez le marchand
function primesVues() {
  const a = niveauDe(retour.x),
    b = niveauDe(coffre.x);
  return [
    ...PRIX.map((_, i) => [NIVEAU[i], W[i].name]),
    ...Object.keys(TARIF).map(k => [TARIF[k][1], k === 'p' ? 'Plaque de blindage' : inf(k).n])
  ]
    .filter(([n]) => n > a && n <= b)
    .map(([, t]) => t);
}
/* acheter, vendre */
function ficheMarchand(q) {
  const f = $('fiche'),
    {it} = q,
    id = it.k === 'x' ? it.id : PARK[it.k],
    p = id && inf(id),
    niv = niveauPour(it);
  f.textContent = '';
  f.append(el('b', '', it.k === 'w' ? W[it.i].name : p ? p.n : NOMS[it.k](it).replace('\n', ' ')));
  f.append(
    el(
      'span',
      '',
      it.k === 'w'
        ? `${it.rar ? RAR[it.rar].n + ', ' : ''}${
            Object.values(it.att || {})
              .map(k => inf(k).n)
              .join(', ') || 'nue, chargeur plein'
          }`
        : p
          ? p.d
          : it.k === 'p'
            ? 'Arrête les deux tiers d’un coup, tant qu’elle tient'
            : 'Deux chargeurs'
    )
  );
  if (q.t === 'vente') return;
  if (niv > niveauDe(coffre.x)) f.append(el('small', '', `Il faut être au niveau ${niv}`));
  else if (prixAchat(it) > coffre.j) f.append(el('small', '', `Il vous manque ${nb(prixAchat(it) - coffre.j, 'jeton')}`));
  else if (it.k === 'x') {
    const l = [...new Set(coffre.l.filter(e => e.k === 'w' && va(e.i, it.id)).map(e => court(e.i)))];
    f.append(el('small', '', l.length ? `Va sur : ${l.join(', ')}` : 'Ne va sur aucune arme de votre réserve'));
  }
}
// une demande au serveur pendant qu'on se prépare. Faute de réponse, la même est répétée : elle ne comptera qu'une fois
async function traiter(corps) {
  coffre.occupe = true;
  majPrep();
  let ok = null;
  for (let k = 0; k < 4 && ok === null; k++)
    try {
      ok = await allerAuCoffre({op: corps.op, ...corps}, coffre.code, true);
    } catch (e) {
      await new Promise(r => setTimeout(r, 600));
    }
  coffre.occupe = false;
  if (!prep) return false;
  if (!ok)
    preparer(
      ok === null ? 'Le marchand ne répond pas : réessayez dans un instant.' : 'Votre réserve a changé entre-temps : la voici à jour.',
      onglet
    );
  return ok;
}
async function commercer({t, it}) {
  const achat = t === 'achat',
    p = achat ? prixAchat(it) : prixVente(it);
  if (coffre.occupe || !coffre.pret) return;
  if (achat && niveauPour(it) > niveauDe(coffre.x)) return dire(`Le marchand vous le vendra au niveau ${niveauPour(it)}`);
  if (achat && p > coffre.j) return dire(`Il vous manque ${nb(p - coffre.j, 'jeton')}`);
  if (achat && coffre.l.length > 380) return dire('Votre réserve est pleine : vendez d’abord');
  achat ? garderAuCoffre({...it, att: {...it.att}, nb: 1}) : sortirDuCoffre(it);
  // rien n'a encore quitté le serveur : on lui redit tout ce qu'on possède, y compris ce qu'on s'apprête à emporter
  if (!(await traiter({op: neufOp(), v: coffre.v, l: [...coffre.l, ...surMoi(1)].map(pourCoffre), g: {j: achat ? -p : p}}))) return;
  A.piece(!achat);
  dessiner();
  const id = it.k === 'x' ? it.id : PARK[it.k],
    nom = it.k === 'w' ? W[it.i].name : id ? inf(id).n : NOMS[it.k](it).replace('\n', ' ');
  $('fiche').textContent = achat ? `${nom} : dans votre réserve.` : `${nom} : vendu ${nb(p, 'jeton')}.`;
}
async function toucherMission(id) {
  const m = MISSIONS.flat().find(m => m.id === id);
  if (!m || coffre.occupe || avance(m) < m.b) return;
  const l = primes(m.x);
  if (!(await traiter({op: neufOp(), g: {j: m.j + l.reduce((s, n) => s + primeDe(n), 0), x: m.x, f: [id]}}))) return;
  A.kill(true, l.length ? 5 : 2);
  dessiner();
  $('fiche').textContent = `${nb(m.j, 'jeton')} et ${m.x} XP${l.length ? `. Niveau ${l.pop()} !` : '.'}`;
}
$('sInviter').onclick = async () => {
  try {
    await navigator.clipboard.writeText(lien());
    $('sInviter').textContent = 'Copié';
  } catch (e) {
    dire(`Copiez ce lien : ${lien()}`);
  }
};
$('extra').hidden = !enLigne;
if (enLigne) $('play').className = '';
$('extra').onclick = () => {
  if (net.etat !== 'hors' && net.butin !== 2) quitterSalle();
  preparer();
};
Object.assign(A, {
  // une pièce qui tinte ; belle : une médaille, ou une vente
  piece(belle) {
    if (!this.c) return;
    const t = this.c.currentTime + 0.01,
      o = this.gun;
    for (const [d, f, g] of belle
      ? [
          [0, 1960, 0.1],
          [0.07, 2637, 0.1],
          [0.15, 3136, 0.12]
        ]
      : [
          [0, 2350, 0.08],
          [0.05, 3136, 0.09]
        ]) {
      this.tone(t + d, belle ? 0.4 : 0.2, g, f, 0, 'triangle', o);
      this.tone(t + d, 0.09, g * 0.6, f * 2.41, 0, 'sine', o);
    }
  }
});
