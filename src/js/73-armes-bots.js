/* ---------- les bots portent le vrai modèle de leur arme ---------- */
const vide_ = new T.BufferGeometry();
vide_.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
const arm0 = Bot.prototype.arm;
Bot.prototype.arm = function (i) {
  arm0.call(this, i);
  if (!this.mdl) return;
  this.gun0 = this.gun0 || this.gun.geometry;
  this.arsen = this.arsen || {};
  for (const k in this.arsen) this.arsen[k].visible = false;
  const w = W[i];
  if (!w || !gM[i]) {
    this.gun.geometry = this.gun0;
    this.mR = null;
    return;
  }
  // hors du butin, ils ont eux aussi une optique d'origine
  const k_ = mode === 'loot' ? i : 'c' + i;
  let m = this.arsen[k_];
  if (!m) {
    m = this.arsen[k_] = gM[i].clone();
    if (mode !== 'loot') garnir(m, i, ORIG[i], 0, enBloc);
    m.scale.setScalar(1.22);
    m.position.set(0.09, 0.36, -0.1);
    this.gun.add(m);
  }
  // la copie suit le style en cours
  m.traverse(o => {
    const q = SG[o.userData.sg];
    if (q) o.geometry = q.g[STY];
  });
  m.visible = true;
  this.gun.geometry = vide_;
  this.gun.scale.z = 1;
  const k = 1.22,
    r = w.g.R.position,
    l = BASEW[i].L0;
  this.mR = [r.x * k, r.y * k, r.z * k + 0.02];
  this.mL = [l.x * k, l.y * k - 0.02, l.z * k + 0.02];
};
