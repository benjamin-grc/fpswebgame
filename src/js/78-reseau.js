/* ---------- parties entre amis ---------- */
// Chacun calcule ses propres déplacements et envoie sa position vingt fois par seconde ; le serveur (serveur/index.js) la passe aux autres.
// Il décide aussi seul de ses tirs : ce qu'on touche à l'écran est touché. Mais c'est le serveur qui compte les vies et les scores.
// On montre les autres avec un peu de retard, pour avoir toujours deux positions entre lesquelles glisser : sinon ils avanceraient par à-coups.
const CADENCE = 50, // ms entre deux envois
  GRENADE = 99, // à la place de l'arme, quand c'est une grenade qui a touché
  net = {
    etat: 'hors', // hors ; appel : on entre dans la salle ; salle ; coupe : la connexion a lâché, on rappelle
    ws: null,
    code: '',
    id: -1,
    cle: Math.random().toString(36).slice(2) + Date.now().toString(36), // pour reprendre sa place après une coupure
    gens: new Map(), // id → joueur
    portes: new Map(), // portes touchées depuis le début de la partie
    butin: 0, // sorte de partie : 0 toutes les armes en main, 1 on fouille pour s'armer, 2 extraction
    semes: new Map(), // le butin du village tel qu'il a été semé : numéro → objet
    sorties: [], // les deux sorties ouvertes
    jusque: 0, // et jusqu'à quand
    s: 0, // nombre de fois où je suis ressorti vivant
    graine: 1, // d'où vient le butin du village, le même pour tous
    pris: new Set(), // objets du départ déjà ramassés
    poses: new Map(), // objets posés par les joueurs : numéro → liste
    aDire: [], // objets posés pendant une coupure
    casse: new Set(), // objets détruits, par leur numéro dans MC.bx
    briser: [], // ce que j'ai cassé pendant cette image
    souffles: new Map(), // où a éclaté la dernière grenade de chacun : c'est de là que vient le coup
    coups: new Map(), // ce que j'ai touché pendant cette image : id → [dégâts, tête, arme, distance]
    juge: false, // vrai pendant qu'on applique une décision du serveur
    k: 0,
    d: 0,
    but: 0, // kills à atteindre
    tour: 0, // numéro de la partie
    fin: null, // entre deux parties : {id, nom, a : heure de la suivante}
    ping: 0,
    tE: 0, // dernier envoi
    dit: '', // dernier état envoyé
    essais: 0
  };
