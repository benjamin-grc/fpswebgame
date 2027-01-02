/* ---------- vignettes des armes et parade du menu ---------- */
// photo de profil de chaque arme, prise une fois avec l'éclairage du jeu, puis tirée dans les encres des menus
const vig_ = {},
  vigR = {},
  vigM = {}; // longueur de l'arme sur sa photo, en mètres : chez le marchand, un pistolet reste plus petit qu'un fusil
let cadre_ = 1; // ce que couvre la dernière photo, en mètres
// hab : son motif, s'il faut la montrer avec (456-skins.js)
function vignette(i, at, hab) {
  const k = i + signe(at) + (hab ? '~' + hab : '');
  if (vig_[k]) return vig_[k];
  if (!W[i].mod) return (vig_[k] = OMBRE_POING.m);
  const g = W[i].mod.clone();
  g.traverse(o => {
    if (o.userData.mire) o.visible = !(at && at.vis);
    o.castShadow = false;
  });
  if (hab) peindreArme(g, i, hab);
  if (at) {
    garnir(g, i, at);
    if (at.cha === 'grand')
      for (const c of g.children)
        if (c.children.length && abs(c.position.y - W[i].M0.y) < 1e-4 && abs(c.position.z - W[i].M0.z) < 1e-4) c.scale.y = 1.32;
  }
  const c = rogner(photo(g, 640, 296, 1));
  silh_[k] = {m: c.toDataURL(), k: c.width / c.height};
  vigM[k] = (c.width / 640) * cadre_;
  return (vig_[k] = affiche_(c).toDataURL());
}
// la part de la place qu'une arme occupe à l'étal : à l'échelle, mais adoucie, sinon les pistolets seraient minuscules
function taille_(i, at) {
  vignette(i, at);
  return clamp((vigM[i + signe(at)] / 1.15) ** 0.62, 0.3, 1);
}
// les encres des menus : chaque couleur de la photo est tirée vers la plus proche
const ENCRES = 'f9e7bb f6c15c e18b3a ce4e2e 8b3031 644c83 2c325e 397a8a 8ec3b9 9ea74d 3b654f 1b213a 593a37 3e568f'
    .split(' ')
    .map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255)),
  tirees = {};
