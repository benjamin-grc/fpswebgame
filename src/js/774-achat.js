/* ---------- 5 contre 5 : s'équiper avant la manche ---------- */
// Le panneau s'ouvre tout seul au début de chaque manche. On ne paie que ce qu'on garde : « Annuler » rend le dernier achat.
// Les armes viennent avec leur viseur d'origine et de quoi tirer toute la manche ; on garde les siennes tant qu'on ne tombe pas.
const RAYONS_EQ = [
    ['De poing', [2, 10, 9, 16]],
    ['De près', [12, 3, 4, 15]],
    ['Fusils', [13, 0, 11, 8, 5]],
    ['De loin', [7, 1, 6, 14]]
  ],
  POING = new Set(RAYONS_EQ[0][1]),
  // ce qu'on peut porter de chaque, et son nom court
  GILET = {p: [2, 'Blindage'], soin: [2, 'Soin'], gren: [1, 'Grenade'], flash: [1, 'Flash'], fumi: [1, 'Fumigène'], fusee: [1, 'Fusée']};
let achatO = false,
  panier = []; // de quoi revenir en arrière : mon équipement avant chaque achat, et ce que j'ai pris
const compte_ = id => (id === 'p' ? Math.ceil(me.ar / 50) : me.sac.reduce((n, o) => n + (o.id === id), 0)),
  tarif_ = a => (typeof a === 'number' ? PRIX[a] : TARIF[a]),
  aMoi = a => (typeof a === 'number' ? me.inv.includes(a) : compte_(a) >= GILET[a][0]);
