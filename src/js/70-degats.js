/* ---------- dégâts et retours ---------- */
function hurt(e, d, by, from, head, wn, imp, dist) {
  if (e.dead) return;
  // entre amis, le serveur tient les vies : on lui annonce le coup, et c'est lui qui répond à tout le monde
  if (jeu.multi && !net.juge) return annoncerCoup(e, d, by, head, wn, imp, dist);
  if (e === me) {
    if (jeu.stand && by !== me) return;
    if (jeu.stand) d *= 0.2;
    if (me.ar > 0) {
      const u = min(me.ar, d * 0.65);
      me.ar -= u;
      d -= u;
    }
    me.heal = 0;
    e.hp -= d;
    e.lastHit = 0;
    me.trauma = min(1, me.trauma + 0.24);
    sp.cz.v += sr() * 1.6;
    me.tp += sr() * 0.6 * deg;
    gun.x.v += rnd(0.4, 1.1);
    gun.y.v += sr() * 1.3;
    gun.po = 1;
    const i = document.createElement('i');
    i.w = [from.x, from.z];
    i.t = 1.1;
    $('dirs').append(i);
    A.blow(1);
    rumble(0.75, 0.5, 140);
    if (e.hp <= 0) die(by);
    return;
  }
  if (e.ar > 0) {
    const u = min(e.ar, d * 0.65);
    e.ar -= u;
    d -= u;
  }
  e.hp -= d;
  e.alert = 4;
  e.by = by;
  const z = hurt.z || (head ? 'head' : 'body');
  hurt.z = '';
  if (by && by !== me && !e.tg && by.p && !e.dummy) e.yaw = atan2(-(by.p.x - e.p.x), -(by.p.z - e.p.z));
  if (by === me && !e.dummy && !e.tg) {
    e.yaw = atan2(-(me.p.x - e.p.x), -(me.p.z - e.p.z));
    e.th = 0.12;
  }
  const k = e.hp <= 0;
  if (by === me) {
    if (me.lhs !== me.shots) {
      me.hits++;
      me.lhs = me.shots;
    }
    e.spot = 3;
    onHit(e, k, head);
  }
  if (!k) e.flinch(z, imp, d);
  if (k) {
    e.dead = true;
    e.fall = 0;
    e.rt = e.dummy ? 3 : 7;
    e.drop(z, imp);
    if (!e.dummy) {
      dropBot(e);
      feed(
        `<span class="${cls(by)}">${by ? sur(by.name) : 'La zone'}</span> ${head ? 'tête' : '›'} <span class="${cls(e)}">${sur(e.name)}</span>`
      );
    }
    if (by === me) {
      me.k++;
      kills();
      points(
        (head ? 'Tir à la tête' : wn === 'Explosion' ? 'Explosion' : 'Élimination') + (dist ? `, ${Math.round(dist)} m` : ''),
        head ? 150 : 100
      );
    }
  }
}
const cls = e => (e === me ? 'a' : 'f');
let hmT = 0,
  hmS = 1;
