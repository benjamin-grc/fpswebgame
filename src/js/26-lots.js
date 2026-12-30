/* ---------- grandes quantités : ne dessiner que ce qui se voit, et simplement ce qui est loin ---------- */
// un lot : des centaines d'objets identiques, répartis entre plusieurs modèles selon leur distance.
// niveaux : [{geo, max : distance où l'on passe au suivant (rien après le dernier), ombre}] ; liste : [x, y, z, sx, sy, sz, rotation, couleur]
const LOTS = [];
class Lot {
  constructor(carte, matiere, niveaux, liste) {
    this.carte = carte;
    this.x = this.z = 1e9;
    this.objets = liste.map(([x, y, z, sx, sy, sz, yaw, c]) => {
      _o.position.set(x, y, z);
      _o.rotation.set(0, yaw, 0);
      _o.scale.set(sx, sy, sz);
      _o.updateMatrix();
      return {x, z, m: _o.matrix.clone(), c, n: niveaux.length - 1};
    });
    this.niveaux = niveaux.map(({geo, max = Infinity, ombre = true}) => {
      const im = new T.InstancedMesh(geo, matiere, liste.length);
      if (liste[0] && liste[0][7]) im.setColorAt(0, liste[0][7]);
      im.castShadow = ombre;
      im.receiveShadow = true;
      im.frustumCulled = im.matrixAutoUpdate = false;
      carte.g.add(im);
      return {im, max};
    });
    LOTS.push(this);
  }
  // refait la répartition quand la caméra a bougé de deux mètres
  trie(x, z) {
    if (hypot(x - this.x, z - this.z) < 2) return;
    this.x = x;
    this.z = z;
    for (const n of this.niveaux) n.im.count = 0;
    for (const o of this.objets) {
      const d = hypot(o.x - x, o.z - z);
      let k = 0;
      // deux mètres de marge avant de revenir au modèle précédent : rien ne clignote sur la limite
      while (k < this.niveaux.length - 1 && d > this.niveaux[k].max + (o.n > k ? -2 : 0)) k++;
      o.n = k;
      if (d > this.niveaux[k].max) continue;
      const im = this.niveaux[k].im;
      im.setMatrixAt(im.count, o.m);
      if (o.c) im.setColorAt(im.count, o.c);
      im.count++;
    }
    for (const {im} of this.niveaux) {
      im.visible = im.count > 0;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
  }
}
// découpe une grande surface en carrés : ceux qui sont hors du champ de vision ne sont plus dessinés
function decoupe(geo, cote, garder = () => true) {
  const A = geo.attributes,
    ix = geo.index.array,
    p = A.position.array,
    tas = new Map(),
    sortie = [];
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i],
      b = ix[i + 1],
      c = ix[i + 2];
    if (!garder(a, b, c)) continue;
    const cle = floor((p[a * 3] + p[b * 3] + p[c * 3]) / 3 / cote) * 1000 + floor((p[a * 3 + 2] + p[b * 3 + 2] + p[c * 3 + 2]) / 3 / cote);
    tas.has(cle) ? tas.get(cle).push(a, b, c) : tas.set(cle, [a, b, c]);
  }
  const place = new Int32Array(A.position.count);
  for (const l of tas.values()) {
    place.fill(-1);
    const g = new T.BufferGeometry(),
      idx = new Uint16Array(l.length),
      gardes = [];
    l.forEach((v, i) => {
      if (place[v] < 0) {
        place[v] = gardes.length;
        gardes.push(v);
      }
      idx[i] = place[v];
    });
    for (const n in A) {
      if (n === 'uv') continue;
      const s = A[n].itemSize,
        o = new Float32Array(gardes.length * s);
      gardes.forEach((v, i) => {
        for (let k = 0; k < s; k++) o[i * s + k] = A[n].array[v * s + k];
      });
      g.setAttribute(n, new T.BufferAttribute(o, s));
    }
    g.setIndex(new T.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    sortie.push(g);
  }
  return sortie;
}
// la boule qui contient tous les objets d'un lot : three.js ne la calcule pas et dessinerait le lot même dans notre dos
const _m4 = new T.Matrix4();
function etendue(im) {
  const g = im.geometry,
    boite = new T.Box3(),
    un = new T.Box3();
  if (!g.boundingBox) g.computeBoundingBox();
  for (let i = 0; i < im.count; i++) {
    im.getMatrixAt(i, _m4);
    boite.union(un.copy(g.boundingBox).applyMatrix4(_m4));
  }
  g.boundingSphere = boite.getBoundingSphere(new T.Sphere());
  im.frustumCulled = true;
  im.matrixAutoUpdate = false;
}
// range des objets instanciés par carrés ; chaque paquet connaît sa vraie étendue et disparaît hors champ
function paquets(liste, cote, geo, matiere, poser) {
  const tas = new Map(),
    sortie = [];
  for (const o of liste) {
    const [x, , z] = o,
      cle = floor(x / cote) * 1000 + floor(z / cote);
    tas.has(cle) ? tas.get(cle).push(o) : tas.set(cle, [o]);
  }
  for (const l of tas.values()) {
    const g = new T.BufferGeometry();
    g.setIndex(geo.index);
    for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]);
    const im = new T.InstancedMesh(g, matiere, l.length);
    l.forEach((o, i) => poser(im, o, i));
    etendue(im);
    im.castShadow = im.receiveShadow = true;
    sortie.push(im);
  }
  return sortie;
}
// tapis d'herbe ou de blé : des carrés identiques posés autour de la caméra, seulement là où il en pousse et là où l'on regarde
const TAPIS = [],
  champ_ = new T.Frustum(),
  mvp_ = new T.Matrix4(),
  boule_ = new T.Sphere();
