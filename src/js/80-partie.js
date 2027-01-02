/* ---------- partie ---------- */
// un mode de jeu = une ligne. butin : on part les mains nues et on fouille ; stand : cibles et munitions sans fin.
// pour en ajouter un, on ajoute sa ligne ici et son bouton dans page.html
// la carte choisie ; la ville et la station sont bâties la première fois qu'on y va
const laCarte = v => (CARTES[v].batir(), CARTES[v].M);
const MODES = {
  loot: {nom: 'Dernier debout', butin: 1, carte: () => laCarte(cfg.ville)},
  // deux équipes de cinq, une vie par manche, le drapeau au milieu (771 à 775)
  equipe: {nom: '5 contre 5', butin: 1, equipe: 1, carte: () => laCarte(cfg.ville)},
  range: {nom: 'Stand de tir', stand: 1, carte: () => MA},
  // entre amis (78-reseau.js) : chacun pour soi, toutes les armes en main ; on revient après chaque mort
  multi: {nom: 'Entre amis', multi: 1, carte: () => laCarte(net.ville)},
  // la même chose, mais on fouille pour s'armer, et celui qui tombe laisse tout ce qu'il portait (79-butin-commun.js)
  fouille: {nom: 'Entre amis, avec butin', multi: 1, butin: 1, carte: () => laCarte(net.ville)}
};
const JEU = $('ttl').textContent;
// au menu, ouvrir un volet referme l'autre
for (const d of document.querySelectorAll('#menu details'))
  d.addEventListener('toggle', () => {
    if (d.open) for (const e of document.querySelectorAll('#menu details[open]')) if (e !== d) e.open = false;
  });
