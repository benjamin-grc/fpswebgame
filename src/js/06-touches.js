/* ---------- touches : qui fait quoi, au choix du joueur ---------- */
// une action = une ligne : libellé, touche d'origine, et 1 si elle se tient (elle ne va donc pas sur la molette).
// une touche est un emplacement sur le clavier : « KeyW » est le Z d'un clavier français, rien à changer d'un pays à l'autre
const CLAVIER = {
  avance: ['Avancer', 'KeyW', 1],
  recule: ['Reculer', 'KeyS', 1],
  gauche: ['Aller à gauche', 'KeyA', 1],
  droite: ['Aller à droite', 'KeyD', 1],
  sprint: ['Sprint, retenir son souffle', 'ShiftLeft', 1],
  saut: ['Sauter', 'Space'],
  accroupi: ["S'accroupir, glisser", 'KeyC'],
  allonge: ["S'allonger, plonger", 'KeyX'],
  tir: ['Tirer', 'Mouse0', 1],
  vise: ['Viser', 'Mouse2', 1],
  recharge: ['Recharger', 'KeyR'],
  agit: ['Ramasser, ouvrir une porte', 'KeyE'],
  soin: ['Se soigner', 'KeyF'],
  grenade: ['Grenade (tenir : choisir)', 'KeyG', 1],
  sac: ['Ouvrir le sac', 'Tab'],
  arme1: ['Première arme', 'Digit1'],
  arme2: ['Deuxième arme', 'Digit2'],
  arme3: ['Couteau', 'Digit3'],
  couteau: ['Couteau, puis l’arme d’avant', 'KeyQ'],
  suivante: ['Arme suivante', 'WheelDown'],
  precedente: ['Arme précédente', 'WheelUp'],
  mode: ['Mode de tir', 'KeyV'],
  chargeur: ['Vérifier le chargeur ou la lame', 'KeyT'],
  laser: ['Laser', 'KeyL'],
  zoom: ['Zoom de la lunette variable', 'KeyB'],
  plein: ['Plein écran', 'KeyO'],
  pause: ['Pause', 'KeyP']
};
const MANETTE = {
  tir: ['Tirer', 'r2'],
  vise: ['Viser', 'l2'],
  agit: ['Recharger, ramasser', 'c'],
  sprint: ['Sprint, retenir son souffle', 'l3'],
  suivante: ['Arme suivante', 't'],
  saut: ['Sauter', 'x'],
  accroupi: ["S'accroupir (tenir : s'allonger)", 'o'],
  grenade: ['Grenade (tenir : choisir)', 'r1'],
  soin: ['Se soigner', 'l1'],
  mode: ['Mode de tir', 'dn'],
  chargeur: ['Vérifier le chargeur ou la lame', 'up'],
  sac: ['Ouvrir le sac', 'tp'],
  laser: ['Laser', 'rt'],
  couteau: ['Couteau, puis l’arme d’avant', 'r3'],
  zoom: ['Zoom de la lunette variable', 'lf'],
  pause: ['Pause', 'opt']
};
// marchent toujours, tant qu'on ne leur a rien donné d'autre à faire
const SECOURS = {ArrowUp: 'avance', ArrowDown: 'recule', ArrowLeft: 'gauche', ArrowRight: 'droite', KeyI: 'sac'};
for (let i = 4; i < 11; i++) SECOURS['Digit' + (i % 10)] = 'arme' + i;
// boutons de la manette dans l'ordre standard des navigateurs
const PB = {x: 0, o: 1, c: 2, t: 3, l1: 4, r1: 5, l2: 6, r2: 7, sel: 8, opt: 9, l3: 10, r3: 11, up: 12, dn: 13, lf: 14, rt: 15, tp: 17};
const BOUTONS = 'Croix,Rond,Carré,Triangle,L1,R1,L2,R2,Create,Options,L3,R3,Haut,Bas,Gauche,Droite,PS,Pavé tactile'.split(',');
// Échap annule ; les autres appartiennent au navigateur ou à l'ordinateur
const INTERDIT = /^(Meta|OS|Escape$|CapsLock$|NumLock$|ContextMenu$|F1[12]$|$)/;
const MAC = /Mac/.test(navigator.userAgent);

