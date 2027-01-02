/* ---------- les skins : une arme repeinte d'un motif (446-motifs.js) ---------- */
// les pièces qui reçoivent le motif ; le reste prend les deux teintes qui vont avec, et l'acier reste de l'acier
const PEINT = ['gm', 'tn', 'w', 'o', 'g', 'gv', 'sa', 'nk', 'b', 'mg'],
  // leur carcasse est tout en acier : sans elle, il ne resterait que la poignée
  ACIER = [2, 9, 10, 16],
  // et celles-ci, tout en plastique
  COQUE = [11, 12, 15];
const noir_ = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
noir_.needsUpdate = true;
const etoffes_ = {};
// les matières d'un motif, faites à la première demande. fondu : pour une arme d'un seul tenant, dans les mains des autres
function etoffe(id, fondu) {
  const k = id + (fondu ? 'f' : '');
  if (etoffes_[k]) return etoffes_[k];
  const m = MOTIF[id],
    h = m.h || {c: '#000000', t: 0, p: [1, 0, 0]},
    toile_ = (quoi, srgb) => {
      const t = new T.CanvasTexture(peindre(id, m.r ? 512 : 256, quoi));
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = 8;
      if (srgb) t.encoding = T.sRGBEncoding;
      return t;
    },
    autre = etoffes_[id] || etoffes_[id + 'f'],
    u = autre
      ? autre.u
      : {
          mo: {value: toile_('d', 1)},
          mq: {value: m.l ? toile_('l') : noir_},
          // côté du carreau, part de sa couleur dans la lueur, reflet qui passe, force
          hk: {value: new T.Vector4(1 / m.e, h.t, h.b || 0, h.v || 1.6)},
          lc: {value: C(h.c)},
          an: {value: V(...h.p)},
          fl: {value: new T.Vector2(...(h.f || [0, 0]))},
          tt: gU
        },
    q = {roughness: m.f[0], metalness: m.f[1], envMapIntensity: m.f[1] > 0.5 || m.l ? 2.4 : 1.1};
  return (etoffes_[k] = {
    u,
    peint: brut(new T.MeshStandardMaterial(fondu ? {...q, vertexColors: true} : {...q, color: '#ffffff'}), 'peint', u),
    dk: S(m.t[0], 0.55, 0.3, 'metal'),
    py: S(m.t[1], 0.72, 0.03, 'poly')
  });
}
// la matière d'une pièce : ro, sa sorte ; i : l'arme ; h : le motif, ou rien pour son apparence d'origine
const aPeindre = (ro, i) => PEINT.includes(ro) || (ro === 's' && ACIER.includes(i)) || (ro === 'py' && COQUE.includes(i)),
  matiereDe = (ro, i, h) => (h && (aPeindre(ro, i) ? h.peint : h[ro])) || teinte(MATS[ro] || AM[ro], i);
function peindreArme(g, i, id) {
  const h = id ? etoffe(id) : null;
  g.traverse(o => {
    if (o.isMesh && o.userData.ro) o.material = matiereDe(o.userData.ro, i, h);
  });
}
// le skin d'une arme : un motif, ou pour le couteau, un autre couteau
const skinsDe = i => (i === FIST ? LAMES : MOTIFS),
  skin_ = id => MOTIF[id] || LAME[id],
  // la couleur qui va avec, pour les confettis
  teinteSkin = id => (LAME[id] ? LAME[id].c[0] : MOTIF[id].t[1]);
// une arme entière avec son skin, pour la montrer
function modele(i, id) {
  if (i === FIST) return couteau(id).clone();
  const m = W[i].mod.clone();
  if (id) peindreArme(m, i, id);
  return m;
}
// repeint l'arme tenue en main, ou change le couteau
function vetir(i, id) {
  const w = W[i];
  if (!w || (w.hab || '') === (id || '')) return;
  w.hab = id || '';
  if (w.melee) {
    const l = w.g.lame,
      m = couteau(id).clone();
    for (const o of [...l.children]) l.remove(o);
    encrer(m);
    l.add(m);
    w.g.inv = !!(id && LAME[id].inv);
    return;
  }
  peindreArme(w.g, i, id);
}
// l'arme d'un autre joueur : deux morceaux, ce qui est peint et le reste
const fondus_ = {};
function armePeinte(i, id) {
  const k = i + id;
  if (i === FIST && !fondus_[k]) fondus_[k] = fondre(couteau(id), bm);
  if (!fondus_[k]) {
    const h = etoffe(id, 1),
      m = W[i].mod.clone(),
      vif = {color: new T.Color(9, 9, 9)};
    m.traverse(o => {
      if (!o.isMesh || !o.userData.ro) return;
      const q = matiereDe(o.userData.ro, i, h);
      o.material = q === h.peint ? vif : q;
    });
    fondus_[k] = fondre(m, h.peint);
  }
  return fondus_[k].clone();
}
