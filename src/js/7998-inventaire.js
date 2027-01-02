/* ---------- le menu Inventaire : les skins de chaque arme, et les caisses ---------- */
const inven = {
  page: 'skins',
  i: 0, // l'arme, le motif et la caisse qu'on regarde
  id: '',
  k: 'v',
  tous: 1,
  carreaux: {},
  photos: {}
};
const MINUS = ['commun', 'rare', 'épique', 'légendaire'],
  bouton_ = (c, t, f, non) => {
    const b = el('button', c, t);
    b.type = 'button';
    b.onclick = f;
    b.disabled = !!non;
    return b;
  };
// le carreau d'un motif, en petit, pour sa carte
const carreau = id => (inven.carreaux[id] ||= `url(${peindre(id, 160).toDataURL()})`);
// un couteau sur sa carte : sa silhouette en couleurs, de biais, sur un fond qui lui va
const carteLame = m => (inven.carreaux['~' + m.id] ||= peindreCarte(m));
function peindreCarte(m) {
  const g = new T.Group(),
    q = couteau(m.id).clone();
  g.add(q);
  q.traverse(o => (o.castShadow = false));
  const im = rogner(photo(g, 480, 260, 1)),
    c = el('canvas'),
    x = c.getContext('2d'),
    n = (c.width = c.height = 200),
    f = x.createLinearGradient(0, 0, n, n),
    k = min((n * 1.1) / im.width, (n * 0.8) / im.height);
  f.addColorStop(0, '#3b4150');
  f.addColorStop(1, '#23262f');
  x.fillStyle = f;
  x.fillRect(0, 0, n, n);
  x.translate(n / 2, n / 2);
  x.rotate(-0.72);
  x.scale(k, k);
  x.drawImage(im, -im.width / 2, -im.height / 2);
  return `url(${c.toDataURL()})`;
}
// la photo d'une caisse, tirée dans les encres des menus
function photoCaisse(k) {
  if (inven.photos[k]) return inven.photos[k];
  const q = construireCaisse(k),
    g = new T.Group();
  q.rotation.y = PI / 2 + 0.55;
  g.add(q);
  return (inven.photos[k] = affiche_(rogner(photo(g, 260, 220, 0))).toDataURL());
}
function ouvrirInventaire() {
  if (vit.on || state === 'play') return;
  vit.on = true;
  vit.cle = '';
  vit.ouv = null;
  if (!inven.vu) inven.i = me.wi;
  inven.vu = 1;
  inven.id = porte_de(inven.i);
  // de nouvelles caisses attendent : autant y aller tout droit
  inven.page = aOuvrir() ? 'caisses' : 'skins';
  if (!restantes(inven.k)) inven.k = Object.keys(CAISSES).find(restantes) || 'v';
  $('casier').hidden = false;
  $('casier').classList.toggle('nuit', !!cfg.nuit);
  planterBle(!!cfg.nuit);
  dresserInventaire();
  const b = $('casier').querySelector(inven.page === 'skins' ? '.ka.on' : '#kActes .go') || $('kFermer');
  b.focus({focusVisible: pad.on, preventScroll: true});
  const on = $('kListe').querySelector('.on');
  if (on) on.scrollIntoView({block: 'nearest', inline: 'nearest'});
}
function fermerInventaire() {
  if (!vit.on) return false;
  // pendant l'ouverture, on revient d'abord à l'inventaire
  if (vit.ouv) {
    finirOuverture();
    return true;
  }
  vit.on = false;
  $('casier').hidden = true;
  viderVitrine();
  // le jeu reprend sa place derrière le menu
  chauffe = fige = 0;
  $('inven').focus({focusVisible: pad.on, preventScroll: true});
  return true;
}
// ce qui a changé ailleurs (une caisse gagnée, la réponse du serveur)
function majInventaire() {
  const n = aOuvrir();
  $('kNb').hidden = !n;
  $('kNb').textContent = n;
  $('kNb').setAttribute('aria-label', `${n} caisse${n > 1 ? 's' : ''} à ouvrir`);
  if (vit.on && !vit.ouv) dresserInventaire();
}
function dresserInventaire() {
  const skins = inven.page === 'skins',
    f = document.activeElement,
    cle = f && f.dataset && f.dataset.q,
    vu = !!cle && f.matches(':focus-visible');
  $('kSkins').className = skins ? 'on' : '';
  $('kCaisses').className = skins ? '' : 'on';
  const n = aOuvrir();
  $('kCaisses').textContent = n ? `Caisses (${n})` : 'Caisses';
  skins ? dresserSkins() : dresserCaisses();
  if (cle) {
    const b = [...$('casier').querySelectorAll('[data-q]')].find(e => e.dataset.q === cle);
    if (b) b.focus({focusVisible: vu, preventScroll: true});
  }
}
/* les skins */
// le nom d'une arme, sans couper son numéro en deux
function nomArme(i) {
  const m = W[i].name.split(' '),
    e = el('span'),
    n = el('span', 'mod', m.pop());
  e.append(m.join(' ') + ' ', n);
  return e;
}
function dresserSkins() {
  // le couteau d'abord : on l'a toujours sur soi
  const liste = [FIST, ...W.keys()].slice(0, W.length).map(i => {
    const w = W[i];
    const b = bouton_('ka' + (i === inven.i ? ' on' : ''), '', () => {
        inven.i = i;
        inven.id = porte_de(i);
        dresserInventaire();
      }),
      o = ombre(i, null, w.melee && w.hab),
      s = el('i', 'ki'),
      n = skinsDe(i).filter(m => possede(i, m.id)).length;
    s.style.setProperty('--m', `url(${o.m})`);
    s.style.setProperty('--k', o.k);
    b.dataset.q = 'a' + i;
    b.append(nomArme(i), s, el('em', '', n ? String(n) : ''));
    b.setAttribute('aria-label', `${w.name}, ${n} skin${n > 1 ? 's' : ''}`);
    return b;
  });
  garderDefil($('kListe'), liste);
  // les cartes : l'apparence d'origine, puis les motifs par rareté
  const couteaux = inven.i === FIST,
    l = skinsDe(inven.i).filter(m => inven.tous || possede(inven.i, m.id) || m.id === inven.id),
    cartes = [null, ...l].map(m => {
      const id = m ? m.id : '',
        a = !m || possede(inven.i, id),
        b = bouton_(`kc${m ? ' r' + m.r : ''}${a ? '' : ' non'}${id === inven.id ? ' on' : ''}`, '', () => {
          // un deuxième appui sur la même carte la met sur l'arme
          if (inven.id === id && a && porte_de(inven.i) !== id) equiper();
          else {
            inven.id = id;
            dresserInventaire();
          }
        }),
        q = el('i');
      b.dataset.q = 'm' + id;
      if (m) q.style.backgroundImage = couteaux ? carteLame(m) : carreau(id);
      else q.textContent = 'D’origine';
      b.append(q);
      if (porte_de(inven.i) === id) b.append(el('b', '', ''));
      b.setAttribute('aria-label', m ? `${m.n}, ${MINUS[m.r]}${a ? '' : ', pas encore trouvé'}` : 'Apparence d’origine');
      b.title = m ? m.n : 'Apparence d’origine';
      return b;
    }),
    c = copeaux(),
    haut = el('div', 'kh'),
    g = el('div', 'kg'),
    tri = el('div', 'ck seg');
  for (const [v, t] of [
    [1, couteaux ? 'Tous les couteaux' : 'Tous les motifs'],
    [0, 'Les miens']
  ]) {
    const e = el('label'),
      i = el('input');
    i.type = 'radio';
    i.name = 'kTri';
    i.checked = inven.tous === v;
    i.dataset.q = 't' + v;
    i.onchange = () => {
      inven.tous = v;
      dresserInventaire();
    };
    e.append(i, el('b', '', t));
    tri.append(e);
  }
  haut.append(tri, el('span', 'cop', `${c} ${c > 1 ? 'copeaux' : 'copeau'}`));
  g.append(...cartes);
  garderDefil($('kBas'), [haut, g]);
  // la scène
  const m = skin_(inven.id);
  vit.rar = m ? m.r : undefined;
  montrerArme(inven.i, inven.id);
  const a = !m || possede(inven.i, inven.id),
    actes = [];
  cartonK(
    m ? m.n : 'D’origine',
    m ? RARETES[m.r].n : couteaux ? 'Celui que tout le monde a sur soi' : 'Telle qu’elle sort de l’atelier',
    m ? m.r : -1
  );
  let dit = '';
  if (a && porte_de(inven.i) === inven.id) dit = couteaux ? 'Dans votre main' : 'Sur votre arme';
  else if (a) actes.push(bouton_('dec go', 'Équiper', equiper));
  else {
    const p = PRIX_SKIN[m.r];
    dit = c >= p ? '' : `Pas encore trouvé. Pour le fabriquer, il vous manque ${p - c} copeaux.`;
    if (c >= p)
      actes.push(
        bouton_('dec go', `Fabriquer, ${p} copeaux`, () => {
          if (!fabriquer(inven.i, inven.id)) return;
          A.carton(m.r);
          gerbe(m);
          dresserInventaire();
        })
      );
  }
  acter(dit, actes);
}
function equiper() {
  porter(inven.i, inven.id);
  A.meca('culasse', 1);
  vit.penche.v += 2;
  vit.va += 5;
  dresserInventaire();
}
function gerbe(m) {
  for (let i = 0; i < 70; i++)
    miette(
      sr() * 0.5,
      -0.2,
      -LOIN + 0.4,
      sr() * 2.4,
      rnd(1, 3.6),
      rnd(0, 1),
      rnd(0.03, 0.07),
      rnd(0.03, 0.05),
      [RARETES[m.r].c, '#e6decb', teinteSkin(m.id)][i % 3],
      rnd(1.4, 2.4),
      rnd(1.2, 2.4)
    );
}
/* les caisses */
function dresserCaisses() {
  garderDefil(
    $('kListe'),
    Object.entries(CAISSES).map(([k, c]) => {
      const n = restantes(k),
        b = bouton_(`kk${k === inven.k ? ' on' : ''}${n ? '' : ' zero'}`, '', () => {
          inven.k = k;
          dresserInventaire();
        }),
        im = el('img'),
        t = el('span', '', c.n);
      im.src = photoCaisse(k);
      im.alt = '';
      im.draggable = false;
      b.dataset.q = 'c' + k;
      b.append(im, t, el('em', '', String(n)), el('small', '', c.d));
      b.setAttribute('aria-label', `${c.n}, ${n} à ouvrir. ${c.d}`);
      return b;
    })
  );
  const k = inven.k,
    c = CAISSES[k],
    n = restantes(k),
    chances = el('div', 'kch'),
    suite = el('div', 'kp'),
    reste = 10 - (nbOuvertes() % 10),
    pts = coll.p % CENT;
  chances.append(el('h3', '', 'Ce qu’elle peut contenir'));
  c.c.forEach((p, r) => {
    const l = el('div', 'kr r' + r),
      u = el('u'),
      i = el('i');
    i.style.width = p + '%';
    u.append(i);
    l.append(el('span', '', RARETES[r].n), u, el('b', '', `${String(p).replace('.', ',')} %`));
    chances.append(l);
  });
  chances.append(el('p', '', 'Une caisse sur huit contient un couteau : sa forme change avec lui, pas seulement sa couleur.'));
  const u = el('u'),
    i = el('i');
  i.style.width = pts + '%';
  u.append(i);
  suite.append(
    el('h3', '', 'Prochaine caisse du village'),
    u,
    el('p', '', `${pts} points sur ${CENT}. Une élimination en rapporte ${POINTS.bot}, une victoire ${POINTS.victoire}.`),
    el(
      'p',
      '',
      reste === 1
        ? 'La prochaine que vous ouvrirez contient au moins un épique.'
        : `Au moins un épique toutes les dix caisses : encore ${reste}.`
    ),
    el('p', '', 'Les caisses se gagnent en jouant. Elles ne sont pas à vendre, et les skins ne changent que l’apparence.')
  );
  const d = el('div', 'kd');
  d.append(chances, suite);
  garderDefil($('kBas'), [d]);
  vit.rar = undefined;
  montrerCaisse(k);
  cartonK(c.n, n ? `${n} à ouvrir` : 'Vous n’en avez pas', -1);
  acter('', n ? [bouton_('dec go', 'Ouvrir', lancerOuverture)] : []);
}
// remplit une liste sans perdre l'endroit où l'on en était
function garderDefil(e, l) {
  const y = e.scrollTop,
    x = e.scrollLeft;
  e.replaceChildren(...l);
  e.scrollTop = y;
  e.scrollLeft = x;
}
// le carton sous l'objet, le mot et les boutons à droite
function cartonK(nom, sous, r, plus = '') {
  const c = $('kCarton');
  c.hidden = !nom;
  c.className = r < 0 ? '' : 'r' + r;
  inscrire($('kNom'), nom);
  inscrire($('kSous'), sous);
  inscrire($('kPlus'), plus);
}
function acter(dit, l) {
  inscrire($('kDit'), dit);
  for (const [n, b] of l.entries()) b.dataset.q = 'f' + n;
  $('kActes').replaceChildren(...l);
}
/* l'ouverture */
function lancerOuverture() {
  const r = ouvrirCaisse(inven.k);
  if (!r) return;
  if (!A.c) A.init();
  $('casier').classList.add('ouvre');
  commencer(r);
  dresserOuverture();
}
function dresserOuverture() {
  cartonK('');
  acter('', []);
  $('kCoup').hidden = false;
  $('kCoup').focus({focusVisible: false, preventScroll: true});
}
// la caisse est posée
function dirOuverture() {
  inscrire($('kDit'), isT ? 'Touchez la caisse' : pad.on ? 'Croix pour frapper' : 'Cliquez sur la caisse pour la casser');
}
function direResultat(o) {
  const m = skin_(o.id);
  $('kCoup').hidden = true;
  cartonK(m.n, `${RARETES[o.r].n}, ${W[o.i].name}`, o.r, o.neuf ? 'Nouveau' : `Déjà à vous : +${o.cop} copeaux`);
  $('kCarton').classList.add('claque');
  const l = [];
  if (o.neuf)
    l.push(
      bouton_('dec', 'Équiper', e => {
        porter(o.i, o.id);
        A.meca('culasse', 1);
        e.currentTarget.disabled = true;
        e.currentTarget.textContent = 'Équipé';
        (l.find(b => !b.disabled) || $('kFermer')).focus({focusVisible: pad.on, preventScroll: true});
      })
    );
  if (!restantes(inven.k)) inven.k = Object.keys(CAISSES).find(restantes) || inven.k;
  const n = aOuvrir();
  if (n) l.push(bouton_('dec go', `Encore une (${n})`, lancerOuverture));
  l.push(bouton_('dec', 'Terminer', finirOuverture));
  acter('', l);
  (l.find(b => b.classList.contains('go')) || l[0]).focus({focusVisible: pad.on, preventScroll: true});
}
function finirOuverture() {
  const o = vit.ouv;
  vit.ouv = null;
  vit.cle = '';
  for (const q of miettes.l) q.v = 0;
  $('casier').classList.remove('ouvre');
  $('kCoup').hidden = true;
  if (o) {
    inven.i = o.i;
    inven.id = o.id;
  }
  inven.page = aOuvrir() ? 'caisses' : 'skins';
  dresserInventaire();
  ($('casier').querySelector('#kActes .go') || $('kFermer')).focus({focusVisible: pad.on, preventScroll: true});
}
$('inven').onclick = ouvrirInventaire;
$('kFermer').onclick = fermerInventaire;
$('kSkins').onclick = () => {
  inven.page = 'skins';
  dresserInventaire();
};
$('kCaisses').onclick = () => {
  inven.page = 'caisses';
  dresserInventaire();
};
$('kCoup').onclick = frapper;
$('kSkins').dataset.q = 'os';
$('kCaisses').dataset.q = 'oc';
{
  // faire tourner l'arme du bout du doigt
  const s = $('kScene');
  let x = 0,
    t = 0;
  s.onpointerdown = e => {
    if (e.target.closest('button') || (vit.ouv && vit.ouv.ph !== 'montre')) return;
    s.setPointerCapture(e.pointerId);
    vit.tenu = 1;
    vit.va = 0;
    x = e.clientX;
    t = e.timeStamp;
  };
  s.onpointermove = e => {
    if (!vit.tenu) return;
    const d = (e.clientX - x) * 0.009;
    vit.tourne += d;
    vit.va = clamp((d / max(1, e.timeStamp - t)) * 1000, -14, 14);
    x = e.clientX;
    t = e.timeStamp;
  };
  s.onpointerup = s.onpointercancel = () => (vit.tenu = 0);
}
lireColl();