const voletOuvert = () => document.querySelector('#menu details[open]');
function fermerVolet() {
  if (fermerInventaire()) return true;
  const v = voletOuvert();
  if (!v) return false;
  v.open = false;
  v.querySelector('summary').focus({focusVisible: pad.on});
  return true;
}
$('menu').addEventListener('click', e => {
  const b = e.target.closest('[data-volet]');
  if (b) $(b.dataset.volet).open = true;
  if (e.target.closest('[data-ferme]')) fermerVolet();
});
function resetWorld() {
  for (const b of bx) {
    if ((!b.on || b.fuse) && !b.never) {
      b.on = true;
      b.fuse = 0;
      if (b.round) {
        b.hx = b.hz = b.hy = 0.5;
        place(b);
        b.hx = b.hz = 0.29;
        b.hy = 0.45;
      } else place(b);
    }
    b.hpb = 0;
  }
  for (const b of blds) {
    if (b.roofM) b.roofM.visible = true;
    b.down = 0;
    b.n = b.w.length;
  }
  rangerPortes();
  nav();
  effacerTraces();
  for (const m of [holes, scorch, stain]) {
    for (let i = 0; i < m.count; i++) m.setMatrixAt(i, RIEN_);
    m.own.length = 0;
    m.instanceMatrix.needsUpdate = true;
  }
}
// mannequins du stand : écart au couloir, distance, en mouvement ou non
const CIBLES = [
  [-2, 73, 0],
  [2.5, 62, 0],
  [-1, 50, 1],
  [1, 36, 0],
  [-1, 14, 1],
  [0, -14, 0],
  [2.5, -46, 1],
  [-2, -78, 0]
];
function start(m) {
  // une partie en solo ne se joue pas en restant chez ses amis
  if (!MODES[m].multi && net.etat !== 'hors') quitterSalle();
  fermer(1);
  me.monte = null;
  plusTard.length = 0;
  par_ = 0;
  for (const b of bots) {
    b.off = 0;
  }
  A.init();
  inp.fire = inp.ads = false;
  gun.heat = gun.mc = gun.col = 0;
  gun.sta = 1;
  gun.ser = 0;
  gun.arm = gun.po = 1;
  lean.x = lean.y = lean.tx = lean.ty = 0;
  clearLoot();
  jeu = MODES[m];
  compterPartie(jeu);
  // entre amis, c'est celui qui a créé la partie qui a choisi l'heure
  nuit_.on = !!(jeu.multi ? net.nuit : cfg.nuit) && !jeu.stand;
  useMap(jeu.carte());
  jeu.equipe ? monterTerrain(cfg.ville) : demonterTerrain();
  slowReset();
  me.cb = 0;
  while (props.length) scene.remove(props.pop().g);
  resetWorld();
  viderGren();
  bul.length = 0;
  roue.aide = jeu.butin ? -99 : tm + (jeu.multi ? 9 : 0);
  Object.assign(me, {fric: 0, k: 0, d: 0, shots: 0, hits: 0, wi: 0});
  $('feed').innerHTML = '';
  $('pts').innerHTML = '';
  bots.forEach((b, i) => {
    b.dummy = b.mv = 0;
    b.net = null;
    if (!jeu.equipe) b.livree();
    if (jeu.butin && !jeu.multi) return b.spawn(0, 0);
    const c = jeu.stand && CIBLES[i];
    if (!c) {
      Object.assign(b, {dead: true, off: 1});
      b.g.visible = false;
      return;
    }
    b.hx = LX + c[0];
    b.hz = c[1];
    b.spawn(b.hx, b.hz);
    b.dummy = 1;
    b.mv = c[2];
  });
  $('lt').hidden = !!jeu.stand || !!jeu.equipe;
  $('eqMonde').hidden = !jeu.equipe;
  $('kl').hidden = !!jeu.equipe;
  $('sc').hidden = !jeu.multi;
  $('fin').hidden = true;
  spawnMe();
  jeu.equipe ? debutEquipe() : jeu.butin && (jeu.multi ? semer() : startLoot());
  resume();
  if (jeu.equipe) ouvrirAchat();
  if (jeu.multi) {
    installer();
    commeEux();
    majAmis();
  }
}
function resume() {
  // la touche Pause reprend la partie même l'inventaire ouvert, et même au milieu d'une caisse
  while (fermerInventaire());
  state = 'play';
  majAmis();
  $('menu').hidden = true;
  $('hud').hidden = false;
  $('touch').hidden = !isT;
  hud();
  lock();
  if (isT) tact.tourne = 6;
  if (plein.veut) pleinEcran(true, isT);
}
// l'affiche de l'accueil ; en pause, le blé seul, devant la partie ; à la fin, l'affiche avec le résultat à la place du nom
function menu(t, s, res) {
  $('menu').className = (res ? 'pause' : t === JEU ? 'accueil' : 'fini') + ((res ? nuit_.on : cfg.nuit) ? ' nuit' : '');
  $('ttl').textContent = t;
  $('sub').textContent = s;
  $('res').hidden = !res;
  $('bilan').hidden = true;
  $('cinq').textContent = '5 contre 5';
  $('cinq').className = res ? '' : 'go';
  $('menu').hidden = false;
  $('touch').hidden = true;
  $('menu').scrollTop = 0;
}
function pause() {
  if (state !== 'play') return;
  fermer(1);
  fermeRoue();
  state = 'pause';
  plein.p = performance.now();
  document.body.style.cursor = '';
  if (document.pointerLockElement) document.exitPointerLock();
  toutLacher();
  if (jeu.multi) $('amis').open = true;
  menu(
    jeu.multi ? 'La partie continue' : 'En pause',
    jeu.multi
      ? 'Vos amis vous voient toujours, sur place.'
      : jeu.stand
        ? `${me.hits} touches sur ${me.shots} tirs.`
        : jeu.equipe
          ? `Manche ${EQ.n}, ${EQ.score[0]} à ${EQ.score[1]}.`
          : `${bots.filter(b => !b.dead).length + 1} survivants, ${me.k} éliminations.`,
    true
  );
}
function finish_(t, s, xp) {
  fermer(1);
  fermeRoue();
  state = 'end';
  toutLacher();
  if (document.pointerLockElement) document.exitPointerLock();
  document.body.style.cursor = '';
  $('hud').hidden = true;
  menu(
    t,
    `${s} ${me.k} élimination${me.k > 1 ? 's' : ''}, ${me.shots ? Math.round((me.hits / me.shots) * 100) : 0}\u00a0% de précision.${xp ? ` ${xp}.` : ''}`,
    false
  );
}
function endLoot(win) {
  const xp = progresser(me.k * XP.bot + (win ? XP.victoire : me.rank <= 3 ? XP.podium : 0));
  const q = recolter(me.k * POINTS.bot + (win ? POINTS.victoire : me.rank <= 3 ? POINTS.podium : POINTS.fin), win);
  finish_(
    win ? 'Dernier debout' : `${me.rank}e sur ${bots.length + 1}`,
    win ? 'Vous avez survécu à tous les autres.' : me.by + '.',
    [xp, q && q[0].toUpperCase() + q.slice(1)].filter(Boolean).join('. ')
  );
}