const origine = t => Object.fromEntries(Object.entries(t).map(([a, l]) => [a, l[1]]));
const touche = origine(CLAVIER), // action → touche
  bouton = origine(MANETTE), // action → bouton
  acteDe = new Map(), // touche → action
  lettres = {}; // ce qui est gravé sur le clavier du joueur, appris au fur et à mesure
{
  let g = {};
  try {
    g = JSON.parse(localStorage.getItem('ldr-touches')) || {};
  } catch (e) {}
  const relire = (t, d, bon) => {
    const n = {...t};
    for (const a in d) {
      if (!(a in t) || typeof d[a] !== 'string' || !bon(d[a])) continue;
      // le couteau est arrivé après coup : s'il a pris d'origine une touche déjà choisie, il reçoit celle qui se libère
      for (const b of ['couteau', 'zoom']) if (b !== a && n[b] === d[a] && !(b in d)) n[b] = n[a];
      n[a] = d[a];
    }
    // deux actions sur la même touche : réglage abîmé, on garde celles d'origine
    if (new Set(Object.values(n)).size === Object.keys(n).length) Object.assign(t, n);
  };
  relire(touche, g.c, c => /^[A-Z]\w{1,18}$/.test(c) && !INTERDIT.test(c));
  relire(bouton, g.m, b => b in PB);
  for (const c in g.n || {}) if (typeof g.n[c] === 'string' && g.n[c].length < 3) lettres[c] = g.n[c];
  ranger_();
}
function ranger_() {
  acteDe.clear();
  for (const a in touche) acteDe.set(touche[a], a);
}
const acte = c => acteDe.get(c) || SECOURS[c];
// on ne garde que ce qui a changé : une nouvelle touche d'origine profitera à ceux qui n'y ont pas touché
function garderTouches() {
  const ecart = (t, o) => Object.fromEntries(Object.entries(t).filter(([a, c]) => c !== o[a][1]));
  try {
    localStorage.setItem('ldr-touches', JSON.stringify({c: ecart(touche, CLAVIER), m: ecart(bouton, MANETTE), n: lettres}));
  } catch (e) {}
}

/* noms affichés */
const NOMS_T = {
  Space: 'Espace',
  ShiftLeft: 'Maj',
  ShiftRight: 'Maj droite',
  ControlLeft: 'Ctrl',
  ControlRight: 'Ctrl droite',
  AltLeft: MAC ? 'Option' : 'Alt',
  AltRight: MAC ? 'Option droite' : 'Alt Gr',
  Tab: 'Tab',
  Enter: 'Entrée',
  Backspace: 'Effacer',
  Delete: 'Suppr',
  Insert: 'Inser',
  Home: 'Début',
  End: 'Fin',
  PageUp: 'Page haut',
  PageDown: 'Page bas',
  ArrowUp: 'Flèche haut',
  ArrowDown: 'Flèche bas',
  ArrowLeft: 'Flèche gauche',
  ArrowRight: 'Flèche droite',
  NumpadEnter: 'Pavé Entrée',
  NumpadAdd: 'Pavé +',
  NumpadSubtract: 'Pavé -',
  NumpadMultiply: 'Pavé *',
  NumpadDivide: 'Pavé /',
  NumpadDecimal: 'Pavé .',
  Mouse0: 'Clic gauche',
  Mouse1: 'Clic molette',
  Mouse2: 'Clic droit',
  Mouse3: 'Souris 4',
  Mouse4: 'Souris 5',
  WheelUp: 'Molette haut',
  WheelDown: 'Molette bas'
};
// tant qu'on n'a pas vu le clavier : disposition française si le navigateur est en français ; une seule lettre frappée suffit à trancher
const AZERTY = {KeyQ: 'A', KeyW: 'Z', KeyA: 'Q', KeyZ: 'W', KeyM: ',', Semicolon: 'M', Comma: ';', Period: ':'};
function azerty() {
  const c = ['KeyW', 'KeyA', 'KeyQ', 'KeyZ'].find(c => lettres[c]);
  return c ? lettres[c] === AZERTY[c] : /^fr/i.test(navigator.language || '');
}
const nomTouche = c =>
  NOMS_T[c] ||
  lettres[c] ||
  (azerty() && AZERTY[c]) ||
  c
    .replace(/^(Key|Digit)/, '')
    .replace(/^Numpad/, 'Pavé ')
    .replace(/^Mouse/, 'Souris ');
function apprendre(c, l) {
  if (!l || l.length !== 1 || l === ' ' || NOMS_T[c] || /^(Digit|Numpad)/.test(c)) return;
  l = l.toUpperCase();
  if (nomTouche(c) === l) return;
  lettres[c] = l;
  garderTouches();
  afficherTouches();
}
if (navigator.keyboard && navigator.keyboard.getLayoutMap)
  navigator.keyboard.getLayoutMap().then(
    m => m.forEach((l, c) => apprendre(c, l)),
    () => {}
  );
// comment dire « la touche qui fait ça » à l'écran, selon ce que le joueur a en main
function K(a) {
  return pad.on ? BOUTONS[PB[bouton[a === 'recharge' ? 'agit' : a]]] : nomTouche(touche[a]);
}

/* ---------- menu des touches ---------- */
let saisie = null, // en attente d'une touche : {m: manette ou non, a: action, b: case du menu}
  reste = ''; // touche qu'on vient de donner, encore enfoncée
