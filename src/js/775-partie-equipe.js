/* ---------- 5 contre 5 : la recherche, la fin, et le rang ---------- */
// Le rang monte en gagnant, et les bots suivent : ils visent d'autant mieux qu'il est haut. Il est gardé dans ce navigateur.
const RANGS = ['Graine', 'Pousse', 'Tige', 'Épi', 'Gerbe', 'Moisson'],
  MARCHE = 100, // points d'une marche ; trois marches par rang
  GAIN_RANG = {gagne: 30, serie: 6, perd: 15, meilleur: 5};
let rang = {p: 0, v: 0, n: 0, s: 0}; // points, victoires, parties, victoires d'affilée
try {
  const r = JSON.parse(memoire('ldr-rang') || '{}');
  for (const k in rang) if (Number.isFinite(r[k]) && r[k] >= 0) rang[k] = floor(r[k]);
} catch (e) {}
const rangDe = p => min(RANGS.length - 1, floor(p / (3 * MARCHE))),
  marcheDe = p => (rangDe(p) === RANGS.length - 1 ? min(2, floor(p / MARCHE) - 3 * (RANGS.length - 1)) : floor(p / MARCHE) % 3),
  nomRang = p => `${RANGS[rangDe(p)]} ${['I', 'II', 'III'][marcheDe(p)]}`,
  // l'adresse des bots : les miens, puis ceux d'en face
  niveauBots = () => {
    const r = clamp(rang.p / (MARCHE * 3 * (RANGS.length - 1)), 0, 1);
    return [lerp(0.46, 0.62, r), lerp(0.24, 0.9, r)];
  };