function tirer_(r, v, b) {
  const k = ((r >> 3) << 10) | ((v >> 3) << 5) | (b >> 3);
  if (tirees[k]) return tirees[k];
  const c = [r, v, b].map(q => min(1, (q / 255) * 1.45 + 0.02)),
    t = [0, 0, 0];
  let s = 1e-6;
  for (const e of ENCRES) {
    const d = e.map((q, i) => c[i] - q),
      l = d[0] * 0.3 + d[1] * 0.59 + d[2] * 0.11,
      p = exp(-((d[0] ** 2 + d[1] ** 2 + d[2] ** 2) * 0.7 + l * l * 2.2) / 0.0144);
    s += p;
    e.forEach((q, i) => (t[i] += q * p));
  }
  // puis assourdie, comme le reste des menus
  const u = t.map((q, i) => (0.12 * c[i] + (0.88 * q) / s) * 243),
    g = u[0] * 0.3 + u[1] * 0.59 + u[2] * 0.11;
  return (tirees[k] = u.map(q => g + (q - g) * 0.62));
}
function affiche_(c) {
  const x = c.getContext('2d'),
    im = x.getImageData(0, 0, c.width, c.height),
    p = im.data;
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const t = tirer_(p[i], p[i + 1], p[i + 2]),
      n = (random() - 0.5) * 11;
    for (let j = 0; j < 3; j++) p[i + j] = t[j] + n;
  }
  x.putImageData(im, 0, 0);
  return c;
}
/* silhouettes : la forme de l'arme seule, d'une couleur, pour l'affichage en jeu et le journal. {m : image, k : largeur / hauteur} */
const silh_ = {};
function ombre(i, at) {
  const k = i + signe(at);
  if (!silh_[k]) vignette(i, at);
  return silh_[k] || OMBRE_POING;
}
// ne garde que ce qui n'est pas transparent
function rogner(c) {
  const {width: L_, height: H_} = c,
    p = c.getContext('2d').getImageData(0, 0, L_, H_).data;
  let x0 = L_,
    x1 = 0,
    y0 = H_,
    y1 = 0;
  for (let y = 0; y < H_; y++)
    for (let x = 0; x < L_; x++)
      if (p[(y * L_ + x) * 4 + 3] > 90) {
        x0 = min(x0, x);
        x1 = max(x1, x);
        y0 = min(y0, y);
        y1 = max(y1, y);
      }
  const o = document.createElement('canvas');
  o.width = max(2, x1 - x0 + 1);
  o.height = max(2, y1 - y0 + 1);
  o.getContext('2d').drawImage(c, -x0, -y0);
  return o;
}
const trait_ = (l, h, d) => ({
  m:
    'data:image/svg+xml,' +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${l} ${h}">${d}</svg>`).replace(/'/g, '%27'),
  k: l / h
});
const OMBRE_GREN = trait_(
    18,
    24,
    '<path d="M6.5 4h6v3h-6zM4 9.5a7 7 0 0 1 11 0c1.3 1.7 1.8 4 1.3 6.3C15.5 20 12.8 23 9.5 23S3.5 20 2.7 15.8C2.2 13.5 2.7 11.2 4 9.5z"/><path d="M12.5 1.6 17 3.6v6" fill="none" stroke="#000" stroke-width="1.8"/><circle cx="4.2" cy="3.6" r="2.2" fill="none" stroke="#000" stroke-width="1.5"/>'
  ),
  OMBRE_POING = trait_(
    26,
    24,
    [1, 6.2, 11.4, 16.6].map(x => `<rect x="${x}" y="2" width="4.4" height="11" rx="2.1"/>`).join('') +
      '<rect x="1" y="14.2" width="15" height="5" rx="2.4"/><path d="M17.2 14.2h3.8V6.5h1.8c1.2 0 2.2 1 2.2 2.2V16c0 4-2.5 6-6 6H9v-1.8h8.200z"/>'
  ),
  // un casque, et le trou
  OMBRE_TETE = trait_(
    24,
    24,
    '<path fill-rule="evenodd" d="M12 2c5.8 0 10 4 10 9.6V16h-4v4.5c0 .8-.7 1.5-1.5 1.5h-9C6.7 22 6 21.3 6 20.5V16H2v-4.4C2 6 6.2 2 12 2zm0 5a3.2 3.2 0 1 0 0 6.4A3.2 3.2 0 0 0 12 7z"/>'
  );
// au menu, une silhouette de temps en temps : le journal n'aura pas à les fabriquer en plein combat
let ombI = 0,
  ombT = 0;
