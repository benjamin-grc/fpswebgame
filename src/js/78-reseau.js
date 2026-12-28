/* ---------- parties entre amis ---------- */
// Chacun calcule ses propres déplacements et envoie sa position vingt fois par seconde ; le serveur (serveur/index.js) la passe aux autres.
// On montre les autres avec un peu de retard, pour avoir toujours deux positions entre lesquelles glisser : sinon ils avanceraient par à-coups.
const CADENCE = 50, // ms entre deux envois
  net = {
    etat: 'hors', // hors ; appel : on entre dans la salle ; salle ; coupe : la connexion a lâché, on rappelle
    ws: null,
    code: '',
    id: -1,
    cle: Math.random().toString(36).slice(2) + Date.now().toString(36), // pour reprendre sa place après une coupure
    gens: new Map(), // id → joueur
    portes: new Map(), // portes touchées depuis le début de la partie
    ping: 0,
    tE: 0, // dernier envoi
    dit: '', // dernier état envoyé
    essais: 0,
    tir: -99 // dernière fois où l'on a voulu tirer
  };
// il faut être sur le site : ni un fichier ouvert sur l'ordinateur, ni la page d'essai de claude.ai n'ont de serveur en face
const enLigne = /^http/.test(location.protocol) && window.top === window;
// où l'on apparaît, selon sa place dans la salle : autour de la place du village, tourné vers son centre
const MILIEU = [3, -11],
  DEPARTS = [
    [3, -1],
    [3, -22.5],
    [14.3, -4.5],
    [-3.7, -17.7],
    [12.1, -16.2],
    [-7, -5.2]
  ];
