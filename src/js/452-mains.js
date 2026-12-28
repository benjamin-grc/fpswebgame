/* ---------- les mains du joueur : gants articulés, manches, prises ---------- */
// Une seule paire pour toutes les armes. Chaque main est d'une pièce, pliée par dix-sept os : poignet, avant-bras, trois par doigt.
// Repère : poignet à l'origine, doigts vers -z, paume vers -y. La droite a le pouce du côté -x ; la gauche est son reflet.
// doigts : base x, y, z ; longueur des trois phalanges ; rayon ; écart naturel
const DOIGTS = [
    [-0.0315, 0.001, -0.086, 0.036, 0.0245, 0.0205, 0.0118, 0.07],
    [-0.0105, 0.003, -0.091, 0.04, 0.0275, 0.0215, 0.0121, 0.015],
    [0.0108, 0.002, -0.088, 0.0365, 0.0255, 0.0205, 0.0117, -0.035],
    [0.0305, -0.002, -0.08, 0.029, 0.02, 0.018, 0.0107, -0.1]
  ],
  POUCE = [-0.027, -0.011, -0.026, 0.037, 0.031, 0.026, 0.0139];
const GANT = {
  cuir: C('#6b513c'),
  paume: C('#4a382c'),
  dur: C('#3a3631'),
  liant: C('#8a6b4b'),
  manche: C('#56614b'),
  ourlet: C('#434f3e')
};
// une peau tendue sur des anneaux. a : liste de {c : centre, x, y : demi-axes, k : couleur (haut) ou [haut, bas], o : [[os, poids]…], p : forme, 2 ronde, plus carrée}
class Peau {
  constructor(s) {
    this.s = s; // 1 pour la droite, -1 pour la gauche
    this.P = [];
    this.K = [];
    this.O = [];
    this.Q = [];
  }
  tuyau(a, M, n = 14) {
    // toujours du poignet vers les doigts, pour que la peau regarde dehors
    if (a[0].c[2] < a[a.length - 1].c[2]) a = [...a].reverse();
    const v = V(),
      an = a.map(({c, x, y, k, o, p = 2, pli = 0}) => {
        const l = [];
        for (let i = 0; i < n; i++) {
          const t = (i / n) * PI * 2,
            u = cos(t),
            w = sin(t),
            r = (abs(u) ** p + abs(w) ** p) ** (-1 / p) * (1 + pli * sin(t * 3 + c[2] * 60));
          v.set(c[0] + u * r * x, c[1] + w * r * y, c[2]);
          if (M) v.applyMatrix4(M);
          const h = Array.isArray(k) ? (w < -0.25 ? k[1] : k[0]) : k;
          l.push([v.x * this.s, v.y, v.z, h, o]);
        }
        return l;
      });
    const pt = q => {
        this.P.push(q[0], q[1], q[2]);
        this.K.push(q[3].r, q[3].g, q[3].b);
        const o = q[4];
        this.O.push(o[0][0], o[1] ? o[1][0] : 0, 0, 0);
        this.Q.push(o[0][1], o[1] ? o[1][1] : 0, 0, 0);
      },
      tri = (A, B, D) => (this.s > 0 ? [A, B, D] : [A, D, B]).forEach(pt);
    for (let j = 1; j < an.length; j++)
      for (let i = 0; i < n; i++) {
        const A = an[j - 1][i],
          B = an[j - 1][(i + 1) % n],
          D = an[j][(i + 1) % n],
          E = an[j][i];
        tri(A, D, B);
        tri(A, E, D);
      }
    // les deux bouts, fermés
    for (const [l, f] of [
      [an[0], 1],
      [an[an.length - 1], 0]
    ]) {
      const m = l.reduce((s, q) => [s[0] + q[0] / n, s[1] + q[1] / n, s[2] + q[2] / n, q[3], q[4]], [0, 0, 0]);
      for (let i = 0; i < n; i++) f ? tri(m, l[i], l[(i + 1) % n]) : tri(m, l[(i + 1) % n], l[i]);
    }
  }
  // bosse arrondie : coussinet, articulation renforcée
  bosse([x, y, z], [rx, ry, rz], k, o, M, n = 10) {
    const a = [];
    for (let i = 0; i <= 6; i++) {
      const t = -1 + i / 3,
        r = sqrt(max(0.02, 1 - t * t));
      a.push({c: [x, y, z - t * rz], x: rx * r, y: ry * r, k, o, p: 2.3});
    }
    this.tuyau(a, M, n);
  }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(this.P.length), 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.K, 3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.O, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.Q, 4));
    return plis(g, 62);
  }
}
const mainM = brut(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.82, metalness: 0, envMapIntensity: 0.8}), 'cuir');
// le trait d'encre, qui suit les os
const encreOs = new T.ShaderMaterial({
  side: T.BackSide,
  toneMapped: false,
  uniforms: {ep: encreM.uniforms.ep},
  vertexShader: `uniform float ep;
#include <common>
#include <skinning_pars_vertex>
void main(){
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 p=modelViewMatrix*vec4(transformed,1.);vec3 n=normalMatrix*objectNormal;float l=length(n);if(l>1e-5)p.xyz+=n/l*clamp(-p.z,.12,2.)*ep;gl_Position=projectionMatrix*p;}`,
  fragmentShader: encreM.fragmentShader
});
function faireMain(s) {
  const k = new Peau(s),
    G = GANT,
    W0 = [[0, 1]],
    P = [];
  // os : 0 poignet, 1 avant-bras, puis trois par doigt, le pouce en dernier
  const os = [new T.Bone(), new T.Bone()];
  os[0].add(os[1]);
  os[1].position.set(0, 0, 0.014);
  const chaine = (b, [l1, l2], ry, rx = 0, rz = 0) => {
    const a = new T.Bone(),
      c = new T.Bone(),
      d = new T.Bone();
    a.position.set(b[0] * s, b[1], b[2]);
    a.rotation.set(rx, ry * s, rz * s, 'YXZ');
    a.userData.r0 = a.rotation.clone();
    c.position.z = -l1;
    d.position.z = -l2;
    os[0].add(a);
    a.add(c);
    c.add(d);
    const n = os.length;
    os.push(a, c, d);
    P.push([a, c, d]);
    a.updateMatrix();
    // le repère de la chaîne, vu du poignet, sans le reflet : la peau s'en charge
    const M = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(b[0], b[1], b[2]);
    return [n, M];
  };
  // un doigt : anneaux serrés autour des articulations, qui partagent la peau entre deux os
  const doigt = (n, M, [l1, l2, l3], r, pouce) => {
    const L = l1 + l2 + l3,
      a = [],
      met = (z, q, o, dy = 0) => a.push({c: [0, dy, -z], x: r * q, y: r * q * 0.95, k: [G.cuir, G.paume], o});
    met(-0.016, pouce ? 1.02 : 0.95, [[0, 1]], -0.002);
    met(-0.006, 1.1, [
      [0, 0.6],
      [n, 0.4]
    ]);
    met(0.006, 1.08, [
      [n, 0.85],
      [0, 0.15]
    ]);
    met(l1 * 0.55, 0.99, [[n, 1]]);
    for (const [z, p, q, e] of [
      [l1, n, n + 1, 1.05],
      [l1 + l2, n + 1, n + 2, 0.99]
    ]) {
      met(z - 0.0075, e * 0.98, [
        [p, 0.9],
        [q, 0.1]
      ]);
      met(z, e, [
        [p, 0.5],
        [q, 0.5]
      ]);
      met(z + 0.0075, e * 0.96, [
        [q, 0.9],
        [p, 0.1]
      ]);
    }
    const o = [[n + 2, 1]];
    met(L - r * 0.95, 0.92, o);
    met(L - r * 0.4, 0.8, o);
    met(L - r * 0.08, 0.5, o);
    met(L + r * 0.05, 0.16, o);
    k.tuyau(a, M, 12);
    // plaque sur la première phalange, côté dos
    if (!pouce) k.bosse([0, r * 0.72, -l1 * 0.62], [r * 0.72, r * 0.42, l1 * 0.3], G.dur, [[n, 1]], M);
  };
  for (const [x, y, z, l1, l2, l3, r, e] of DOIGTS) {
    const [n, M] = chaine([x, y, z], [l1, l2], e);
    doigt(n, M, [l1, l2, l3], r);
    // coque dure sur l'articulation
    k.bosse([x, 0.0135, z + 0.004], [0.0112, 0.0072, 0.0125], G.dur, [
      [0, 0.75],
      [n, 0.25]
    ]);
  }
  {
    const [x, y, z, l1, l2, l3, r] = POUCE,
      [n, M] = chaine([x, y, z], [l1, l2], 0.72, -0.12, 0.75);
    doigt(n, M, [l1, l2, l3], r, 1);
    k.bosse([-0.026, -0.0115, -0.032], [0.0185, 0.0155, 0.03], G.paume, [
      [0, 0.6],
      [n, 0.4]
    ]);
  }
  // la paume, du poignet aux articulations
  k.tuyau(
    [
      [0.014, 0.0285, 0.0215, 0],
      [0, 0.031, 0.0215, 0],
      [-0.018, 0.0375, 0.0205, -0.0005],
      [-0.04, 0.0425, 0.0192, -0.001],
      [-0.062, 0.0438, 0.0178, -0.0005],
      [-0.08, 0.0432, 0.0162, 0],
      [-0.092, 0.0405, 0.0138, 0],
      [-0.099, 0.034, 0.009, 0]
    ].map(([z, x, y, dy]) => ({c: [0, dy, z], x, y, k: [G.cuir, G.paume], o: W0, p: 2.5})),
    null,
    20
  );
  k.bosse([0.025, -0.0095, -0.03], [0.0155, 0.0135, 0.031], G.paume, W0);
  // sangle du poignet et sa patte
  k.tuyau(
    [
      [0.024, 0.0315, 0.0255],
      [0.022, 0.0335, 0.0272],
      [0.006, 0.0342, 0.0268],
      [0.004, 0.0322, 0.0252]
    ].map(([z, x, y]) => ({c: [0, 0, z], x, y, k: G.dur, o: W0, p: 2.4})),
    null,
    20
  );
  k.bosse([0.012, 0.0262, 0.013], [0.0125, 0.0032, 0.0085], G.liant, W0);
  // la manche : un ourlet, puis du tissu qui plisse près du poignet
  const B = [[1, 1]],
    ma = [
      [0.02, 0.03, 0.0255, G.ourlet],
      [0.022, 0.0372, 0.0325, G.ourlet],
      [0.036, 0.0385, 0.0338, G.ourlet],
      [0.0375, 0.0365, 0.032, G.manche]
    ];
  for (let i = 1; i <= 22; i++) {
    const t = i / 22,
      z = 0.0375 + t * 0.44,
      p = 1 + 0.042 * sin(i * 2.15) * (1 - t * 0.6);
    ma.push([z, lerp(0.0365, 0.05, t ** 0.7) * p, lerp(0.0325, 0.048, t ** 0.7) * p, G.manche, 0.022 * (1 - t * 0.5)]);
  }
  // le haut du bras : il sort toujours de l'image, même quand la main monte
  ma.push([0.62, 0.056, 0.054, G.manche], [0.86, 0.064, 0.062, G.manche]);
  k.tuyau(
    ma.map(([z, x, y, c, pli]) => ({c: [0, 0, z], x, y, k: c, o: B, pli})),
    null,
    20
  );
  const g = k.geo(),
    grp = new T.Group(),
    sq = new T.Skeleton(os),
    m = new T.SkinnedMesh(g, mainM),
    e = new T.SkinnedMesh(plis(g.clone(), 181), encreOs);
  grp.add(os[0]);
  grp.updateMatrixWorld(true);
  sq.calculateInverses();
  for (const q of [m, e]) {
    q.frustumCulled = false;
    grp.add(q);
    q.bind(sq, new T.Matrix4());
  }
  grp.userData = {os, doigts: P, s};
  return grp;
}
/* les prises : par doigt (index, majeur, annulaire, auriculaire) la flexion des trois articulations et l'écart ; puis le pouce : trois flexions, écart */
const PRISES = {
  ouverte: [
    [0.12, 0.18, 0.12, 0.05],
    [0.1, 0.16, 0.1, 0],
    [0.14, 0.2, 0.12, -0.03],
    [0.2, 0.24, 0.14, -0.08],
    [0, 0.1, 0.1, 0.1]
  ],
  souple: [
    [0.35, 0.45, 0.3, 0],
    [0.42, 0.52, 0.32, 0],
    [0.5, 0.58, 0.35, 0],
    [0.6, 0.62, 0.36, 0],
    [0.1, 0.3, 0.25, 0]
  ],
  // poignée pistolet, index sur la détente
  crosse: [
    [0.5, 0.72, 0.4, 0.06],
    [1.12, 1.32, 0.72, 0],
    [1.16, 1.34, 0.74, 0],
    [1.18, 1.36, 0.76, 0],
    [0.5, 0.5, 0.35, -0.12]
  ],
  // garde-main tenu par-dessous
  garde: [
    [0.62, 0.95, 0.5, 0.03],
    [0.66, 0.98, 0.52, 0],
    [0.72, 1, 0.54, 0],
    [0.8, 1.02, 0.55, 0],
    [0.12, 0.3, 0.2, 0.05]
  ],
  poing: [
    [1.35, 1.5, 0.85, 0],
    [1.38, 1.52, 0.85, 0],
    [1.4, 1.52, 0.85, 0],
    [1.42, 1.52, 0.85, 0],
    [0.62, 0.75, 0.6, -0.1]
  ],
  // un chargeur, serré entre la paume et les doigts
  chargeur: [
    [0.72, 0.92, 0.5, 0.02],
    [0.82, 0.98, 0.52, 0],
    [0.9, 1.02, 0.54, 0],
    [0.98, 1.05, 0.55, 0],
    [0.28, 0.35, 0.25, 0]
  ],
  // un levier ou une glissière, tirés du bout des doigts
  crochet: [
    [0.85, 1.25, 0.75, 0],
    [0.9, 1.28, 0.75, 0],
    [1.05, 1.32, 0.75, 0],
    [1.2, 1.35, 0.75, 0],
    [0.45, 0.45, 0.35, -0.05]
  ],
  // une cartouche, entre le pouce et deux doigts
  pince: [
    [0.7, 0.62, 0.32, 0],
    [0.75, 0.66, 0.34, 0],
    [1.1, 1.15, 0.6, 0],
    [1.25, 1.25, 0.65, 0],
    [0.55, 0.35, 0.3, -0.18]
  ],
  // main d'appui autour de celle qui tient le pistolet
  appui: [
    [0.95, 0.95, 0.5, 0.02],
    [1.0, 0.98, 0.52, 0],
    [1.04, 1, 0.54, 0],
    [1.1, 1.02, 0.55, 0],
    [0.05, 0.25, 0.15, 0.1]
  ]
};
function plierMain(h, p) {
  const {doigts, s} = h.userData;
  for (let i = 0; i < 5; i++) {
    const [a, b, c] = doigts[i],
      q = p[i],
      r = a.userData.r0;
    a.rotation.set(r.x - q[0], r.y + q[3] * s, r.z);
    b.rotation.x = -q[1];
    c.rotation.x = -q[2];
  }
}
const melangePrise = (a, b, t) => (t <= 0 ? a : t >= 1 ? b : a.map((q, i) => q.map((v, j) => lerp(v, b[i][j], t))));
// orientation d'une main : où pointent les doigts, où regarde la paume
const orienter = (() => {
  const m = new T.Matrix4(),
    x = V(),
    y = V(),
    z = V();
  return (d, p) => {
    z.set(...d)
      .normalize()
      .negate();
    y.set(...p).negate();
    x.crossVectors(y, z).normalize();
    y.crossVectors(z, x);
    return new T.Quaternion().setFromRotationMatrix(m.makeBasis(x, y, z));
  };
})();
const MAIN = {D: faireMain(1), G: faireMain(-1)};
rig.add(MAIN.D, MAIN.G);
// le creux de la paume, vu du poignet : c'est lui qu'on pose sur ce qu'on tient
const CREUX = V(0, -0.019, -0.056);
// pose une main : creux de la paume en p, orientation q, dans le repère du corps ; coude : d'où vient le bras
const bras_ = {q: new T.Quaternion(), v: V(), w: V(), h: V(0, 0, 1)};
function poserMain(h, p, q, prise, coude) {
  const {v, w, h: ax} = bras_;
  h.quaternion.copy(q);
  h.position.copy(v.copy(CREUX).applyQuaternion(q).negate()).add(p);
  plierMain(h, prise);
  // l'avant-bras part du poignet vers le coude, sans trop casser l'articulation
  const os = h.userData.os[1];
  w.copy(coude).sub(h.position).applyQuaternion(bras_.q.copy(q).invert()).normalize();
  const a = w.angleTo(ax),
    lim = 1.3;
  if (a > lim) w.lerp(ax, 1 - lim / a).normalize();
  os.quaternion.setFromUnitVectors(ax, w);
}