// une arme prend la place de celle du même genre : une longue, et une de poing
function mettreSur(a) {
  if (typeof a === 'number') {
    const s = POING.has(a) ? 1 : 0,
      o = me.inv[s];
    if (o >= 0) me.att[o] = {};
    me.inv[s] = a;
    me.att[a] = {...ORIG[a]};
    me.rar[a] = 0;
    pleines();
    me.wi = a;
    me.sw = me.rel = 0;
  } else if (a === 'p') me.ar = min(100, me.ar + 50);
  else {
    ranger(a);
    if (GREN[a]) premiere(a);
  }
}
function prendreEq(a, muet) {
  if (aMoi(a) || tarif_(a) > me.fric) return false;
  panier.push({k: monKit(), a});
  me.fric -= tarif_(a);
  mettreSur(a);
  if (!muet) A.piece();
  return true;
}
function rendreEq() {
  const q = panier.pop();
  if (!q) return;
  remettre(q.k);
  A.click(700, 0.3, 0.06);
  peindreAchat();
}
// la même chose que la dernière fois, sinon ce que la bourse permet de mieux
function conseil() {
  const l = [],
    long = me.inv[0] >= 0;
  let f = me.fric;
  const met = a => {
    if (tarif_(a) <= f && !aMoi(a) && l.filter(x => x === a).length + (typeof a === 'number' ? 0 : compte_(a)) < (GILET[a] || [1])[0]) {
      l.push(a);
      f -= tarif_(a);
    }
  };
  if (!long) {
    const gouts = [...(EQ.dernier || []).filter(a => typeof a === 'number' && !POING.has(a)), 0, 4, 12],
      // de préférence, de quoi payer aussi le blindage
      voulu = gouts.find(a => PRIX[a] + (me.ar ? 0 : TARIF.p) <= f) ?? gouts.find(a => PRIX[a] <= f);
    if (voulu !== undefined) met(voulu);
  }
  for (const a of ['p', 'soin', 'gren', 'flash', 'p']) met(a);
  return l;
}
function carteEq(a) {
  const arme = typeof a === 'number',
    b = el('button', 'ea' + (arme ? '' : ' eg')),
    n = arme ? 0 : compte_(a),
    ici = aMoi(a);
  b.type = 'button';
  b.dataset.a = a;
  if (arme) {
    const o = ombre(a),
      i = el('i', 'ki');
    i.style.setProperty('--m', `url('${o.m}')`);
    i.style.setProperty('--k', o.k);
    b.append(i, el('b', '', court(a)));
  } else {
    const o = img_(a === 'p' ? dessinEtal('p') : icone(a));
    b.append(o, el('b', '', GILET[a][1]));
  }
  b.append(
    el('span', '', ici ? (arme ? 'À vous' : GILET[a][0] > 1 ? `${n} sur vous` : 'À vous') : francs(tarif_(a)) + (n ? `, ${n} pris` : ''))
  );
  b.setAttribute('aria-label', `${arme ? W[a].name : GILET[a][1]}, ${b.lastChild.textContent}`);
  b.classList.toggle('on', ici || n > 0);
  b.classList.toggle('cher', !ici && tarif_(a) > me.fric);
  b.onclick = () => {
    if (!prendreEq(a)) {
      if (!aMoi(a)) {
        $('aqDit').textContent = `Il vous manque ${francs(tarif_(a) - me.fric)}`;
        A.click(420, 0.25, 0.07);
      }
      return;
    }
    hud();
    peindreAchat();
    fairePlace(a);
  };
  b.onpointerenter = b.onfocus = () => direArme(a);
  return b;
}
// la découpe de la case qu'on vient de prendre claque un peu
function fairePlace(a) {
  const b = document.querySelector(`#achat [data-a="${a}"]`);
  if (!b) return;
  b.classList.add('pris');
  if (pad.on) b.focus({focusVisible: true});
  direArme(a);
}
function direArme(a) {
  const e = $('aqDit');
  if (typeof a === 'number') e.textContent = DIT_ARME[a];
  else e.textContent = a === 'p' ? 'Arrête les deux tiers d’un coup, tant qu’elle tient' : inf(a).d;
}
const DIT_ARME = [
  'À l’aise partout, et facile à tenir',
  'Une balle bien placée suffit ; mieux vaut viser la tête',
  'Celui que chacun reçoit',
  'Redoutable à bout portant, inutile de loin',
  'Vite en main, vite vidé : pour le cercle du drapeau',
  'Frappe plus fort que le MR-7, et monte davantage',
  'Cent balles sans lever le doigt, mais elle est lourde',
  'Un coup à la fois, loin et fort',
  'Presque muette : ils ne savent pas d’où cela vient',
  'Six balles, et chacune compte',
  'Deux cartouches, à trois pas',
  'Par rafales de trois, très juste',
  'La moins chère, et elle arrose',
  'Une balle à la fois, mais quelle balle',
  'Un coup, un homme, si vous touchez',
  'Le fusil à pompe qui ne s’arrête pas',
  'Un pistolet qui cogne comme un fusil'
];
function peindreAchat() {
  if (!achatO) return;
  inscrire($('aqBourse'), francs(me.fric));
  const g = $('aqArmes'),
    f = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.a : '';
  g.replaceChildren(
    ...RAYONS_EQ.map(([t, l]) => {
      const r = el('div', 'er');
      r.append(el('h3', '', t), ...l.map(carteEq));
      return r;
    })
  );
  $('aqGilet').replaceChildren(el('h3', '', 'Sur vous'), ...Object.keys(GILET).map(carteEq));
  $('aqAnnuler').disabled = !panier.length;
  $('aqAuto').disabled = !conseil().length;
  if (f) {
    const b = document.querySelector(`#achat [data-a="${f}"]`);
    if (b) b.focus({focusVisible: pad.on});
  }
}
function ouvrirAchat() {
  if (state !== 'play' || me.dead || sacO) return;
  if (!achatO) panier = EQ.panierDe === EQ.n ? panier : [];
  EQ.panierDe = EQ.n;
  achatO = sacO = true;
  toutLacher();
  inp.jx = inp.jy = 0;
  document.body.style.cursor = '';
  rendre();
  $('achat').hidden = false;
  $('touch').hidden = true;
  $('aqDit').textContent = EQ.n === 1 ? 'Chaque élimination et chaque manche rapportent de l’argent.' : '';
  peindreAchat();
  if (pad.on) $('aqAuto').focus({focusVisible: true});
}
// prêt : inutile d'attendre, il n'y a que des bots autour
function pret() {
  noterAchats();
  if (EQ.phase === 'achat') EQ.t = min(EQ.t, 3.2);
  fermer();
}
function noterAchats() {
  const l = [me.inv[0], ...panier.map(q => q.a)].filter(a => a !== undefined && a !== -1);
  if (l.length) EQ.dernier = [...new Set(l)];
}
$('aqPret').onclick = pret;
$('aqAnnuler').onclick = rendreEq;
$('aqAuto').onclick = () => {
  const l = conseil();
  if (!l.length) return;
  for (const a of l) prendreEq(a, 1);
  A.piece(1);
  hud();
  peindreAchat();
};
function achatPad(dt, hit, now, x, y) {
  if (hit('o') || hit('opt')) return pret();
  if (hit('c')) return $('aqAuto').click();
  const l = [...document.querySelectorAll('#achat button')].filter(e => !e.disabled && e.offsetParent);
  let a = document.activeElement;
  if (!l.includes(a)) (a = $('aqPret')).focus({focusVisible: true});
  const dx = now[PB.rt] || x > 0.6 ? 1 : now[PB.lf] || x < -0.6 ? -1 : 0,
    dy = now[PB.dn] || y > 0.6 ? 1 : now[PB.up] || y < -0.6 ? -1 : 0;
  if (cran(dt, dx, dy, 0.13)) aller(l, a, dx, dy);
  if (hit('x')) document.activeElement.click();
}
// à chaque image : les secondes qui restent
function achatTick() {
  if (!achatO) return;
  inscrire($('aqT'), `Départ dans ${max(0, Math.ceil(EQ.t))} s`);
}
// l'aide du moment, en bas de l'écran
const aideEquipe = () =>
  EQ.phase === 'achat' && !achatO && me.inv[0] < 0 && conseil().length ? (isT ? 'Le sac : s’équiper' : K('sac') + ' pour s’équiper') : '';