function preparerOmbres(dt) {
  if (ombI >= W.length || (ombT += dt) < 0.2) return;
  ombT = 0;
  if (!W[ombI].melee) ombre(ombI);
  ombI++;
}
function vigPiece(id) {
  const k = 'x' + id;
  if (vig_[k]) return vig_[k];
  const p = PIECES[id],
    g = piece(id);
  return (vig_[k] = affiche_(photo(g, p.w * 160, p.h * 160, 0)).toDataURL());
}
// photo sur fond transparent, avec l'éclairage du jeu : un canevas
function photo(g, L_, H_, profil) {
  const vr =
    vigR[L_ + 'x' + H_] ||
    (vigR[L_ + 'x' + H_] = (() => {
      const r = new T.WebGLRenderTarget(L_, H_);
      ren.setRenderTarget(r);
      ren.clear();
      ren.setRenderTarget(null);
      r.isXRRenderTarget = true;
      r.texture.encoding = T.sRGBEncoding;
      return r;
    })());
  encrer(g);
  const vis = vs.children.map(o => [o, o.visible]);
  rig.visible = false;
  vs.add(g);
  g.updateMatrixWorld(true);
  const b = new T.Box3().setFromObject(g),
    c = b.getCenter(V()),
    s = b.getSize(V()),
    l = profil ? max(s.z * 1.1, (s.y * 1.2 * L_) / H_) / 2 : max(s.z * 1.12 + s.x * 0.4, ((s.y * 1.12 + s.x * 0.3) * L_) / H_) / 2,
    o = new T.OrthographicCamera(-l, l, (l * H_) / L_, (-l * H_) / L_, 0.01, 5);
  cadre_ = 2 * l;
  o.position.set(c.x + 1.9, c.y + (profil ? 0.35 : 0.62), c.z + (profil ? 0.28 : -0.75));
  o.lookAt(c);
  const pc = ren.getClearColor(new T.Color()),
    pa = ren.getClearAlpha(),
    pos = vsun.position.clone();
  vsun.position.set(3, 5, 2);
  ren.setRenderTarget(vr);
  ren.setClearColor(0, 0);
  ren.clear();
  ren.render(vs, o);
  const px = new Uint8Array(L_ * H_ * 4);
  ren.readRenderTargetPixels(vr, 0, 0, L_, H_, px);
  ren.setRenderTarget(null);
  ren.setClearColor(pc, pa);
  vsun.position.copy(pos);
  vs.remove(g);
  // le contour n'a servi qu'à cette photo
  g.traverse(o => {
    if (o.userData.ct) o.geometry.dispose();
  });
  for (const [q, v] of vis) q.visible = v;
  const cv_ = document.createElement('canvas');
  cv_.width = L_;
  cv_.height = H_;
  const x = cv_.getContext('2d'),
    im = x.createImageData(L_, H_);
  for (let y = 0; y < H_; y++) im.data.set(px.subarray((H_ - 1 - y) * L_ * 4, (H_ - y) * L_ * 4), y * L_ * 4);
  x.putImageData(im, 0, 0);
  return cv_;
}
// derrière l'affiche du menu, quelques joueurs devant l'église : la carte graphique prépare ainsi tout ce que la partie montrera (90-boucle.js)
let par_ = 0;
const POSE = [
  [0.17, 4.1, 0, 0.2],
  [-0.05, 3.9, 11, -0.15],
  [-0.25, 4.5, 15, -0.3],
  [0.29, 5.9, 5, 0.3],
  [0.06, 6.1, 13, 0.1],
  [-0.14, 6.6, 6, -0.25]
];
function parade(dt) {
  preparerOmbres(dt);
  const {x: X, z: Z, a: Y0} = cur.menu,
    y0 = H(X, Z),
    larg = innerWidth / innerHeight,
    dec = larg > 1.25 ? 0.3 : -0.12;
  if (par_ !== 1) {
    par_ = 1;
    bots.forEach((b, i) => {
      const p = POSE[i];
      if (!p) {
        b.g.visible = false;
        return;
      }
      const a = Y0 + p[0] - 0.02,
        x = X - sin(a) * p[1],
        z = Z - cos(a) * p[1];
      b.off = 0;
      b.spawn(x, z);
      b.arm(p[2]);
      b.v.set(0, 0, 0);
      b.tg = null;
      b.sa = rnd(2, 7);
    });
  }
  cam.fov = larg > 1.25 ? 46 : 60;
  cam.up.set(0, 1, 0);
  cam.position.set(X + sin(tm * 0.27) * 0.16, y0 + 1.5 + sin(tm * 0.4) * 0.04, Z + cos(tm * 0.23) * 0.1);
  cam.rotation.set(-0.035, Y0 + dec + sin(tm * 0.19) * 0.012, 0);
  cam.updateProjectionMatrix();
  rig.visible = false;
  const sy = me.yaw;
  me.yaw = cam.rotation.y;
  bots.forEach((b, i) => {
    const p = POSE[i];
    if (!p) return;
    b.sa -= dt;
    let h = 0;
    if (b.sa < 0.5) {
      h = max(0, sin((0.5 - b.sa) * PI * 2)) * 0.22;
      if (b.sa < 0) b.sa = rnd(4, 11);
    }
    b.yaw = atan2(b.p.x - cam.position.x, b.p.z - cam.position.z) + p[3] + sin(tm * 0.5 + i * 2) * 0.12;
    b.g.position.set(b.p.x, H(b.p.x, b.p.z) + h, b.p.z);
    b.g.rotation.y = b.yaw;
    b.anim(dt, 0, 0);
  });
  me.yaw = sy;
}
