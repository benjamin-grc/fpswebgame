/* ---------- dégâts et retours ---------- */
function hurt(e, d, by, from, head, wn, imp, dist) {
  if (e.dead) return;
  if (e === me) {
    if (mode === 'range' && by !== me) return;
    if (mode === 'range') d *= 0.2;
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
    if (cfg.real) {
      gun.x.v += rnd(0.4, 1.1);
      gun.y.v += sr() * 1.3;
      gun.po = 1;
    }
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
    onHit(e, k, head, dist);
  }
  if (!k) e.flinch(z, imp, d);
  if (k) {
    e.dead = true;
    e.fall = 0;
    e.rt = e.dummy ? 3 : 7;
    e.drop(z, imp, d, dist);
    if (!e.dummy) {
      if (mode === 'loot') dropBot(e);
      else tk[e.team]--;
      feed(`<span class="${cls(by)}">${by ? by.name : 'La zone'}</span> ${head ? 'tête' : '›'} <span class="${cls(e)}">${e.name}</span>`);
      tickets();
    }
    if (by === me) {
      me.k++;
      points(
        (head ? 'Tir à la tête' : wn === 'Explosion' ? 'Explosion' : 'Élimination') + (dist ? `, ${Math.round(dist)} m` : ''),
        head ? 150 : 100
      );
    }
  }
}
const cls = e => (e === me ? 'a' : !e || mode === 'loot' || e.team ? 'f' : 'a');
let hmT = 0,
  hmS = 1;
function mark(h, k) {
  hmT = k ? 0.5 : 0.17;
  hmS = k ? 1.75 : h ? 1.4 : 1.2;
  $('hit').style.scale = cfg.real ? (k ? 0.8 : 0.6) : 1;
  $('hit').style.stroke = k ? '#ff4a34' : h ? '#ffd24a' : '#fff';
}
function die(by) {
  me.dead = true;
  me.d++;
  me.dt = 4;
  me.hp = 0;
  inp.fire = inp.ads = false;
  me.dy = 0;
  if (mode === 'conquest') {
    tk[0]--;
    tickets();
  }
  $('dead').hidden = false;
  me.rank = mode === 'loot' ? bots.filter(b => !b.dead).length + 1 : 0;
  me.by = !by
    ? 'La zone vous a rattrapé'
    : by !== me
      ? `Touché par ${by.name}, à ${Math.round(by.p.distanceTo(me.p))} m`
      : 'Votre propre explosion';
  if (by && by !== me) feed(`<span class="f">${by.name}</span> › <span class="a">Vous</span>`);
  hud();
}
function spawnMe() {
  const own = flags.filter(f => f.own === 1 && !f.con),
    s = mode === 'range' ? {x: LX, z: 83, r: 0} : own.length ? own.sort((a, b) => a.z - b.z)[floor(rnd(own.length))] : BASE[0];
  let x = s.x,
    z = s.z + (s.r === 0 ? 0 : 5);
  if (mode !== 'range')
    for (let i = 0; i < 20; i++) {
      const a = rnd(6.28),
        r = rnd(5, 12);
      x = s.x + cos(a) * r;
      z = s.z + sin(a) * r;
      if (!blk[floor(z - N0) * NN + floor(x - N0)]) break;
    }
  if (mode === 'loot' || me.monte !== mode) {
    me.att = W.map((w, i) => (mode === 'loot' ? {} : {...ORIG[i]}));
    me.monte = mode;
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
    yaw: mode === 'range' ? 0 : atan2(x - 4, z + 4),
    pitch: 0,
    rp: 0,
    ry: 0,
    tp: 0,
    ty: 0,
    rel: 0,
    sw: 0,
    gt: 0,
    gr: 3,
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
  me.am = W.map(w => ({m: w.mag, r: mode === 'range' ? 999 : w.res}));
  me.rar.fill(0);
  Object.assign(me, {ar: 0, heal: 0, inv: [-1, -1]});
  $('dead').hidden = true;
  hud();
}
function feed(h) {
  const d = document.createElement('div');
  d.innerHTML = h;
  $('feed').append(d);
  while ($('feed').children.length > 5) $('feed').firstChild.remove();
  setTimeout(() => d.remove(), 5500);
}
function points(t, n) {
  me.score += n;
  if (cfg.real && !cfg.conf && n < 200) return;
  const d = document.createElement('div');
  d.textContent = t;
  const b = document.createElement('b');
  b.textContent = '+' + n;
  d.append(b);
  $('pts').prepend(d);
  while ($('pts').children.length > 3) $('pts').lastChild.remove();
  setTimeout(() => d.remove(), 1900);
}
function hud() {
  const a = me.am[me.wi],
    w = w_();
  const nh = w.melee || cfg.real;
  $('mg').textContent = nh ? '' : a.m;
  $('mg').className = a.m <= w.mag * 0.2 ? 'low' : '';
  $('rs').textContent = nh ? '' : mode === 'range' ? '/ ∞' : '/ ' + a.r;
  hudLoot();
  $('wn').textContent = `${w.name}${w.auto ? (me.semi ? ', coup par coup' : ', rafale') : ''} · ${me.gr} grenade${me.gr > 1 ? 's' : ''}`;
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
    z = (2.75 * 336) / 336,
    k = 512 / 240;
  g.save();
  g.fillStyle = cur === MC ? '#8fa870' : '#3d463a';
  g.fillRect(0, 0, 336, 336);
  g.translate(168, 168);
  g.rotate(me.yaw);
  g.scale(z, z);
  g.drawImage(mapS, -(me.p.x + 120) * 1.0, -(me.p.z + 120) * 1.0, 240, 240);
  if (mode === 'loot') mapLoot(g);
  else
    for (const f of flags) {
      let x = f.x - me.p.x,
        y = f.z - me.p.z;
      const d = hypot(x, y),
        m = 57;
      if (d > m) {
        x *= m / d;
        y *= m / d;
      }
      g.save();
      g.translate(x, y);
      g.rotate(-me.yaw);
      g.fillStyle = f.own > 0 ? '#5cc0ff' : f.own < 0 ? '#ff5b46' : '#fff';
      g.beginPath();
      g.arc(0, 0, 6.5, 0, 7);
      g.fill();
      g.fillStyle = '#10181c';
      g.font = '9px "Ligne Pixel",monospace';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(f.n, 0, 0.6);
      g.restore();
    }
  for (const b of bots) {
    const F = b.team || mode === 'loot';
    if (b.dead || !b.g.visible || (F && b.spot <= 0 && !b.dummy && !(b.bu > 0))) continue;
    g.fillStyle = F ? '#ff5b46' : '#5cc0ff';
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