// il faut être sur le site : ni un fichier ouvert sur l'ordinateur, ni la page d'essai de claude.ai n'ont de serveur en face
const enLigne = /^http/.test(location.protocol) && window.top === window;
// au début d'une partie, les places sont en cercle autour du village, une par joueur, et tournent d'une partie à l'autre ;
// ensuite, on revient à une quarantaine de mètres du plus proche des autres, et si possible hors de leur vue
const MILIEU = [3, -11];
function depart() {
  if (jeu.sortir) return entree();
  const l = net.neuve ? [] : [...net.gens.values()].filter(j => !j.mort && j.file.length).map(j => j.file[j.file.length - 1]),
    a = (max(0, net.id) * PI) / 3 + net.tour * 0.4,
    q = V();
  let lieu = near(MILIEU[0] + sin(a) * 48, MILIEU[1] + cos(a) * 48, 9, q) ? [q.x, q.z] : MILIEU,
    note = 1e9;
  net.neuve = false;
  for (let i = 0; l.length && i < 80; i++) {
    const x = MILIEU[0] + rnd(-60, 60),
      z = MILIEU[1] + rnd(-60, 60);
    if (!free(x, z)) continue;
    const o = V(x, H(x, z) + 1.5, z),
      d = l.reduce((m, e) => min(m, hypot(e[1] - x, e[3] - z)), 1e9),
      n = abs(d - 42) + (l.some(e => los(o, V(e[1], e[2] + 1.4, e[3]))) ? 60 : 0);
    if (n < note) {
      note = n;
      lieu = [x, z];
    }
  }
  return [...lieu, atan2(lieu[0] - MILIEU[0], lieu[1] - MILIEU[1])];
}
function envoyer(m) {
  if (net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify(m));
}
// mode : creer, rejoindre, retour
function appeler(mode, code) {
  raccrocher();
  net.etat = mode === 'retour' ? 'coupe' : 'appel';
  net.code = code;
  const q = new URLSearchParams({mode, nom: $('aNom').value, cle: net.cle, v: VERSION, butin: sorte()});
  const ws = (net.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/salle/${code}?${q}`));
  ws.onmessage = e => {
    if (ws !== net.ws) return;
    let m;
    try {
      m = JSON.parse(e.data);
    } catch (e) {
      return;
    }
    if (RECU[m[0]]) RECU[m[0]](...m.slice(1));
  };
  ws.onclose = () => ws === net.ws && perdu();
  // une salle qui ne répond pas vaut une salle injoignable
  net.garde = setTimeout(() => ws.close(), 9000);
  majAmis();
}
function raccrocher() {
  const ws = net.ws;
  net.ws = null;
  clearTimeout(net.garde);
  clearTimeout(net.rappel);
  if (ws) ws.close();
}
function perdu() {
  net.ws = null;
  clearTimeout(net.garde);
  if (net.etat === 'appel') {
    net.etat = 'hors';
    direA('Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.');
  } else if (++net.essais > 12) {
    const garde = dansLeJeu() && jeu.sortir && !me.dead;
    if (garde) sauver();
    direA(
      `La connexion n’est pas revenue. ${garde ? 'Ce que vous portiez retourne dans votre réserve. ' : ''}Vous pouvez rejoindre la partie à nouveau.`
    );
    quitterSalle();
  } else {
    net.etat = 'coupe';
    net.rappel = setTimeout(() => appeler('retour', net.code), min(5000, 600 * net.essais));
  }
  majAmis();
}
function quitterSalle() {
  if (prep) fermer(1);
  // en partant, on laisse sur place ce qu'on portait
  if (dansLeJeu() && jeu.butin && !me.dead) viderPoches();
  raccrocher();
  net.etat = 'hors';
  net.essais = 0;
  net.gens.clear();
  net.portes.clear();
  net.casse.clear();
  net.pris.clear();
  net.poses.clear();
  net.aDire.length = 0;
  net.k = net.d = 0;
  net.fin = null;
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  // l'invitation a servi : on peut créer sa propre partie
  $('aHors').className = '';
  $('aPhrase').textContent = PHRASE;
  if (jeu && jeu.multi && state !== 'menu') {
    auMenu();
  }
  majAmis();
}
// du village au menu, sans quitter la salle
function auMenu() {
  if (state === 'play') pause();
  state = 'menu';
  par_ = 0;
  for (const j of net.gens.values()) debrancher(j);
  for (const b of bots) b.net = null;
  $('noms').textContent = '';
  $('hud').hidden = true;
  menu('Ligne de rupture', SOUS_TITRE, false);
}
const REFUS = {
  pleine: 'Cette partie est complète : six joueurs au maximum.',
  inconnue: 'Personne dans cette partie. Vérifiez le code, ou demandez à votre ami de la créer.',
  version: 'Vous n’avez pas la même version du jeu que vos amis. Rechargez la page, et eux aussi.'
};
// ce que le serveur nous dit
const RECU = {
  bienvenue(id, l, portes, casse, [k, d, vie, mort, ar, s, dehors], [but, tour, fin, butin, graine, sorties], [pris, poses]) {
    clearTimeout(net.garde);
    const retour = net.etat === 'coupe',
      avant = net.gens;
    net.id = id;
    net.etat = 'salle';
    // une autre partie a commencé pendant la coupure
    net.butin = butin;
    if (dansLeJeu() && (net.tour !== tour || net.graine !== graine)) RECU.n(tour, graine);
    net.graine = graine;
    net.pris = new Set(pris);
    net.poses = new Map(poses.map(([n, ...o]) => [n, o]));
    net.essais = 0;
    net.dit = '';
    net.gens = new Map();
    net.portes = new Map(portes);
    net.casse = new Set(casse);
    net.k = k;
    net.d = d;
    net.s = s;
    if (sorties) RECU.x(...sorties);
    net.but = but;
    net.tour = tour;
    net.fin = fin ? {id: fin[0], nom: fin[1], a: performance.now() + fin[2]} : null;
    for (const [i, nom, e, kj, dj, mj, sj] of l) {
      // après une coupure, on garde les corps déjà en place
      const j = avant.get(i);
      if (j && j.nom === nom) net.gens.set(i, j);
      else {
        if (j) debrancher(j);
        arrive(i, nom);
      }
      Object.assign(net.gens.get(i), {k: kj, d: dj, mort: !!mj, s: sj, dehors: butin === 2 && !e});
      if (e) RECU.e(i, ...e);
    }
    for (const [i, j] of avant) if (!net.gens.has(i)) debrancher(j);
    history.replaceState(null, '', '#' + net.code);
    if (jeu && jeu.multi && state !== 'menu') {
      commeEux();
      if (jeu.butin) accorder();
      for (const m of net.aDire.splice(0)) envoyer(m);
      // pendant la coupure, on a pu revenir en jeu sans que le serveur l'apprenne
      if (jeu.sortir && mort && !me.dead) {
        die(me);
        me.by = 'Tombé pendant la coupure';
        viderPoches();
      } else if ((mort || dehors) && !me.dead) envoyer(['r']);
      else if (!me.dead) Object.assign(me, {hp: vie, ar});
    }
    // le serveur me croit encore au village
    else if (butin === 2 && !dehors) envoyer(['d', 0]);
    if (retour) annonce('Connexion rétablie');
    direA('');
    majAmis();
  },
  non(raison) {
    net.etat = 'hors';
    raccrocher();
    // un code déjà pris : on en tire un autre, sans rien dire
    if (raison === 'prise') appeler('creer', codeNeuf());
    else {
      direA(REFUS[raison] || 'Le serveur a refusé.');
      majAmis();
    }
  },
  entre(id, nom) {
    arrive(id, nom);
    net.gens.get(id).dehors = net.butin === 2;
    annonce(`${nom} arrive`);
    majAmis();
  },
  sort(id) {
    const j = net.gens.get(id);
    if (!j) return;
    net.gens.delete(id);
    debrancher(j);
    annonce(`${j.nom} est parti`);
    majAmis();
  },
  // heure de l'autre joueur, position, regard, posture et gestes, arme, vitesse
  e(id, ...e) {
    const j = net.gens.get(id);
    if (!j || e.length !== 10) return;
    const d = performance.now() - e[0];
    // décalage entre nos deux horloges : le trajet le plus court vu jusqu'ici, qu'on laisse remonter doucement si la liaison ralentit
    if (j.dec === undefined || abs(d - j.dec) > 3000) {
      j.dec = d;
      j.file.length = 0;
    }
    j.dec = min(d, j.dec + 0.4);
    // retard irrégulier : on attend un peu plus pour que l'image reste fluide
    j.gigue = max(d - j.dec, j.gigue * 0.985);
    const f = j.file;
    if (f.length && e[0] <= f[f.length - 1][0]) return;
    f.push(e);
    if (f.length > 40) f.shift();
  },
  p: porteVoulue,
  // un ami tire : sa balle vole ici aussi, mais pour les yeux et les oreilles seulement
  t(id, arme, sil, x, y, z, dx, dy, dz) {
    const j = net.gens.get(id),
      b = j && j.b,
      w = W[arme];
    if (!b || !w || w.melee) return;
    const o = V(x, y, z),
      d = V(dx, dy, dz).normalize();
    for (let i = 0; i < (w.pel || 1); i++) {
      const u = d.clone();
      if (w.pel) u.add(V(sr(), sr(), sr()).multiplyScalar(RL[arme].mo * deg)).normalize();
      bullet(b, o.clone(), u, w.vel, 0, o, w);
    }
    if (!sil) fire.add(o, 0, 0, 0, 0.05, rnd(0.5, 0.9), 0.3, [1, 0.7, 0.35], 1.3);
    A.far(o, 0, arme, sil);
    j.feu = tm + 0.6;
    b.fx.v += 1.6;
  },
  // un ami lance une grenade : la même part d'ici
  g(id, s, x, y, z, vx, vy, vz) {
    const b = corpsDe(id);
    if (!b || !SORTES[s] || !dansLeJeu()) return;
    throwN(b, V(x, y, z), V(vx, vy, vz), SORTES[s], true);
    b.fx.v -= 3;
  },
  // elle éclate là où il la voit, pas là où la nôtre avait roulé
  b(id, s, x, y, z) {
    const b = corpsDe(id),
      p = V(x, y, z),
      i = nades.findIndex(n => n.ami && n.o === b && n.id === SORTES[s]);
    if (!SORTES[s] || !dansLeJeu()) return;
    const [n] = i < 0 ? [] : nades.splice(i, 1);
    if (n) n.m.position.copy(p);
    net.souffles.set(id, p);
    eclater(SORTES[s], p, b, n && n.m);
  },
  // quelqu'un est touché, et vit encore
  v(id, vie, par, tete, arme, ar) {
    const t = par === net.id ? me : corpsDe(par),
      o = vientDe(par, arme, t);
    if (id === net.id) {
      if (!dansLeJeu() || me.dead) return;
      net.juge = true;
      hurt(me, 0, t || me, o || me.p, tete);
      net.juge = false;
      me.hp = vie;
      me.ar = ar;
      return;
    }
    const b = corpsDe(id);
    // celui que j'ai touché a déjà réagi chez moi
    if (!b || b.dead || t === me) return;
    const d = o ? V(b.p.x - o.x, 0, b.p.z - o.z).normalize() : V(0, 0, 1),
      z = tete ? 'head' : 'body';
    splash(V(b.p.x, b.p.y + (b.ca > 0.5 ? 0.3 : tete ? 1.6 : 1.2), b.p.z), d.clone(), b, z);
    A.flesh(b.p, tete);
    b.flinch(z, d.multiplyScalar(4), 30);
  },
  // quelqu'un tombe
  m(id, par, tete, arme, dist, k, d) {
    const v = net.gens.get(id),
      t = net.gens.get(par),
      moi = id === net.id,
      parMoi = par === net.id;
    if (v) v.d = d;
    if (moi) net.d = d;
    if (t) t.k = k;
    if (parMoi) net.k = k;
    majAmis();
    if (!dansLeJeu()) {
      if (v) v.mort = true;
      return;
    }
    const nom = (j, m) => `<span class="${m ? 'a' : 'f'}">${m ? 'Vous' : sur(j ? j.nom : 'Un joueur')}</span>`;
    const gre = arme === GRENADE;
    if (id === par && gre) feed(`${nom(v, moi)} ${moi ? 'avez sauté sur votre' : 'a sauté sur sa'} grenade`);
    else if (id === par) feed(`${nom(v, moi)} ${moi ? 'êtes' : 'est'} mal tombé`);
    else feed(`${nom(t, parMoi)} ${gre ? 'grenade' : tete ? 'tête' : '›'} ${nom(v, moi)}`);
    if (net.butin < 2 && k === net.but - 1 && id !== par) feed(`${nom(t, parMoi)} : plus qu’un kill pour gagner`);
    if (moi && !me.dead) {
      A.blow(1);
      die((!parMoi && corpsDe(par)) || me, gre);
      if (jeu.butin) viderPoches();
    }
    if (v) tomber(v, vientDe(par, arme, parMoi ? me : corpsDe(par)), tete, gre);
    if (parMoi && !moi) {
      me.k = k;
      kills();
      points((gre ? 'Grenade' : tete ? 'Tir à la tête' : 'Élimination') + (dist > 1 ? `, ${Math.round(dist)} m` : ''), tete ? 150 : 100);
      if (v && v.b) {
        if (cfg.conf) mark(tete, true);
        onKill(v.b, tete);
      }
    }
  },
  // il revient : ce qu'il faisait avant de tomber ne compte plus
  r(id) {
    const j = net.gens.get(id);
    if (!j) return;
    j.mort = j.corps = j.dehors = false;
    j.file.length = 0;
    if (net.butin === 2) majAmis();
  },
  // quelqu'un a gagné : plus personne ne se blesse, on lit les scores en attendant la suite
  f(id, nom, reste) {
    net.fin = {id, nom, a: performance.now() + reste};
    if (dansLeJeu() && id === net.id) apres(0.5, () => A.kill(true, 4));
    majAmis();
  },
  // tout le monde repart de zéro
  n(tour, graine) {
    net.fin = null;
    net.tour = tour;
    net.graine = graine;
    net.pris.clear();
    net.poses.clear();
    net.aDire.length = 0;
    net.neuve = true;
    net.k = net.d = 0;
    net.portes.clear();
    net.casse.clear();
    net.briser.length = 0;
    for (const j of net.gens.values()) {
      j.k = j.d = 0;
      RECU.r(j.id);
    }
    if (dansLeJeu()) {
      fermer(1);
      bul.length = plusTard.length = 0;
      viderGren();
      clearLoot();
      resetWorld();
      me.k = me.d = 0;
      spawnMe();
      if (jeu.butin) semer();
      kills();
      $('feed').innerHTML = '';
      annonce(`Nouvelle partie : premier à ${net.but} kills`);
    }
    majAmis();
  },
  c(...l) {
    for (const i of l) net.casse.add(i);
    if (dansLeJeu()) briserTout(l);
  },
  i(t) {
    const d = performance.now() - t;
    net.ping = net.ping ? lerp(net.ping, d, 0.4) : d;
    majAmis();
  }
};
const dansLeJeu = () => !!jeu && !!jeu.multi && state !== 'menu',
  corpsDe = id => {
    const j = net.gens.get(id);
    return j ? j.b : null;
  };
// d'où vient le coup : du tireur, ou de sa grenade
const vientDe = (par, arme, t) => (arme === GRENADE && net.souffles.get(par)) || (t && t.p);
function briserTout(l, vite) {
  for (const i of l) {
    const b = MC.bx[i];
    if (b) kill1(b, V(b.x, b.y + 1, b.z));
  }
  ecroulements(vite);
}
function annonce(t) {
  if (dansLeJeu()) feed(sur(t));
}
// portes et objets cassés : le village tel que les autres l'ont laissé
function commeEux() {
  for (const [i, v] of net.portes) porteVoulue(i, v);
  briserTout(net.casse, true);
}
function porteVoulue(i, v) {
  net.portes.set(i, v);
  const p = portes[i];
  if (!p || !dansLeJeu() || !!p.but === !!v) return;
  p.but = v ? 1 : 0;
  A.porte(V(p.x, p.y + 1, p.z), !!v);
}

/* ce que je fais, dit aux autres */
function direTir(w, o, d) {
  envoyer(['t', me.wi, w.sil ? 1 : 0, ...[o.x, o.y, o.z].map(v => arrondi(v, 100)), ...[d.x, d.y, d.z].map(v => arrondi(v, 1e4))]);
}
function direCasse(b) {
  const i = MC.bx.indexOf(b);
  if (i < 0) return;
  net.casse.add(i);
  net.briser.push(i);
}
// trois nombres au centimètre : ce que j'ai chez moi doit être exactement ce que je dis aux autres
const auCm = v => [v.x, v.y, v.z].map(q => arrondi(q, 100));
function direLance(id, p, v) {
  envoyer(['g', SORTES.indexOf(id), ...auCm(p), ...auCm(v)]);
}
function direEclat(id, p) {
  p.set(...auCm(p));
  net.souffles.set(net.id, p.clone());
  envoyer(['b', SORTES.indexOf(id), ...auCm(p)]);
}
// hurt() passe par ici : on rassemble les plombs d'une même image avant de les envoyer
function annoncerCoup(e, d, by, head, wn, imp, dist) {
  if (by !== me || net.fin) return;
  const gre = wn === 'Explosion';
  if (e === me) {
    envoyer(['a', arrondi(min(600, d), 10), gre ? 1 : 0]);
    return;
  }
  if (!e.net) return;
  const z = hurt.z || (head ? 'head' : 'body'),
    c = net.coups.get(e.net.id);
  hurt.z = '';
  if (me.lhs !== me.shots) {
    me.hits++;
    me.lhs = me.shots;
  }
  if (c) {
    c[0] += d;
    c[1] = c[1] || head ? 1 : 0;
    return;
  }
  net.coups.set(e.net.id, [d, head ? 1 : 0, gre ? GRENADE : me.wi, arrondi(gre ? me.p.distanceTo(e.p) : dist || 1, 10)]);
  onHit(e, false, head);
  e.flinch(z, imp, d);
}

/* les autres joueurs : chacun prend le corps d'un soldat, le même chez tout le monde */
function arrive(id, nom) {
  const j = {
    id,
    nom: String(nom).slice(0, 16),
    file: [],
    gigue: 0,
    ret: 120,
    b: null,
    el: null,
    vu: 0,
    tv: 0,
    k: 0,
    d: 0,
    mort: false,
    corps: false,
    feu: 0
  };
  net.gens.set(id, j);
  if (dansLeJeu()) brancher(j);
}
function brancher(j) {
  const b = (j.b = bots[j.id]);
  b.net = j;
  b.name = j.nom;
  b.off = 0;
  b.dead = true;
  b.g.visible = false;
  j.el = document.createElement('span');
  j.el.textContent = j.nom;
  $('noms').append(j.el);
}
function debrancher(j) {
  if (j.el) j.el.remove();
  if (j.b && j.b.net === j) {
    j.b.net = null;
    j.b.name = NOMS_BOTS[j.id];
    j.b.off = 1;
    j.b.dead = true;
    j.b.g.visible = false;
  }
  j.b = j.el = null;
}
// à l'entrée dans le village : plus aucun bot, et un corps pour chacun de ceux qui sont là
function installer() {
  $('noms').textContent = '';
  for (const j of net.gens.values()) brancher(j);
  net.dit = '';
  net.debut = tm;
  me.k = net.k;
  me.d = net.d;
  kills();
}
// il tombe dans le sens du coup, et une grenade le projette ; déjà allongé, il ne bouge plus. o : d'où vient le coup
function tomber(j, o, tete, gre) {
  const b = j.b;
  j.mort = true;
  if (!b || b.dead) return;
  j.corps = true;
  j.couche = b.ca > 0.5;
  b.dead = true;
  b.rt = 6;
  if (j.couche) return;
  const d = o ? V(b.p.x - o.x, gre ? 2.5 : 0, b.p.z - o.z).normalize() : V();
  b.b.position.set(0, 0, 0);
  b.drop(tete ? 'head' : 'body', d.multiplyScalar(gre ? 9 : 4));
}
const angle = a => atan2(sin(a), cos(a));
// où en était ce joueur à l'heure T de sa propre horloge
function etatA(j, T) {
  const f = j.file;
  while (f.length > 1 && f[1][0] <= T) f.shift();
  const [a, b] = f;
  if (!a) return null;
  if (!b) {
    // rien de plus récent : il continue sur sa lancée un court instant, puis on attend de ses nouvelles
    const s = clamp(T - a[0], 0, 110) / 1000,
      r = a.slice();
    r[1] += a[8] * s;
    r[3] += a[9] * s;
    return r;
  }
  // immobile, il n'envoie presque rien : le mouvement n'a commencé que juste avant le nouvel état
  const debut = max(a[0], b[0] - 1.7 * CADENCE),
    k = clamp((T - debut) / (b[0] - debut), 0, 1),
    r = a.map((v, i) => lerp(v, b[i], k));
  r[4] = a[4] + angle(b[4] - a[4]) * k;
  r[6] = k < 0.5 ? a[6] : b[6];
  r[7] = k < 0.5 ? a[7] : b[7];
  return r;
}
// posture (0 à 2), puis un bit par geste
const G_VISE = 4,
  G_AIR = 8,
  G_MENU = 16,
  G_AVEUGLE = 32;
Bot.prototype.suivre = function (dt) {
  const j = this.net,
    voulu = clamp(70 + j.gigue * 1.15, 90, 260);
  j.ret = damp(j.ret, voulu, voulu > j.ret ? 4 : 0.6, dt);
  if (j.mort) {
    this.mk.visible = false;
    if (!j.corps) {
      this.g.visible = false;
      return;
    }
    this.rt -= dt;
    if (!j.couche) {
      // il tombe sur le plancher où il se tenait, pas sur le terrain en dessous
      const y = this.p.y;
      this.fallStep(dt);
      this.p.y = y;
      const sol = move(this, 0.3, 0.6);
      this.p.y = y > sol ? max(sol, y - 9 * dt) : y;
    }
    this.g.position.copy(this.p);
    if (this.rt < 1) this.g.position.y -= (1 - this.rt) * 0.7;
    if (this.rt <= 0) j.corps = false;
    return;
  }
  const e = etatA(j, performance.now() - j.dec - j.ret);
  if (!e) return;
  const [, x, y, z, yaw, pt, g, w, vx, vz] = e;
  if (this.dead) this.spawn(x, z);
  this.g.visible = true;
  this.mk.visible = false;
  j.menu = !!(g & G_MENU);
  // une réapparition ne se glisse pas, elle se saute
  const loin = hypot(x - this.p.x, z - this.p.z) > 4 || abs(y - this.p.y) > 4;
  this.p.x = loin ? x : damp(this.p.x, x, 45, dt);
  this.p.y = loin ? y : damp(this.p.y, y, 30, dt);
  this.p.z = loin ? z : damp(this.p.z, z, 45, dt);
  this.v.set(vx, 0, vz);
  this.yaw = yaw;
  this.dir.set(0, 0, 0);
  const pose = g & 3;
  this.cr = pose === 1 ? 1 : 0;
  this.ca = damp(this.ca, pose === 2 ? 1 : 0, 8, dt);
  this.vise = !!(g & G_VISE) || j.feu > tm;
  if (w !== this.w && BW[w]) this.arm(w);
  this.b.rotation.x = -this.ca * (PI / 2);
  // allongé, la tête reste à l'aplomb de là où il se tient : c'est de là qu'il voit et qu'il tire
  this.b.position.set(0, this.ca * 0.16, this.ca * 1.55);
  this.anim(dt, g & G_AIR ? 0 : hypot(vx, vz), clamp(pt, -1.1, 1.1));
  if (g & G_AVEUGLE) this.etoiles(dt);
};

/* à chaque image, même en pause : la partie continue pour les autres */
const arrondi = (v, n) => Math.round(v * n) / n;
function monEtat() {
  // penché, le corps suit l'œil : celui qui voit doit pouvoir être vu
  const lx = lean.x * 0.85,
    p = posture(),
    g =
      (p === 1 && lean.y > 0.3 ? 0 : p) +
      (inp.ads && me.ads > 0.3 ? G_VISE : 0) +
      (me.ground ? 0 : G_AIR) +
      (me.av > 0.7 ? G_AVEUGLE : 0) +
      (state === 'play' && !document.hidden ? 0 : G_MENU);
  return [
    arrondi(me.p.x + cos(me.yaw) * lx, 100),
    arrondi(me.p.y, 100),
    arrondi(me.p.z - sin(me.yaw) * lx, 100),
    arrondi(angle(me.yaw), 500),
    arrondi(me.pitch, 200),
    g,
    me.wi,
    arrondi(me.vel.x, 10),
    arrondi(me.vel.z, 10)
  ];
}
function donnerEtat(force) {
  const t = performance.now();
  if (net.etat !== 'salle' || !jeu || !jeu.multi || state === 'menu' || (!force && t - net.tE < CADENCE - 5)) return;
  const e = monEtat(),
    s = e.join();
  // immobile : une fois par seconde suffit
  if (!force && s === net.dit && t - net.tE < 1000) return;
  net.dit = s;
  // l'horloge avance au rythme des envois, pas des images : les autres nous voient glisser plus régulièrement
  net.tE = t - net.tE < CADENCE * 2 ? net.tE + CADENCE : t;
  envoyer(['e', Math.round(t), ...e]);
}
function reseauTick() {
  if (!jeu || !jeu.multi) return;
  for (const [id, [d, tete, arme, dist]] of net.coups) envoyer(['h', id, arrondi(min(600, d), 10), tete, arme, dist]);
  net.coups.clear();
  // une explosion casse beaucoup d'un coup : par paquets
  while (net.briser.length) envoyer(['c', ...net.briser.splice(0, 40)]);
  donnerEtat();
  ecranFin();
  // les noms, au-dessus de ceux que l'on voit vraiment
  const t = performance.now();
  for (const j of net.gens.values()) {
    const b = j.b;
    if (!j.el) continue;
    let o = 0;
    if (b && !b.dead && b.g.visible) {
      const h = b.ca > 0.5 ? 0.75 : b.cr ? 1.6 : 2.08;
      _p.set(b.p.x, b.p.y + h, b.p.z);
      const d = _p.distanceTo(cam.position);
      if (t > j.tv) {
        j.tv = t + 180;
        _q.copy(_p).sub(cam.position).normalize();
        j.vu = d < 70 && !castWorld(cam.position, _q, d - 0.4) && voile(cam.position, _p) < CACHE;
      }
      _p.project(cam);
      if (j.vu && _p.z < 1) {
        o = 1;
        j.el.style.transform = `translate(${((_p.x + 1) / 2) * innerWidth}px,${((1 - _p.y) / 2) * innerHeight}px) translate(-50%,-100%)`;
      }
    }
    const n = j.menu ? `${j.nom} (au menu)` : j.nom;
    if (j.el.textContent !== n) j.el.textContent = n;
    j.el.style.opacity = o;
  }
}
// l'écran de fin : le gagnant, les scores, et le temps avant la partie suivante
function ecranFin() {
  $('fin').hidden = !net.fin;
  if (!net.fin) return;
  const s = max(0, Math.ceil((net.fin.a - performance.now()) / 1000)),
    dit = [net.fin.nom, s, net.tableau].join();
  if (dit === net.finDit) return;
  net.finDit = dit;
  $('finT').textContent = net.fin.id === net.id ? 'Vous gagnez !' : `${net.fin.nom} gagne`;
  $('finS').textContent = s ? `Nouvelle partie dans ${s} s` : 'Nouvelle partie…';
  $('finL').replaceChildren(
    ...classement().map(j => {
      const li = el('li', j.moi ? 'moi' : '', j.nom);
      li.append(el('b', '', nb(j.k, 'kill')), el('b', '', nb(j.d, 'mort')));
      return li;
    })
  );
}
function multiTip() {
  const p = porteTip();
  if (p) return p;
  return tm - net.debut < 9 && !isT ? K('sac') + ' pour choisir les accessoires de l’arme' : aideRoue();
}
setInterval(() => {
  if (net.etat === 'salle') envoyer(['i', Math.round(performance.now())]);
}, 2000);
// une page cachée ne calcule plus d'images : on prévient les autres juste avant
document.addEventListener('visibilitychange', () => donnerEtat(true));

/* ---------- menu ---------- */
const PHRASE = $('aPhrase').textContent;
const direA = t => ($('aDit').textContent = t);
// cinq consonnes : facile à dicter, et jamais un vrai mot
function codeNeuf() {
  const a = 'BCDFGHJKMNPQRSTVWXZ',
    r = crypto.getRandomValues(new Uint32Array(5));
  return Array.from(r, v => a[v % a.length]).join('');
}
const QUOI = {
  2: 'Extraction : on entre et on sort quand on veut. Ce qu’on ressort vivant du village est gardé dans sa réserve ; celui qui tombe perd tout.',
  1: 'Avec butin : on part avec un pistolet, on fouille les maisons, et celui qui tombe laisse tout ce qu’il portait.',
  0: 'Toutes les armes : chacun a tout en main, avec des munitions sans fin.'
};
const sorte = () => ($('aExtra').checked ? 2 : +$('aButin').checked);
const lien = () => `${location.origin}${location.pathname}#${net.code}`;
// du premier au dernier : le plus de sorties à l'extraction, puis le plus de kills, puis le moins de morts
const classement = () =>
    [{nom: propre($('aNom').value), k: net.k, d: net.d, s: net.s, dehors: !dansLeJeu(), moi: 1}, ...net.gens.values()].sort(
      (a, b) => (net.butin === 2 && b.s - a.s) || b.k - a.k || a.d - b.d
    ),
  nb = (n, t) => `${n} ${t}${n > 1 ? 's' : ''}`;
function majAmis() {
  const dedans = net.etat === 'salle' || net.etat === 'coupe',
    joue = dansLeJeu(),
    extra = net.butin === 2,
    n = net.gens.size + 1;
  $('aHors').hidden = dedans;
  $('aSalle').hidden = !dedans;
  $('aCreer').disabled = $('aJoindre').disabled = net.etat === 'appel';
  $('aLeCode').textContent = net.code;
  $('aQuoi').textContent = QUOI[net.butin];
  $('aEntrer').hidden = joue;
  $('aEntrer').textContent = extra ? 'Préparer mon départ' : 'Entrer dans la partie';
  $('alv').textContent = extra
    ? `${1 + [...net.gens.values()].filter(j => !j.dehors).length} au village`
    : `${n} joueur${n > 1 ? 's' : ''}`;
  if (joue && (!extra || net.etat === 'coupe')) {
    $('zn').textContent =
      net.etat === 'coupe' ? 'Connexion perdue, on réessaie…' : `Partie ${net.code}${net.ping ? `, ${Math.round(net.ping)} ms` : ''}`;
    $('zn').className = net.etat === 'coupe' ? 'out' : '';
  }
  if (!dedans) return;
  const l = classement(),
    dit = l.map(j => [j.nom, j.k, j.d, j.s, !!j.dehors].join()).join() + joue;
  if (dit === net.tableau) return;
  net.tableau = dit;
  $('aGens').replaceChildren(
    ...l.map(j =>
      el(
        'li',
        '',
        j.nom +
          (j.moi ? ' (vous)' : '') +
          (extra
            ? `, ${nb(j.s || 0, 'sortie')}${j.moi || j.dehors ? '' : ', au village'}`
            : joue
              ? `, ${nb(j.k, 'kill')}, ${nb(j.d, 'mort')}`
              : '')
      )
    )
  );
  // à l'écran : le nom et les kills, du premier au dernier
  $('sc').hidden = !joue;
  $('sc').replaceChildren(
    el('li', 'but', extra ? 'Sorties' : `Premier à ${net.but}`),
    ...l.map(j => {
      const li = el('li', (j.moi ? 'moi' : '') + (extra && j.dehors ? ' hors' : ''), j.nom);
      li.append(el('b', '', String(extra ? j.s || 0 : j.k)));
      return li;
    })
  );
}
const propre = t => t.trim().slice(0, 14) || 'Joueur';
{
  try {
    $('aNom').value = localStorage.getItem('ldr-nom') || '';
  } catch (e) {}
  $('aNom').onchange = () => {
    try {
      localStorage.setItem('ldr-nom', $('aNom').value.trim());
    } catch (e) {}
  };
  $('aCode').oninput = () =>
    ($('aCode').value = $('aCode')
      .value.toUpperCase()
      .replace(/[^A-Z]/g, ''));
  const joindre = () => {
    const c = $('aCode').value;
    if (/^[A-Z]{5}$/.test(c)) {
      direA('Connexion…');
      appeler('rejoindre', c);
    } else direA('Le code compte cinq lettres.');
  };
  $('aCreer').onclick = () => {
    direA('Connexion…');
    appeler('creer', codeNeuf());
  };
  $('aJoindre').onclick = joindre;
  const quoi = () => ($('aModeDit').textContent = QUOI[sorte()]);
  $('aExtra').onchange = $('aButin').onchange = $('aTout').onchange = quoi;
  quoi();
  for (const id of ['aCode', 'aNom'])
    $(id).onkeydown = e => {
      if (e.key === 'Enter' && $('aCode').value) joindre();
    };
  $('aCopier').onclick = async () => {
    try {
      await navigator.clipboard.writeText(lien());
      direA('Lien copié. Envoyez-le à vos amis.');
    } catch (e) {
      direA(`Copiez ce lien : ${lien()}`);
    }
  };
  $('aEntrer').onclick = () => (net.butin === 2 ? preparer() : go(net.butin ? 'fouille' : 'multi'));
  $('aQuitter').onclick = () => {
    direA('');
    quitterSalle();
  };
  // un lien d'invitation : le code est déjà rempli
  const invite = () => {
    const c = location.hash.slice(1).toUpperCase();
    if (!enLigne || !/^[A-Z]{5}$/.test(c) || (net.etat !== 'hors' && c === net.code)) return;
    if (net.etat !== 'hors') quitterSalle();
    $('amis').open = true;
    $('aCode').value = c;
    // invité : rejoindre passe devant, créer une autre partie n'a plus d'intérêt
    $('aHors').className = 'invite';
    $('aPhrase').textContent = `On vous attend dans la partie ${c}. Choisissez votre nom, puis rejoignez vos amis.`;
  };
  addEventListener('hashchange', invite);
  $('aIci').hidden = !enLigne;
  $('aAilleurs').hidden = enLigne;
  majAmis();
  invite();
}