// gagner fait monter, et davantage si l'on enchaîne ; perdre fait redescendre, mais jamais d'un rang entier, ni quand on débute
function bougerRang(gagne, meilleur) {
  const avant = rang.p;
  rang.n++;
  if (gagne) {
    rang.v++;
    rang.s++;
    rang.p += GAIN_RANG.gagne + GAIN_RANG.serie * min(3, rang.s - 1);
  } else {
    rang.s = 0;
    if (rangDe(avant)) rang.p = max(3 * MARCHE * rangDe(avant), avant - GAIN_RANG.perd);
  }
  if (meilleur) rang.p += GAIN_RANG.meilleur;
  memoire('ldr-rang', JSON.stringify(rang));
  return avant;
}
/* ---- recherche de partie ---- */
// un court instant, le temps de bâtir la carte, de planter le drapeau et d'habiller les équipes. Les places sont tenues par des bots, et c'est écrit
let rech = null;
const pause_ = ms => new Promise(r => setTimeout(r, ms));
function finRecherche() {
  rech = null;
  $('recherche').hidden = true;
  $('menu').classList.remove('cherche');
}
function annulerRecherche() {
  if (!rech) return false;
  finRecherche();
  demonterTerrain();
  nav();
  $('cinq').focus({focusVisible: pad.on});
  return true;
}
async function chercher() {
  if (rech || state === 'play') return;
  const ici = (rech = {}),
    v = cfg.ville,
    eux = (EQ.eux = melanger(bots.slice(4)).slice(0, 5)),
    nous = [me, ...bots.slice(0, 4)],
    toujours = async ms => {
      await pause_(ms);
      return rech === ici;
    };
  A.init();
  fermerVolet();
  if (net.etat !== 'hors') quitterSalle();
  // une partie en pause est abandonnée là
  state = 'menu';
  $('hud').hidden = true;
  menu(JEU, '', false);
  $('menu').classList.add('cherche');
  $('recherche').hidden = false;
  $('recherche').classList.remove('trouvee');
  $('rTitre').textContent = 'Recherche de partie';
  $('rOu').textContent = `5 contre 5, ${CARTES[v].ici}${cfg.nuit ? ', de nuit' : ''}. ${nomRang(rang.p)}.`;
  styler($('rBarre').firstElementChild, 'width', '0%');
  for (const q of ['rNous', 'rEux']) $(q).replaceChildren(...Array.from({length: 5}, () => el('li', 'vide', 'Place libre')));
  $('rNon').focus({focusVisible: pad.on});
  if (!(await toujours(260))) return;
  // moi d'abord, puis les autres dans le désordre
  const l = [[nous[0], 0, 0], ...melanger([...nous.slice(1).map((e, i) => [e, 0, i + 1]), ...eux.map((e, i) => [e, 1, i])])];
  let n = 0;
  for (const [e, q, i] of l) {
    if (!n) {
      const m = laCarte(v);
      if (m !== cur) useMap(m);
    } else if (n === 1) {
      monterTerrain(v);
      nav();
    } else if (n === 2) reperer(v);
    if (e !== me) e.livree(q);
    const c = $(q ? 'rEux' : 'rNous').children[i];
    c.textContent = e === me ? 'Vous' : e.name;
    c.className = 'la';
    c.classList.toggle('moi', e === me);
    A.papier(0);
    styler($('rBarre').firstElementChild, 'width', ++n * 10 + '%');
    if (!(await toujours(90 + Math.random() * 190))) return;
  }
  // les personnages arrivent parfois après le reste
  for (let k = 0; !SV && k < 60; k++) if (!(await toujours(100))) return;
  $('rTitre').textContent = 'Partie trouvée';
  $('recherche').classList.add('trouvee');
  A.cor(1);
  if (!(await toujours(820))) return;
  finRecherche();
  go('equipe');
}
/* ---- la fin ---- */
function finEquipe() {
  const gagne = EQ.fini === 0,
    [a, b] = EQ.score,
    clas = [...EQ.gens].sort((x, y) => note_(y) - note_(x)),
    le = clas[0],
    miens = EQ.gens.filter(e => !e.eq).sort((x, y) => note_(y) - note_(x)),
    avant = bougerRang(gagne, miens[0] === me),
    xp = progresser(me.k * XP.bot + (gagne ? XP.equipe : XP.battu) + a * XP.manche),
    q = recolter(me.k * POINTS.bot + (gagne ? POINTS.victoire : POINTS.fin) + a * 4, gagne);
  EQ.phase = '';
  fermer(1);
  fermeRoue();
  state = 'end';
  toutLacher();
  if (document.pointerLockElement) document.exitPointerLock();
  document.body.style.cursor = '';
  $('hud').hidden = true;
  $('hud').classList.remove('mort');
  $('eqDit').hidden = true;
  $('noir').classList.remove('on');
  menu(gagne ? 'Victoire' : 'Défaite', `${a} manche${a > 1 ? 's' : ''} à ${b}, ${CARTES[monte_.v].ici}.`, false);
  $('cinq').textContent = 'Rejouer';
  /* les dix */
  for (const k of [0, 1]) {
    const t = $(k ? 'bEux' : 'bNous');
    t.replaceChildren(
      ...[null, ...EQ.gens.filter(e => e.eq === k).sort((x, y) => note_(y) - note_(x))].map(e => {
        const r = el('li', !e ? 'tete' : e === me ? 'moi' : '');
        r.append(
          el('span', e === le ? 'mvp' : '', !e ? (k ? 'En face' : 'Votre équipe') : e === me ? 'Vous' : e.name),
          el('b', '', e ? String(e.k) : 'Kills'),
          el('b', '', e ? String(e.d) : 'Morts'),
          el('b', '', e ? `${Math.round(e.cap)} s` : 'Drapeau')
        );
        return r;
      })
    );
  }
  $('bMvp').textContent = le === me ? 'Le meilleur de la partie : vous' : `Le meilleur de la partie : ${le.name}`;
  /* le rang, qui bouge sous les yeux */
  const d = rang.p - avant,
    monte = nomRang(avant) !== nomRang(rang.p),
    part = p => (rangDe(p) === RANGS.length - 1 && marcheDe(p) === 2 ? 100 : p % MARCHE);
  $('bRang').textContent = nomRang(avant);
  $('bPlus').textContent = d ? (d > 0 ? `+${d}` : `${d}`) : '';
  $('bPlus').className = d < 0 ? 'moins' : '';
  const j = $('bBarre').firstElementChild;
  j.style.transition = 'none';
  j.style.width = part(avant) + '%';
  void j.offsetWidth;
  j.style.transition = '';
  const ici = (EQ.fin_ = {});
  setTimeout(() => {
    if (EQ.fin_ !== ici || state !== 'end') return;
    j.style.width = monte && d > 0 ? '100%' : part(rang.p) + '%';
    if (!monte) return;
    setTimeout(() => {
      if (EQ.fin_ !== ici || state !== 'end') return;
      $('bRang').textContent = nomRang(rang.p);
      $('bRang').className = d > 0 ? 'neuf' : '';
      if (d > 0) A.cor(1);
      j.style.transition = 'none';
      j.style.width = '0%';
      void j.offsetWidth;
      j.style.transition = '';
      j.style.width = part(rang.p) + '%';
    }, 900);
  }, 500);
  $('bRang').className = '';
  $('bGain').textContent = [
    xp,
    q ? q[0].toUpperCase() + q.slice(1) : gagne ? '' : 'Une victoire rapporte un largage',
    gagne && rang.s > 1 ? `${rang.s} victoires d’affilée` : !gagne && a === MANCHES - 1 ? 'À une manche près' : ''
  ]
    .filter(Boolean)
    .join('. ');
  $('bilan').hidden = false;
  gagne ? A.gagnee() : A.perdue();
}
