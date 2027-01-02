/* ---------- tenue des soldats : gants, ceinturon, foulard, bottes et chapeau ---------- */
// repère du squelette au repos : x vers la gauche du personnage, z vers le haut, -y vers l'avant
const CORPS = {};
function corps(i, sk) {
  i %= VTC.length;
  if (CORPS[i]) return CORPS[i];
  const B = n => sk.bones.findIndex(b => b.name === n),
    P = [],
    N = [],
    K = [],
    I = [],
    W = [];
  // lie : numéro de l'os, ou [os, os, part du second]
  const put = (g, lie, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    g = g.index ? g.toNonIndexed() : g;
    _o.position.set(x, y, z);
    _o.rotation.set(rx, ry, rz);
    _o.scale.set(sx, sy, sz);
    _o.updateMatrix();
    g.applyMatrix4(_o.matrix);
    const p = g.attributes.position,
      n = g.attributes.normal;
    for (let k = 0; k < p.count; k++) {
      const a = p.getX(k),
        b = p.getY(k),
        d = p.getZ(k);
      P.push(a, b, d);
      N.push(n.getX(k), n.getY(k), n.getZ(k));
      K.push(c.r, c.g, c.b);
      const l = Array.isArray(lie) ? lie : [lie, 0, 0];
      I.push(l[0], l[1], 0, 0);
      W.push(1 - l[2], l[2], 0, 0);
    }
  };
  const bx3 = (w, d, h) => new T.BoxGeometry(w, d, h),
    sp = (r, a = 22, b = 16) => new T.SphereGeometry(r, a, b),
    Ce = B('Chest'),
    Hi = B('Hips');
  {
    const CU = C('#3f2f23'),
      GA = C(['#5a4331', '#3c414c', '#66492f', '#4a5038', '#4f3d30', '#66523a'][i]),
      CR = C(['#4b4a3c', '#33383f', '#4a3f34', '#464334', '#3a3f4a', '#3b3842'][i]),
      FO = C(['#8a4438', '#8b7a4c', '#a89f8b', '#6f6a4a', '#5b7480', '#7c6a86'][i]);
    for (const s of [-1, 1]) {
      const S_ = s > 0 ? 'L' : 'R',
        la = B('LowerArm' + S_),
        wr = B('Wrist' + S_),
        ll = B('LowerLeg' + S_),
        ul3 = B('UpperLeg' + S_);
      put(sp(0.056, 18, 14), wr, GA, s * 0.715, -0.07, 0.546, 0, 0, 0, 1.15, 1, 1.05);
      put(sp(0.023, 12, 10), wr, GA, s * 0.69, -0.122, 0.56, 0, 0, 0, 1.3, 1, 1);
      put(new T.CylinderGeometry(0.062, 0.05, 0.085, 16), la, GA, s * 0.635, -0.062, 0.546, 0, 0, (s * PI) / 2);
      put(new T.TorusGeometry(0.058, 0.013, 8, 18), la, CR, s * 0.592, -0.062, 0.546, 0, PI / 2, 0);
      put(new T.TorusGeometry(0.082, 0.02, 8, 18), ll, CR, s * 0.128, -0.052, -0.7, 0, 0, 0, 1, 1.05, 1);
      put(new T.SphereGeometry(0.066, 14, 10), [ul3, ll, 0.55], CU, s * 0.128, -0.098, -0.45, 0, 0, 0, 1, 0.72, 1.1);
    }
    const ce = new T.CylinderGeometry(0.186, 0.19, 0.062, 22, 1);
    ce.rotateX(PI / 2);
    put(ce, Hi, CU, 0, -0.04, 0.045, 0, 0, 0, 1, 0.68, 1);
    put(bx3(0.07, 0.03, 0.058), Hi, C('#a88a4c'), 0, -0.172, 0.045);
    for (const s of [-1, 1]) put(bx3(0.075, 0.055, 0.085), Hi, GA, s * 0.125, -0.135, 0.03, 0, 0, s * 0.35);
    if (i !== 1 && i !== 4) put(new T.TorusGeometry(0.082, 0.036, 10, 22), Ce, FO, 0, -0.03, 0.672, 0.14, 0, 0, 1.05, 1.1, 1);
    if (i === 0 || i === 3) put(new T.ConeGeometry(0.085, 0.15, 4), Ce, FO, 0, -0.15, 0.61, -PI / 2 - 0.2, 0, 0, 1, 0.45, 1);
  }
  const g = new T.BufferGeometry();
  for (const [n, a, k] of [
    ['position', P, 3],
    ['normal', N, 3],
    ['color', K, 3],
    ['skinWeight', W, 4]
  ])
    g.setAttribute(n, new T.Float32BufferAttribute(a, k));
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(I, 4));
  return (CORPS[i] = g);
}
// les chapeaux, à la taille de la tête
const COIF = (() => {
  const mk = f => {
      const k = new Mk();
      f((g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => k.add(g, 'x', x, y, z, rx, ry, rz, C(c)));
      return k.geo(k.m.get('x'));
    },
    dome = (r, t, sy = 1) => {
      const g = new T.SphereGeometry(r, 24, 12, 0, PI * 2, 0, PI * t);
      g.scale(1, sy, 1);
      return g;
    },
    an = (r, e, sy = 1) => {
      const g = new T.TorusGeometry(r, e, 8, 28);
      g.rotateX(PI / 2);
      g.scale(1, sy, 1);
      return g;
    },
    cyl = (a, b, h) => new T.CylinderGeometry(a, b, h, 26),
    bord = (r1, r2, h) => {
      const g = new T.CylinderGeometry(r1, r2, h, 28);
      return g;
    };
  return [
    a => {
      a(dome(0.19, 0.38), '#66704f', 0, 0.73);
      a(an(0.174, 0.011), '#4a5239', 0, 0.8);
      a(an(0.18, 0.006), '#3a3f2d', 0, 0.838);
    }, // casque
    a => {
      a(bord(0.2, 0.275, 0.035), '#8a7d58', 0, 0.797);
      a(dome(0.168, 0.5, 0.74), '#948761', 0, 0.805);
      a(an(0.167, 0.011, 1.6), '#5d5439', 0, 0.83);
    }, // chapeau de brousse
    a => {
      a(dome(0.18, 0.42, 0.92), '#45525f', 0, 0.748);
      a(an(0.171, 0.009), '#353f49', 0, 0.8);
      const v = new T.CylinderGeometry(0.135, 0.15, 0.016, 24, 1, false, PI / 2, PI);
      v.scale(1, 1, 1.05);
      a(v, '#353f49', 0, 0.8, -0.125, 0.13);
      a(new T.SphereGeometry(0.013, 10, 8), '#353f49', 0, 0.915);
    }, // casquette
    a => {
      a(dome(0.187, 0.44, 1.06), '#7c4a3e', 0, 0.735);
      a(an(0.171, 0.022, 1.7), '#68392f', 0, 0.812);
    }, // bonnet
    a => {
      const g = new T.SphereGeometry(0.202, 26, 14);
      g.scale(1, 0.32, 1);
      a(g, '#3e434d', 0.03, 0.842, 0.012, 0, 0, -0.13);
      a(an(0.16, 0.014), '#2c3038', 0, 0.803);
      a(new T.BoxGeometry(0.03, 0.036, 0.012), '#a88a4c', -0.075, 0.835, -0.148, 0, -0.42);
    }, // béret
    a => {
      a(dome(0.19, 0.38), '#7a7056', 0, 0.73);
      a(an(0.174, 0.012), '#575039', 0, 0.8);
      a(an(0.184, 0.013, 1.5), '#3b3a35', 0, 0.835);
      for (const s of [-1, 1])
        (a(new T.CylinderGeometry(0.038, 0.04, 0.03, 16), '#2f3236', s * 0.045, 0.842, -0.185, PI / 2 - 0.25, 0, 0),
          a(new T.CylinderGeometry(0.029, 0.029, 0.034, 16), '#9fb0b5', s * 0.045, 0.843, -0.187, PI / 2 - 0.25, 0, 0));
    }, // casque et lunettes
    a => {
      a(bord(0.262, 0.27, 0.016), '#69513a', 0, 0.8);
      a(cyl(0.128, 0.163, 0.135), '#735a41', 0, 0.868);
      a(an(0.158, 0.012, 1.5), '#3d3026', 0, 0.822);
      a(dome(0.128, 0.5, 0.3), '#735a41', 0, 0.934);
    }, // feutre
    a => {
      a(dome(0.186, 0.4), '#6f4038', 0, 0.737);
      a(an(0.172, 0.012, 1.5), '#5a322c', 0, 0.802);
      a(new T.SphereGeometry(0.026, 12, 8), '#5a322c', 0, 0.81, 0.18);
      for (const s of [-1, 1]) a(new T.ConeGeometry(0.026, 0.12, 4), '#6f4038', s * 0.03, 0.76, 0.2, -0.25, 0, s * 0.3);
    } // bandana
  ].map(mk);
})();
let CHAC = null;
function chac(i) {
  CHAC =
    CHAC ||
    COIF.map(g => {
      const q = g.clone(),
        p = q.attributes.position;
      for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) * 0.82, 0.777 + (p.getY(k) - 0.8) * 0.88, p.getZ(k) * 0.87);
      return plis(q, 50);
    });
  return CHAC[i % 8];
}
const chairM = brut(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.85, envMapIntensity: 0.5}));
// le modèle a une grosse tête, de grosses mains et de gros pieds : on les ramène à des proportions plus justes
const PROP = {Head: 0.79, WristL: 0.82, WristR: 0.82, FootL: 0.88, FootR: 0.88};
// tout ce que porte un soldat est cousu à sa peau : un seul objet à dessiner, partagé par ceux qui ont la même tenue
const TENUES = [];
function tenue(i, o, rigides, vendeur, eq) {
  i %= VTC.length;
  const c = i + VTC.length * (eq === undefined ? (vendeur ? 1 : 0) : 2 + eq);
  if (TENUES[c]) return TENUES[c];
  const l = [eq === undefined ? o.geometry : habit(peau_(), i, eq), corps(i, o.skeleton)],
    noms = {position: 3, normal: 3, color: 3, skinIndex: 4, skinWeight: 4},
    n3 = new T.Matrix3();
  for (const q of rigides) {
    // un objet fixé à un os revient à un morceau de peau lié à ce seul os
    q.updateMatrix();
    const k = o.skeleton.bones.indexOf(q.os || q.parent),
      m = new T.Matrix4().copy(o.bindMatrix).invert().multiply(o.skeleton.boneInverses[k].clone().invert()).multiply(q.matrix),
      g = q.geometry.clone().applyMatrix4(m),
      n = g.attributes.position.count;
    n3.getNormalMatrix(m);
    g.setAttribute(
      'skinIndex',
      new T.BufferAttribute(
        new Uint16Array(n * 4).fill(0).map((_, j) => (j % 4 ? 0 : k)),
        4
      )
    );
    g.setAttribute(
      'skinWeight',
      new T.BufferAttribute(
        new Float32Array(n * 4).map((_, j) => (j % 4 ? 0 : 1)),
        4
      )
    );
    l.push(g);
  }
  const g = new T.BufferGeometry(),
    total = l.reduce((s, q) => s + q.attributes.position.count, 0);
  for (const nom in noms) {
    const t = noms[nom],
      v = nom === 'skinIndex' ? new Uint16Array(total * t) : new Float32Array(total * t);
    let p = 0;
    for (const q of l) {
      const {array: s, itemSize, normalized} = q.attributes[nom],
        // le modèle range ses valeurs sur un ou deux octets : 0 à 255, ou -32767 à 32767
        k = normalized ? 1 / {Uint8Array: 255, Int8Array: 127, Uint16Array: 65535, Int16Array: 32767}[s.constructor.name] : 1;
      for (let j = 0; j < s.length; j += itemSize) for (let m = 0; m < t; m++) v[p++] = s[j + m] * k;
    }
    g.setAttribute(nom, new T.BufferAttribute(v, t));
  }
  souder(g);
  // de quoi savoir si on le voit, dans toutes ses poses, même à terre
  g.boundingSphere = new T.Sphere(V(0, 0, 0), 2.6);
  return (TENUES[c] = g);
}
Bot.prototype.habille = function () {
  for (const k in PROP) this.bn[k].scale.multiplyScalar(PROP[k]);
  let o = null;
  this.mdl.traverse(q => {
    if (q.isSkinnedMesh) o = o || q;
  });
  // le marchand (795-marchand.js) a un tablier et un chapeau de paille
  if (this.vendeur) this.vest.geometry = this.vendeur.tablier;
  const cousue = (o.geometry = tenue(this.vi, o, [this.vest, this.yeux], !!this.vendeur));
  o.material = chairM;
  o.frustumCulled = true;
  o.customDepthMaterial = OMBRE_PEAU;
  aDistance(o, 0.034, 24);
  // de quoi recoudre la même tenue aux couleurs d'une équipe
  this.cousu = {o, l: [this.vest, this.yeux], g: cousue};
  for (const q of this.cousu.l) {
    q.os = q.parent;
    q.parent.remove(q);
  }
  this.vest = this.yeux = null;
  this.hel.geometry = this.vendeur ? this.vendeur.chapeau : chac(this.vi * 5 + 3);
};
// le corps du modèle d'origine, avant qu'on l'habille
const peau_ = () => {
  let g = null;
  SV.scene.traverse(o => {
    if (o.isSkinnedMesh) g = g || o.geometry;
  });
  return g;
};
// la même forme, d'une seule teinte : les ombres et les détails de ses couleurs restent
const teindre = (g, t) => {
  const q = g.clone(),
    c = q.attributes.color,
    b = C(t);
  let m = 0;
  const l = i => 0.3 * c.getX(i) + 0.59 * c.getY(i) + 0.11 * c.getZ(i);
  for (let i = 0; i < c.count; i++) m = max(m, l(i));
  for (let i = 0; i < c.count; i++) {
    const k = lerp(0.45, 1.1, sqrt(l(i) / m));
    c.setXYZ(i, b.r * k, b.g * k, b.b * k);
  }
  return q;
};
const COIFFES = [];
// eq : 0 ou 1, les couleurs d'une équipe ; rien : sa tenue à lui
Bot.prototype.livree = function (eq) {
  if (!this.cousu || this.livre === eq) return;
  this.livre = eq;
  const {o, l, g} = this.cousu,
    k = (this.vi * 5 + 3) % 8;
  if (eq === undefined) {
    o.geometry = g;
    this.hel.geometry = chac(k);
    return;
  }
  const n = this.vi % VTC.length;
  if (!TENUES[n + VTC.length * (2 + eq)]) {
    const [v, y] = l,
      u = v.geometry;
    v.geometry = teindre(u, LIVREE[eq][2]);
    tenue(n, o, [v, y], false, eq);
    v.geometry = u;
  }
  o.geometry = TENUES[n + VTC.length * (2 + eq)];
  this.hel.geometry = COIFFES[k + 8 * eq] || (COIFFES[k + 8 * eq] = teindre(chac(k), LIVREE[eq][3]));
};
const dress0 = Bot.prototype.dress;
Bot.prototype.dress = function (i) {
  this.vi = i;
  dress0.call(this, i);
  this.habille();
};
