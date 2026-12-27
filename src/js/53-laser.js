/* ---------- laser : montre où part vraiment la balle ---------- */
const LASD = {},
  lasD = id =>
    LASD[id] ||
    (LASD[id] = tex(64, g => {
      const c = PIECES[id].col;
      g.clearRect(0, 0, 64, 64);
      const q = g.createRadialGradient(32, 32, 2, 32, 32, 31);
      q.addColorStop(0, '#fff');
      q.addColorStop(0.1, '#fff');
      q.addColorStop(0.24, c);
      q.addColorStop(0.48, c);
      q.addColorStop(0.6, c + '58');
      q.addColorStop(1, c + '00');
      g.fillStyle = q;
      g.fillRect(0, 0, 64, 64);
    }));
const lasP = new T.Sprite(new T.SpriteMaterial({transparent: true, depthWrite: false, toneMapped: false, fog: false, map: lasD('lrouge')}));
// faisceau : un ruban de largeur constante à l'écran, qui s'efface vers le bout
const lasF = new T.Mesh(
  (() => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3));
    g.setAttribute('color', new T.BufferAttribute(new Float32Array([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.12, 1, 1, 1, 0.12]), 4));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    return g;
  })(),
  new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.5,
    vertexColors: true,
    side: T.DoubleSide,
    depthWrite: false,
    toneMapped: false,
    fog: false
  })
);
function ruban(a, b) {
  const q = lasF.geometry.attributes.position,
    c = cam.position,
    k = (0.0019 * tan((cam.fov * deg) / 2)) / 0.81,
    n = V().subVectors(b, a).cross(V().subVectors(a, c)).normalize();
  [a, b].forEach((p, i) => {
    const w = max(0.0009, p.distanceTo(c) * k);
    q.setXYZ(i * 2, p.x + n.x * w, p.y + n.y * w, p.z + n.z * w);
    q.setXYZ(i * 2 + 1, p.x - n.x * w, p.y - n.y * w, p.z - n.z * w);
  });
  q.needsUpdate = true;
}
lasP.visible = lasF.visible = false;
lasF.frustumCulled = false;
lasP.renderOrder = 9;
scene.add(lasP, lasF);
me.las = true;
// ligne de tir réelle : même calcul que la balle, sans la dispersion
function ligne(w, ad) {
  _q.set(0, 0, -1).transformDirection(w.g.matrixWorld);
  const kk = tan((cam.fov * deg) / 2) / tan((vc.fov * deg) / 2),
    sc = w.scope && ad > 0.86,
    ga = cfg.real ? 1 : ad,
    k = sc ? 0 : ga,
    d = V((-_q.x / _q.z) * kk * k, (-_q.y / _q.z) * kk * k, -1)
      .normalize()
      .transformDirection(cam.matrixWorld),
    mz = vm2w(w.g.mz.clone().applyMatrix4(w.g.matrixWorld));
  if (!cfg.real) return {o: cam.position.clone(), d, mz};
  const Z = RL[me.wi].z,
    a = (sc ? cam.position : cam.position.clone().lerp(mz, 1 - ad)).clone().addScaledVector(d, Z);
  return {o: mz, d: a.sub(mz).normalize(), mz};
}
function laser(w, ad) {
  const id = w.mo.las,
    on = id && me.las && !me.dead && !me.sw && !me.rel && me.spr < 0.5 && state === 'play';
  lasP.visible = lasF.visible = !!on;
  if (!on) return;
  w.g.updateMatrixWorld(true);
  const l = ligne(w, ad),
    h = castWorld(l.o, l.d, 140);
  let t = h ? hitR.t : 140;
  for (const e of bots)
    if (!e.dead && !e.off && e.g.visible) {
      const q = hitBot(e, l.o, l.d, t);
      if (q) t = q.t;
    }
  const p = l.o.clone().addScaledVector(l.d, max(0.05, t - 0.03)),
    D = p.distanceTo(cam.position),
    c = C(PIECES[id].col),
    m = MONT[me.wi].las,
    s = vm2w(V(m[0], m[1], m[2] - 0.04).applyMatrix4(w.g.matrixWorld));
  lasP.position.copy(p);
  lasP.scale.setScalar(max(0.05, D * 0.036 * sqrt(cam.fov / 78)) * (1 + 0.08 * sin(tm * 41)));
  lasP.material.map = lasD(id);
  lasP.material.opacity = h || t < 139 ? 1 : 0;
  ruban(s, p);
  lasF.material.color.copy(c);
  lasF.material.opacity = (id === 'linfra' ? 0.34 : 0.6) * (1 - ad * 0.7);
}
// à quel point le laser allumé vous trahit
const lueur = () => (me.las && w_().mo.vu > 1 && !me.co ? w_().mo.vu : 1);