function depart() {
  const [x, z] = DEPARTS[max(0, net.id) % DEPARTS.length];
  return [x, z, atan2(x - MILIEU[0], z - MILIEU[1])];
}
function envoyer(m) {
  if (net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify(m));
}
// mode : creer, rejoindre, retour
function appeler(mode, code) {
  raccrocher();
  net.etat = mode === 'retour' ? 'coupe' : 'appel';
  net.code = code;
  const q = new URLSearchParams({mode, nom: $('aNom').value, cle: net.cle, v: VERSION});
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
    direA('La connexion n’est pas revenue. Vous pouvez rejoindre la partie à nouveau.');
    quitterSalle();
  } else {
    net.etat = 'coupe';
    net.rappel = setTimeout(() => appeler('retour', net.code), min(5000, 600 * net.essais));
  }
  majAmis();
}
function quitterSalle() {
  raccrocher();
  net.etat = 'hors';
  net.essais = 0;
  net.gens.clear();
  net.portes.clear();
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  if (jeu && jeu.multi && state !== 'menu') {
    if (state === 'play') pause();
    state = 'menu';
    par_ = 0;
    for (const b of bots) b.net = null;
    $('hud').hidden = true;
    menu('Ligne de rupture', SOUS_TITRE, false);
  }
  majAmis();
}
const REFUS = {
  pleine: 'Cette partie est complète : six joueurs au maximum.',
  inconnue: 'Personne dans cette partie. Vérifiez le code, ou demandez à votre ami de la créer.',
  version: 'Vous n’avez pas la même version du jeu que vos amis. Rechargez la page, et eux aussi.'
};
// ce que le serveur nous dit
const RECU = {
  bienvenue(id, l, portes) {
    clearTimeout(net.garde);
    const retour = net.etat === 'coupe',
      avant = net.gens;
    net.id = id;
    net.etat = 'salle';
    net.essais = 0;
    net.dit = '';
    net.gens = new Map();
    net.portes = new Map(portes);
    for (const [i, nom, e] of l) {
      // après une coupure, on garde les corps déjà en place
      const j = avant.get(i);
      if (j && j.nom === nom) net.gens.set(i, j);
      else {
        if (j) debrancher(j);
        arrive(i, nom);
      }
      if (e) RECU.e(i, ...e);
    }
    for (const [i, j] of avant) if (!net.gens.has(i)) debrancher(j);
    history.replaceState(null, '', '#' + net.code);
    if (jeu && jeu.multi) for (const [i, v] of net.portes) porteVoulue(i, v);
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
  i(t) {
    const d = performance.now() - t;
    net.ping = net.ping ? lerp(net.ping, d, 0.4) : d;
    majAmis();
  }
};
function annonce(t) {
  if (!jeu || !jeu.multi) return;
  const s = document.createElement('span');
  s.textContent = t;
  feed(s.outerHTML);
}
function porteVoulue(i, v) {
  net.portes.set(i, v);
  const p = portes[i];
  if (!p || !jeu || !jeu.multi || !!p.but === !!v) return;
  p.but = v ? 1 : 0;
  A.porte(V(p.x, p.y + 1, p.z), !!v);
}

/* les autres joueurs : chacun prend le corps d'un soldat, le même chez tout le monde */
function arrive(id, nom) {
  const j = {id, nom: String(nom).slice(0, 16), file: [], gigue: 0, ret: 120, b: null, el: null, vu: 0, tv: 0};
  net.gens.set(id, j);
  if (jeu && jeu.multi && state !== 'menu') brancher(j);
}
function brancher(j) {
  const b = (j.b = bots[j.id]);
  b.net = j;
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
  for (const [i, v] of net.portes) porteVoulue(i, v);
  net.dit = '';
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
  G_MORT = 16,
  G_MENU = 32;
Bot.prototype.suivre = function (dt) {
  const j = this.net,
    voulu = clamp(70 + j.gigue * 1.15, 90, 260);
  j.ret = damp(j.ret, voulu, voulu > j.ret ? 4 : 0.6, dt);
  const e = etatA(j, performance.now() - j.dec - j.ret);
  if (!e) return;
  const [, x, y, z, yaw, pt, g, w, vx, vz] = e,
    mort = !!(g & G_MORT);
  if (this.dead && !mort) this.spawn(x, z);
  this.dead = mort;
  this.g.visible = !mort;
  this.mk.visible = false;
  j.menu = !!(g & G_MENU);
  if (mort) return;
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
  this.vise = !!(g & G_VISE);
  if (w !== this.w && BW[w]) this.arm(w);
  this.b.rotation.x = -this.ca * (PI / 2);
  this.b.position.set(0, this.ca * 0.16, this.ca * 0.85);
  this.anim(dt, g & G_AIR ? 0 : hypot(vx, vz), clamp(pt, -1.1, 1.1));
};

/* à chaque image, même en pause : la partie continue pour les autres */
const arrondi = (v, n) => Math.round(v * n) / n;
function monEtat() {
  const g =
    posture() +
    (inp.ads && me.ads > 0.3 ? G_VISE : 0) +
    (me.ground ? 0 : G_AIR) +
    (me.dead ? G_MORT : 0) +
    (state === 'play' && !document.hidden ? 0 : G_MENU);
  return [
    arrondi(me.p.x, 100),
    arrondi(me.p.y, 100),
    arrondi(me.p.z, 100),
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
  donnerEtat();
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
        j.vu = d < 70 && !castWorld(cam.position, _q, d - 0.4);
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
function multiTip() {
  if (tm - net.tir < 2.5) return 'Entre amis, on ne tire pas encore : ça arrive bientôt';
  return porteTip();
}
setInterval(() => {
  if (net.etat === 'salle') envoyer(['i', Math.round(performance.now())]);
}, 2000);
// une page cachée ne calcule plus d'images : on prévient les autres juste avant
document.addEventListener('visibilitychange', () => donnerEtat(true));

/* ---------- menu ---------- */
const direA = t => ($('aDit').textContent = t);
// cinq consonnes : facile à dicter, et jamais un vrai mot
function codeNeuf() {
  const a = 'BCDFGHJKMNPQRSTVWXZ',
    r = crypto.getRandomValues(new Uint32Array(5));
  return Array.from(r, v => a[v % a.length]).join('');
}
const lien = () => `${location.origin}${location.pathname}#${net.code}`;
function majAmis() {
  const dedans = net.etat === 'salle' || net.etat === 'coupe',
    joue = !!jeu && !!jeu.multi && state !== 'menu',
    n = net.gens.size + 1;
  $('aHors').hidden = dedans;
  $('aSalle').hidden = !dedans;
  $('aCreer').disabled = $('aJoindre').disabled = net.etat === 'appel';
  $('aLeCode').textContent = net.code;
  $('aEntrer').hidden = joue;
  $('alv').textContent = `${n} joueur${n > 1 ? 's' : ''}`;
  if (joue) {
    $('zn').textContent =
      net.etat === 'coupe' ? 'Connexion perdue, on réessaie…' : `Partie ${net.code}${net.ping ? `, ${Math.round(net.ping)} ms` : ''}`;
    $('zn').className = net.etat === 'coupe' ? 'out' : '';
  }
  if (!dedans) return;
  const l = [`${propre($('aNom').value)} (vous)`, ...[...net.gens.values()].map(j => j.nom)];
  if ($('aGens').textContent !== l.join('')) $('aGens').replaceChildren(...l.map(t => el('li', '', t)));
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
  $('aEntrer').onclick = () => go('multi');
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
