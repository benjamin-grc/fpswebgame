/* ---------- partie ---------- */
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
  nav();
  for (const m of [holes, scorch]) {
    _o.scale.setScalar(0);
    _o.updateMatrix();
    for (let i = 0; i < m.count; i++) m.setMatrixAt(i, _o.matrix);
    m.instanceMatrix.needsUpdate = true;
  }
}
function start(m) {
  fermer(1);
  me.monte = null;
  par_ = 0;
  for (const b of bots) {
    b.off = 0;
    b.mk.visible = true;
  }
  A.init();
  inp.fire = inp.ads = false;
  gun.heat = gun.mc = gun.col = 0;
  gun.sta = 1;
  gun.ser = 0;
  gun.arm = gun.po = 1;
  lean.x = lean.y = lean.tx = lean.ty = 0;
  clearLoot();
  mode = m;
  useMap(m === 'loot' ? (cfg.map ? MB : MC) : MA);
  slowReset();
  me.cb = 0;
  while (props.length) scene.remove(props.pop().g);
  resetWorld();
  for (const n of nades) scene.remove(n.m);
  nades.length = bul.length = 0;
  tk[0] = tk[1] = 150;
  flags.forEach(f => {
    f.v = f.own = 0;
  });
  Object.assign(me, {k: 0, d: 0, score: 0, shots: 0, hits: 0, wi: 0});
  $('feed').innerHTML = '';
  $('pts').innerHTML = '';
  bots.forEach((b, i) => {
    b.dummy = 0;
    b.mv = 0;
    b.mk.material = m === 'loot' ? bots[8].mk0 : b.mk0;
    if (m === 'range') {
      if (!b.team) {
        b.dead = true;
        b.rt = 1e9;
        b.fall = 1;
        b.fd = [0, 0];
        b.g.visible = false;
        b.p.y = -50;
        b.off = 1;
        return;
      }
      const k = i - 6,
        z = [73, 62, 50, 36, 14, -14, -46, -78][k];
      b.hx = LX + [-2, 2.5, -1, 1, -1, 0, 2.5, -2][k];
      b.hz = z;
      b.spawn(b.hx, z);
      b.dummy = 1;
      b.mv = k === 2 || k === 4 || k === 6;
    } else {
      b.off = 0;
      const s = BASE[b.team];
      b.spawn(s.x + ((i % 4) - 1.5) * 3, s.z + floor(i / 4) * 2 - 2);
    }
  });
  $('top').style.visibility = m !== 'conquest' ? 'hidden' : '';
  $('lt').hidden = m !== 'loot';
  flags.forEach(f => (f.g.visible = m !== 'loot'));
  spawnMe();
  if (m === 'loot') startLoot();
  tickets();
  resume();
}
function resume() {
  state = 'play';
  $('menu').hidden = true;
  $('hud').hidden = false;
  $('touch').hidden = !isT;
  hud();
  lock();
}
function menu(t, s, res) {
  $('ttl').textContent = t;
  $('sub').textContent = s;
  $('res').hidden = !res;
  $('play').className = res ? '' : 'go';
  $('menu').hidden = false;
  $('touch').hidden = true;
  $('menu').scrollTop = 0;
}
function pause() {
  if (state !== 'play') return;
  fermer(1);
  state = 'pause';
  document.body.style.cursor = '';
  if (document.pointerLockElement) document.exitPointerLock();
  inp.fire = inp.ads = false;
  for (const k in key) key[k] = 0;
  menu(
    'En pause',
    mode === 'range'
      ? `${me.hits} touches sur ${me.shots} tirs.`
      : mode === 'loot'
        ? `${bots.filter(b => !b.dead).length + 1} survivants, ${me.k} éliminations.`
        : `${me.score} points, ${me.k} éliminations, ${me.d} morts.`,
    true
  );
}
function finish_(t, s) {
  fermer(1);
  state = 'end';
  inp.fire = inp.ads = false;
  for (const k in key) key[k] = 0;
  if (document.pointerLockElement) document.exitPointerLock();
  document.body.style.cursor = '';
  $('hud').hidden = true;
  menu(
    t,
    `${s} ${me.k} élimination${me.k > 1 ? 's' : ''}, ${me.shots ? Math.round((me.hits / me.shots) * 100) : 0}\u00a0% de précision.`,
    false
  );
}
function end(win) {
  finish_(win ? 'Victoire' : 'Défaite', `${me.score} points, ${me.d} morts.`);
}
function endLoot(win) {
  finish_(win ? 'Dernier debout' : `${me.rank}e sur ${bots.length + 1}`, win ? 'Vous avez survécu à tous les autres.' : me.by + '.');
}