const AIDE_T = 'Cliquez sur une case, puis appuyez sur la touche voulue.';
const direT = t => ($('tDit').textContent = t);
const casesT = [];
for (const [id, table, m] of [
  ['tClavier', CLAVIER, false],
  ['tManette', MANETTE, true]
])
  for (const a in table) {
    const d = document.createElement('div'),
      s = document.createElement('span'),
      b = document.createElement('button');
    s.textContent = table[a][0];
    b.type = 'button';
    b.className = 'tc';
    b.id = `${id}-${a}`;
    b.onclick = () => attendre({m, a, b});
    d.append(s, b);
    $(id).append(d);
    casesT.push({m, a, b, l: table[a][0]});
  }
function afficherTouches() {
  for (const {m, a, b, l} of casesT) {
    const on = !!saisie && saisie.b === b,
      t = on ? '…' : m ? BOUTONS[PB[bouton[a]]] : nomTouche(touche[a]);
    if (b.textContent !== t) b.textContent = t;
    b.classList.toggle('on', on);
    b.setAttribute('aria-label', on ? `${l} : appuyez sur une touche` : `${l} : ${t}. Changer`);
  }
}
function attendre(s) {
  saisie = s;
  const l = (s.m ? MANETTE : CLAVIER)[s.a][0];
  direT(
    s.m ? `« ${l} » : appuyez sur un bouton de la manette. Échap pour annuler.` : `« ${l} » : appuyez sur une touche. Échap pour annuler.`
  );
  afficherTouches();
}
function finSaisie(t = AIDE_T) {
  saisie = null;
  direT(t);
  afficherTouches();
}
// la touche choisie ; si elle servait déjà, les deux actions échangent leurs touches : aucune ne reste sans rien
function donner(c) {
  const {m, a} = saisie,
    table = m ? MANETTE : CLAVIER,
    t = m ? bouton : touche,
    nom = q => (m ? BOUTONS[PB[q]] : nomTouche(q)),
    roulette = q => !m && /^Wheel/.test(q);
  if (!m && INTERDIT.test(c)) {
    direT('Cette touche est réservée au navigateur ou à l’ordinateur. Choisissez-en une autre.');
    return;
  }
  if (roulette(c) && table[a][2]) {
    direT(`« ${table[a][0]} » se tient appuyé : la molette ne peut pas le faire. Choisissez une touche.`);
    return;
  }
  const autre = Object.keys(t).find(k => k !== a && t[k] === c);
  if (autre && roulette(t[a]) && table[autre][2]) {
    finSaisie(`${nom(c)} sert déjà à « ${table[autre][0]} ». Changez d’abord celle-là.`);
    return;
  }
  const avant = t[a];
  t[a] = c;
  if (autre) t[autre] = avant;
  ranger_();
  garderTouches();
  finSaisie(
    `« ${table[a][0]} » : ${nom(c)}.` +
      (autre ? ` « ${table[autre][0]} » passe sur ${nom(avant)}.` : '') +
      (/^Control/.test(c)
        ? MAC
          ? ' Sur Mac, Ctrl et clic gauche valent un clic droit : tirer en tenant Ctrl fera viser.'
          : ' Attention : Ctrl + W ferme l’onglet du navigateur.'
        : '')
  );
}
$('tOrigine').onclick = () => {
  Object.assign(touche, origine(CLAVIER));
  Object.assign(bouton, origine(MANETTE));
  ranger_();
  garderTouches();
  finSaisie('Touches d’origine rétablies.');
};
afficherTouches();
direT(AIDE_T);
// tant qu'on attend une touche, rien d'autre ne la reçoit
const bloquer = e => {
  e.preventDefault();
  e.stopImmediatePropagation();
};
addEventListener(
  'keydown',
  e => {
    if (!e.ctrlKey && !e.altKey && !e.metaKey && (!e.shiftKey || /^[a-zà-ÿ]$/i.test(e.key))) apprendre(e.code, e.key);
    if (!e.repeat && e.code !== reste) reste = '';
    if (!saisie) return;
    bloquer(e);
    if (e.repeat) return;
    reste = e.code;
    if (e.code === 'Escape') finSaisie();
    else if (!saisie.m) donner(e.code);
  },
  true
);
addEventListener(
  'mousedown',
  e => {
    reste = '';
    if (!saisie) return;
    if (saisie.m) {
      finSaisie();
      return;
    }
    bloquer(e);
    reste = 'souris';
    donner('Mouse' + e.button);
  },
  true
);
addEventListener(
  'wheel',
  e => {
    if (!saisie || saisie.m || !e.deltaY) return;
    bloquer(e);
    donner(e.deltaY > 0 ? 'WheelDown' : 'WheelUp');
  },
  {capture: true, passive: false}
);
// la fin du même geste (touche relâchée, clic, retour en arrière de la souris) ne doit rien déclencher dans le menu
addEventListener(
  'keyup',
  e => {
    if (e.code !== reste) return;
    reste = '';
    bloquer(e);
  },
  true
);
for (const n of ['mouseup', 'click', 'auxclick', 'contextmenu']) addEventListener(n, e => reste === 'souris' && bloquer(e), true);