class Tapis {
  // rayon : portée ; cote : taille d'un carré ; max : touffes par carré ; haut : leur hauteur
  // pousse(x, z, cote) : hauteur du sol si quelque chose pousse dans ce carré, sinon null
  constructor(carte, {rayon, cote, max, geo, matiere, alea, pousse, haut}) {
    Object.assign(this, {carte, rayon, cote, haut, pousse, sait: new Map(), carres: []});
    const m = new T.InstancedBufferAttribute(new Float32Array(max * 16), 16),
      n = Math.ceil((2 * rayon) / cote) + 1;
    for (let i = 0; i < max; i++) {
      _o.position.set(alea() * cote, 0, alea() * cote);
      _o.rotation.set(0, alea() * 6.28, 0);
      _o.scale.set(1, 0.86 + alea() * 0.28, 1);
      _o.updateMatrix();
      _o.matrix.toArray(m.array, i * 16);
    }
    for (let i = 0; i < n * n; i++) {
      const im = new T.InstancedMesh(geo, matiere, 0);
      im.instanceMatrix = m;
      im.frustumCulled = false;
      im.receiveShadow = true;
      carte.g.add(im);
      this.carres.push(im);
    }
    TAPIS.push(this);
  }
  set densite(d) {
    for (const c of this.carres) c.count = min(c.instanceMatrix.count, Math.round(d * this.cote * this.cote));
  }
  etale(x, y, z) {
    const {cote: c, rayon: r} = this;
    let k = 0;
    for (let i = floor((x - r) / c); i <= (x + r) / c; i++)
      for (let j = floor((z - r) / c); j <= (z + r) / c; j++) {
        const X = i * c,
          Z = j * c,
          cle = i * 1000 + j;
        if (hypot(max(X - x, 0, x - X - c), max(Z - z, 0, z - Z - c)) > r) continue;
        if (!this.sait.has(cle)) this.sait.set(cle, this.pousse(X, Z, c));
        const h = this.sait.get(cle);
        if (h === null) continue;
        boule_.center.set(X + c / 2, h + this.haut / 2, Z + c / 2);
        boule_.radius = c * 0.71 + this.haut + 0.6;
        if (!champ_.intersectsSphere(boule_) || k >= this.carres.length) continue;
        const im = this.carres[k++];
        im.visible = true;
        im.position.set(X, 0, Z);
      }
    while (k < this.carres.length) this.carres[k++].visible = false;
  }
}
// l'ombre des petites choses ne se voit que de près : au loin, elles n'en projettent plus.
// o.porteurs est à remettre à null quand on accroche autre chose à l'objet
function ombreDe(o, on) {
  if (o.ombre_ === on && o.porteurs) return;
  o.ombre_ = on;
  if (!o.porteurs) {
    o.porteurs = [];
    o.g.traverse(q => {
      if (q.castShadow) q.userData.ombre = true;
      if (q.userData.ombre) o.porteurs.push(q);
    });
  }
  for (const q of o.porteurs) q.castShadow = on;
}
// à appeler juste avant de dessiner, une fois la caméra en place
function trierDecor() {
  cam.updateMatrixWorld();
  champ_.setFromProjectionMatrix(mvp_.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  const p = cam.position;
  if (cur.U) cur.U.cm.value.copy(p);
  for (const l of LOTS) if (l.carte === cur) l.trie(p.x, p.z);
  for (const t of TAPIS) if (t.carte === cur) t.etale(p.x, p.y, p.z);
  // un soldat hors champ n'est pas dessiné ; cinq mètres de marge pour son ombre
  boule_.radius = 5;
  for (const b of bots) {
    boule_.center.copy(b.g.position).y += 1;
    b.b.visible = champ_.intersectsSphere(boule_);
    ombreDe(b, hypot(b.g.position.x - p.x, b.g.position.z - p.z) < 55);
  }
}