function mark(h, k) {
  hmT = k ? 0.5 : 0.17;
  hmS = k ? 1.75 : h ? 1.4 : 1.2;
  $('hit').style.scale = k ? 0.8 : 0.6;
  $('hit').style.stroke = k ? '#ff4a34' : h ? '#ffd24a' : '#fff';
}
// gre : tué par une grenade ; sans quoi, entre amis, on ne se tue soi-même qu'en tombant
function die(by, gre) {
  me.dead = true;
  me.d++;
  me.dt = 4;
  me.hp = 0;
  inp.fire = inp.ads = false;
  me.dy = 0;
  $('dead').hidden = false;
  $('hpb').firstChild.style.width = 0;
  $('tip').textContent = '';
  me.rank = bots.filter(b => !b.dead).length + 1;
  me.by = !by
    ? 'La zone vous a rattrapé'
    : by !== me
      ? `Touché par ${gre ? 'la grenade de ' : ''}${by.name}, à ${Math.round(by.p.distanceTo(me.p))} m`
      : jeu.multi && !gre
        ? 'Mauvaise chute'
        : 'Votre propre explosion';
  if (by && by !== me && !jeu.multi) feed(`<span class="f">${sur(by.name)}</span> › <span class="a">Vous</span>`);
  hud();
}
// réserve sans fin : au stand, et entre amis quand on a toutes les armes en main
const sansFin = () => !jeu.butin && !!(jeu.stand || jeu.multi);
function spawnMe() {
  // au butin, startLoot place ensuite tout le monde loin les uns des autres
  const [x, z, yaw] = jeu.stand ? [LX, 83, 0] : jeu.multi ? depart() : [0, 0, 0];
  // au stand, on garde ce qu'on avait monté d'une vie à l'autre
  if (jeu.butin || me.monte !== jeu) {
    me.att = W.map((w, i) => (jeu.butin ? {} : {...ORIG[i]}));
    me.monte = jeu;
  }
  W.forEach((w, i) => {
    w.zi = 0;
    monter(i, me.att[i]);
  });
  me.sac = [];
  Object.assign(me, {
    dead: false,
    hp: 100,
    vy: 0,
    yaw,
    pitch: 0,
    rp: 0,
    ry: 0,
    tp: 0,
    ty: 0,
    rel: 0,
    sw: 0,
    gt: 0,
    // entre amis, de quoi s'en servir sans en vivre
    gr: jeu.multi ? 2 : 3,
    fum: jeu.multi ? 1 : 3,
    fla: jeu.multi ? 1 : 3,
    gs: 'gren',
    av: 0,
    raf: 0,
    ads: 0,
    lastHit: 9,
    sup: 0,
    trauma: 0,
    cr: false,
    co: false,
    cT: 0,
    cw: 0,
    pl: 0,
    h: 1.68,
    cd: 0,
    bt: 0,
    sl: 0
  });
  me.p.set(x, H(x, z), z);
  me.vel.set(0, 0, 0);
  me.am = W.map(w => ({m: w.mag, r: sansFin() ? 999 : w.res}));
  me.rar.fill(0);
  Object.assign(me, {ar: 0, heal: 0, inv: [-1, -1]});
  if (jeu.sortir) equiper();
  else if (jeu.multi && jeu.butin) kitDeBase();
  $('dead').hidden = true;
  hud();
  if (jeu.multi) envoyer(['r']);
  // les plaques qu'on a mises avant d'entrer
  if (jeu.sortir) for (let n = floor(me.ar / 50); n > 0; n--) envoyer(['s', 1]);
}
// un nom choisi par un joueur reste du texte, quoi qu'il contienne
const sur = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
function feed(h) {
  const d = document.createElement('div');
  d.innerHTML = h;
  $('feed').append(d);
  while ($('feed').children.length > 5) $('feed').firstChild.remove();
  setTimeout(() => d.remove(), 5500);
}
function points(t, n) {
  me.score += n;
  if (!cfg.conf && n < 200) return;
  const d = document.createElement('div');
  d.textContent = t;
  const b = document.createElement('b');
  b.textContent = '+' + n;
  d.append(b);
  $('pts').prepend(d);
  while ($('pts').children.length > 3) $('pts').lastChild.remove();
  setTimeout(() => d.remove(), 1900);
}
// compteur de kills, en haut de l'écran ; il tressaute à chaque nouveau
function kills() {
  const n = String(me.k),
    b = $('kn');
  if (b.textContent === n) return;
  b.textContent = n;
  $('kt').textContent = me.k > 1 ? 'kills' : 'kill';
  const c = $('kl').classList;
  c.remove('plus');
  if (!me.k) return;
  void $('kl').offsetWidth; // relance l'animation même si la précédente n'est pas finie
  c.add('plus');
}
function hud() {
  const w = w_();
  hudLoot();
  kills();
  const mode = w.auto || w.raf ? (me.semi ? ', coup par coup' : w.raf ? ', par ' + w.raf : ', rafale') : '';
  $('wn').textContent = [w.name + mode, jeu.butin && me.med ? `${me.med} soin${me.med > 1 ? 's' : ''}` : '', texteGren()]
    .filter(Boolean)
    .join(' · ');
}
$('mil').setAttribute('d', [5, 10, 15, 20, 25, 30, 35].map(i => `M-1.6 ${i}h3.2M${i} -1.6v3.2M${-i} -1.6v3.2`).join(''));
/* carte */
MA.map = (() => {
  const mapS = document.createElement('canvas');
  mapS.width = mapS.height = 512;
  {
    const g = mapS.getContext('2d'),
      k = 512 / 240,
      u = v => (v + 120) * k;
    g.fillStyle = '#4f5a48';
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 4)
      for (let x = 0; x < 512; x += 4) {
        const d = roadD(x / k - 120, y / k - 120);
        if (d < 3.2) {
          g.fillStyle = '#8f8267';
          g.fillRect(x, y, 4, 4);
        }
      }
    for (const b of MA.bx) {
      if (b.m === 'bag' || (b.ghost && !b.red)) continue;
      g.save();
      g.translate(u(b.x), u(b.z));
      g.rotate(-b.yaw);
      g.fillStyle = b.roof ? '#c9c3b4' : b.m === 'metal' ? '#9fb6bb' : '#ddd6c6';
      g.fillRect(-b.hx * k, -b.hz * k, b.hx * 2 * k, b.hz * 2 * k);
      g.restore();
    }
  }
  return mapS;
})();
if (cur === MA) mapS = MA.map;
const mc = $('map').getContext('2d');
let mT = 0;
function drawMap() {
  const g = mc,
    z = 2.75;
  g.save();
  g.fillStyle = cur === MC ? '#8fa870' : '#3d463a';
  g.fillRect(0, 0, 336, 336);
  g.translate(168, 168);
  g.rotate(me.yaw);
  g.scale(z, z);
  g.drawImage(mapS, -me.p.x - 120, -me.p.z - 120, 240, 240);
  g.fillStyle = 'rgba(240,238,230,.8)';
  for (const c of nuees) {
    g.beginPath();
    g.arc(c.p.x - me.p.x, c.p.z - me.p.z, 3.8 * min(1, c.d), 0, 7);
    g.fill();
  }
  if (zone.on) mapLoot(g);
  if (jeu.sortir) carteSorties(g);
  g.fillStyle = '#ff5b46';
  for (const b of bots) {
    if (b.dead || !b.g.visible || (b.spot <= 0 && !b.dummy && !(b.bu > 0))) continue;
    g.beginPath();
    g.arc(b.p.x - me.p.x, b.p.z - me.p.z, 2.1, 0, 7);
    g.fill();
  }
  g.restore();
  g.fillStyle = '#fff';
  g.strokeStyle = '#10181c';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(168, 154);
  g.lineTo(178, 178);
  g.lineTo(168, 172);
  g.lineTo(158, 178);
  g.closePath();
  g.fill();
  g.stroke();
}
