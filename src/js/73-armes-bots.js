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
  // au butin, les armes trouvées sont nues ; ailleurs (menu, stand) elles ont leur optique d'origine
  const nue = jeu && jeu.butin,
    // un ami montre le skin de son arme
    hab = this.net && this.net.hab && skinsDe(i)[this.net.hab[i] - 1],
    k_ = (nue ? '' : 'o') + i + (hab ? hab.id : '');
  let m = this.arsen[k_];
  if (!m) {
    m = this.arsen[k_] = hab ? armePeinte(i, hab.id) : gM[i].clone();
    if (!nue) garnir(m, i, ORIG[i], 0, enBloc);
    m.scale.setScalar(1.22);
    m.position.set(0.09, 0.36, -0.1);
    if (i === FIST) {
      // dans le poing droit, lame en avant ; une griffe, lame en bas
      m.scale.setScalar(1.3);
      m.position.set(0.23, 0.375, -0.375);
      m.rotation.set(...(hab && hab.inv ? [-1.1, 0.2, PI] : [0.5, 0.25, 0]), 'YXZ');
    }
    this.gun.add(m);
    this.porteurs = null;
  }
  m.visible = true;
  this.gun.geometry = vide_;
  this.gun.scale.z = 1;
  if (i === FIST) {
    this.mR = [0.14, -0.02, -0.22];
    this.mL = [-0.13, 0, -0.2];
    return;
  }
  const k = 1.22,
    r = w.g.R.position,
    l = BASEW[i].L0;
  this.mR = [r.x * k, r.y * k, r.z * k + 0.02];
  this.mL = [l.x * k, l.y * k - 0.02, l.z * k + 0.02];
};
