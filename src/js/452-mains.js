/* ---------- les mains du joueur : mitaines articulées, doigts nus, manches, prises ---------- */
// Une seule paire pour toutes les armes. Chaque main est d'une pièce, pliée par dix-sept os : poignet, avant-bras, trois par doigt.
// Repère : poignet à l'origine, doigts vers -z, paume vers -y. La droite a le pouce du côté -x ; la gauche est son reflet, avec une montre.
// doigts : base x, y, z ; longueur des trois phalanges ; rayon ; écart naturel
const DOIGTS = [
    [-0.0312, 0.0005, -0.086, 0.037, 0.0255, 0.0215, 0.0105, 0.07],
    [-0.0104, 0.003, -0.091, 0.041, 0.0285, 0.0225, 0.0108, 0.015],
    [0.0105, 0.002, -0.088, 0.0375, 0.0265, 0.0215, 0.0104, -0.035],
    [0.03, -0.0025, -0.08, 0.03, 0.021, 0.019, 0.0093, -0.1]
  ],
  POUCE = [-0.027, -0.011, -0.026, 0.038, 0.032, 0.0265, 0.0122];
// couleur et matière : m, 0 toile, 0,5 cuir, 1 peau
const matG = (c, m) => Object.assign(C(c), {m});
const GANT = {
  toile: matG('#7c7156', 0),
  cuir: matG('#4b3b2e', 0.5),
  dur: matG('#33363c', 0.5),
  ourlet: matG('#2b2d32', 0.5),
  couture: matG('#a8966c', 0),
  patte: matG('#a9793a', 0),
  peau: matG('#bd8a66', 1),
  creux: matG('#a87253', 1),
  pli: matG('#8f5f44', 1),
  ongle: matG('#cfa387', 1),
  manche: matG('#4f5a4a', 0),
  revers: matG('#434d41', 0),
  bracelet: matG('#3a2b22', 0.5),
  boitier: matG('#6d6a62', 0.5),
  cadran: matG('#e3d9bf', 0.5),
  aiguille: matG('#1d1f24', 0.5)
};
// une peau tendue sur des anneaux. a : liste de {c : centre, x, y : demi-axes, k : couleur, ou [dos, paume], ou une fonction du sinus et du cosinus,
// o : [[os, poids]…], p : forme, 2 ronde, plus carrée}. La couleur d'un anneau va jusqu'au suivant, et s'arrête net
class Peau {
  constructor(s) {
    this.s = s; // 1 pour la droite, -1 pour la gauche
    this.P = [];
    this.K = [];
    this.O = [];
    this.Q = [];
    this.M = [];
    this.E = []; // ce que le trait d'encre contourne : les volumes, pas les coutures ni les ongles
    this.net = 1;
  }
  tuyau(a, M, n = 14) {
    // toujours du poignet vers les doigts, pour que la peau regarde dehors
    if (a[0].c[2] < a[a.length - 1].c[2]) a = [...a].reverse();
    const v = V(),
      an = a.map(({c, x, y, o, p = 2, pli = 0}) => {
        const l = [];
        for (let i = 0; i < n; i++) {
          const t = (i / n) * PI * 2,
            u = cos(t),
            w = sin(t),
            r = (abs(u) ** p + abs(w) ** p) ** (-1 / p) * (1 + pli * sin(t * 3 + c[2] * 60));
          v.set(c[0] + u * r * x, c[1] + w * r * y, c[2]);
          if (M) v.applyMatrix4(M);
          l.push([v.x * this.s, v.y, v.z, o]);
        }
        return l;
      });
    const teint = (k, i) => {
        const t = ((i + 0.5) / n) * PI * 2;
        return typeof k === 'function' ? k(sin(t), cos(t)) : Array.isArray(k) ? k[sin(t) < -0.25 ? 1 : 0] : k;
      },
      pt = (q, k) => {
        this.P.push(q[0], q[1], q[2]);
        this.K.push(k.r, k.g, k.b);
        this.M.push(k.m);
        this.E.push(this.net);
        const o = q[3];
        this.O.push(o[0][0], o[1] ? o[1][0] : 0, 0, 0);
        this.Q.push(o[0][1], o[1] ? o[1][1] : 0, 0, 0);
      },
      tri = (A, B, D, k) => (this.s > 0 ? [A, B, D] : [A, D, B]).forEach(q => pt(q, k));
    for (let j = 1; j < an.length; j++)
      for (let i = 0; i < n; i++) {
        const A = an[j - 1][i],
          B = an[j - 1][(i + 1) % n],
          D = an[j][(i + 1) % n],
          E = an[j][i],
          k = teint(a[j - 1].k, i);
        tri(A, D, B, k);
        tri(A, E, D, k);
      }
    // les deux bouts, fermés
    for (const [l, k, f] of [
      [an[0], a[0].k, 1],
      [an[an.length - 1], a[a.length - 1].k, 0]
    ]) {
      const m = l.reduce((s, q) => [s[0] + q[0] / n, s[1] + q[1] / n, s[2] + q[2] / n, q[3]], [0, 0, 0]);
      for (let i = 0; i < n; i++) f ? tri(m, l[i], l[(i + 1) % n], teint(k, i)) : tri(m, l[(i + 1) % n], l[i], teint(k, i));
    }
  }
  // bosse arrondie : coussinet, articulation renforcée
  bosse([x, y, z], [rx, ry, rz], k, o, M, n = 10, p = 2.3) {
    const a = [];
    for (let i = 0; i <= 6; i++) {
      const t = -1 + i / 3,
        r = (1 - abs(t) ** p + 0.02) ** (1 / p);
      a.push({c: [x, y, z - t * rz], x: rx * r, y: ry * r, k, o, p});
    }
    this.tuyau(a, M, n);
  }
  // un fil posé sur la peau : couture, nervure ; l : ses points, du poignet vers les doigts
  fil(l, r, k, o, M, n = 5) {
    const q = [[...l[0]], ...l, [...l[l.length - 1]]];
    this.net = 0;
    this.tuyau(
      q.map(([x, y, z], i) => {
        const b = i === 0 || i === q.length - 1;
        return {c: [x, y, z + (i ? (b ? -r * 0.6 : 0) : r * 0.6)], x: b ? r * 0.3 : r, y: b ? r * 0.3 : r, k, o};
      }),
      M,
      n
    );
    this.net = 1;
  }
  geo(encre) {
    const g = new T.BufferGeometry(),
      met = (nom, l, n, B = T.Float32BufferAttribute) =>
        g.setAttribute(nom, new B(encre ? l.filter((_, i) => this.E[floor(i / n)]) : l, n));
    met('position', this.P, 3);
    met('normal', new Array(this.P.length).fill(0), 3);
    met('skinIndex', this.O, 4, T.Uint16BufferAttribute);
    met('skinWeight', this.Q, 4);
    if (encre) return plis(g, 181);
    met('color', this.K, 3);
    met('us', this.M, 1);
    return plis(g, 62);
  }
}
const mainM = brut(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.82, metalness: 0, envMapIntensity: 0.8}), 'gant');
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
  // un doigt : anneaux serrés autour des articulations, qui partagent la peau entre deux os. La mitaine s'arrête à un tiers de la
  // deuxième phalange, sur un ourlet ; au-delà, la peau, ses plis et un ongle
  const doigt = (n, M, [l1, l2, l3], r, pouce) => {
    const L = l1 + l2 + l3,
      fin = l1 + l2 * (pouce ? 0.5 : 0.36),
      a = [],
      // le pouce est en cuir à sa base, là où l'arme frotte, puis en toile ; les autres doigts ont le cuir dessous
      base = pouce ? G.cuir : [G.toile, G.cuir],
      toile = pouce ? G.toile : base,
      chair = [G.peau, G.creux],
      ride = w => (w > 0.1 ? G.pli : G.creux),
      os1 = [[n, 1]],
      os2 = [[n + 1, 1]],
      os3 = [[n + 2, 1]],
      met = (z, q, o, k, dy = 0, h = 0.96) => a.push({c: [0, dy * r, -z], x: r * q, y: r * q * h, k, o, p: z > fin ? 2.1 : 2.25}),
      moitie = (p, q, t) => [
        [p, 1 - t],
        [q, t]
      ];
    met(-0.016, pouce ? 1.06 : 1.0, [[0, 1]], base, -0.15);
    met(-0.006, 1.16, moitie(0, n, 0.4), base);
    met(0.006, 1.15, moitie(0, n, 0.85), base);
    met(l1 * 0.34, 1.05, os1, toile);
    met(l1 * 0.66, 1.04, os1, toile);
    met(l1 - 0.0075, 1.12, moitie(n, n + 1, 0.1), toile);
    met(l1, 1.15, moitie(n, n + 1, 0.5), toile, 0.05);
    met(l1 + 0.0065, 1.08, moitie(n, n + 1, 0.9), toile);
    // l'ourlet, un peu lâche, puis le doigt nu qui en sort
    met(fin - 0.0042, 1.07, os2, G.ourlet);
    met(fin - 0.0034, 1.16, os2, G.ourlet);
    met(fin - 0.0006, 1.16, os2, G.ourlet);
    met(fin, 1.08, os2, G.ourlet);
    met(fin + 0.0001, 0.92, os2, chair);
    const j = l1 + l2;
    if (j - 0.008 > fin + 0.002) met(j - 0.008, 0.9, moitie(n + 1, n + 2, 0.08), chair);
    for (const [d, q, t, c] of [
      [-0.0032, 0.955, 0.32, ride],
      [-0.0021, 0.975, 0.4, chair],
      [0.0009, 0.975, 0.56, ride],
      [0.002, 0.955, 0.64, chair]
    ])
      met(j + d, q, moitie(n + 1, n + 2, t), c, 0.03);
    met(j + l3 * 0.34, 0.9, os3, chair);
    met(j + l3 * 0.62, 0.9, os3, chair, -0.03, 0.9);
    met(j + l3 * 0.82, 0.76, os3, chair, -0.06, 0.86);
    met(j + l3 * 0.95, 0.5, os3, chair, -0.1, 0.84);
    met(L + r * 0.03, 0.16, os3, chair, -0.12);
    k.tuyau(a, M, 14);
    // l'ongle
    k.net = 0;
    k.bosse([0, r * 0.74, -(j + l3 * 0.57)], [r * 0.55, r * 0.14, l3 * 0.27], G.ongle, os3, M, 12, 2.6);
    k.net = 1;
    if (pouce) return;
    // un renfort cannelé sur la première phalange
    k.net = 0;
    for (let i = 0; i < 3; i++) k.bosse([0, r * 0.93, -l1 * (0.36 + i * 0.145)], [r * 0.66, r * 0.2, l1 * 0.055], G.dur, os1, M, 8, 2.8);
    k.net = 1;
    // la couture entre la toile et le cuir, de chaque côté
    for (const c of [-1, 1])
      k.fil(
        [0.1, 0.34, 0.66, 0.84].map((t, i) => [c * r * [1.1, 1.03, 1.03, 1.08][i], -r * 0.24, -l1 * t]),
        0.00085,
        G.couture,
        os1,
        M
      );
  };
  for (const [x, y, z, l1, l2, l3, r, e] of DOIGTS) {
    const [n, M] = chaine([x, y, z], [l1, l2], e);
    doigt(n, M, [l1, l2, l3], r);
    // coque moulée sur l'articulation
    const o = [
      [0, 0.7],
      [n, 0.3]
    ];
    k.bosse([x, 0.0118 + y * 0.5, z + 0.005], [0.0108, 0.0058, 0.0142], G.ourlet, o, null, 12, 3.2);
    k.bosse([x, 0.0142 + y * 0.5, z + 0.004], [0.0084, 0.0062, 0.0108], G.dur, o, null, 12, 2.2);
  }
  {
    const [x, y, z, l1, l2, l3, r] = POUCE,
      [n, M] = chaine([x, y, z], [l1, l2], 0.72, -0.12, 0.75),
      o = [
        [0, 0.6],
        [n, 0.4]
      ];
    doigt(n, M, [l1, l2, l3], r, 1);
    k.bosse([-0.0262, -0.0108, -0.032], [0.0172, 0.0146, 0.03], G.cuir, o);
    // un renfort au creux du pouce, là où l'arme frotte
    k.bosse([0, r * 0.62, -l1 * 0.62], [r * 0.74, r * 0.5, l1 * 0.3], G.cuir, [[n, 1]], M, 12, 2.6);
  }
  // la paume, du poignet aux articulations : de la toile sur le dos, du cuir dessous
  k.tuyau(
    [
      [0.014, 0.0272, 0.0198, -0.0004],
      [0, 0.0298, 0.0198, -0.0004],
      [-0.018, 0.0362, 0.019, -0.0009],
      [-0.04, 0.0412, 0.018, -0.0013],
      [-0.062, 0.0427, 0.0168, -0.0011],
      [-0.08, 0.0422, 0.0154, -0.0006],
      [-0.092, 0.0395, 0.0132, -0.0003],
      [-0.099, 0.033, 0.0086, 0]
    ].map(([z, x, y, dy]) => ({c: [0, dy, z], x, y, k: w => (w < -0.12 ? G.cuir : G.toile), o: W0, p: 2.5})),
    null,
    24
  );
  // trois nervures sur le dos de la main, et la couture du tour
  for (const [x, z0, z1] of [
    [-0.0205, -0.026, -0.066],
    [0, -0.024, -0.071],
    [0.0205, -0.026, -0.066]
  ])
    k.bosse([x, 0.0168, (z0 + z1) / 2], [0.0046, 0.0026, (z0 - z1) / 2], G.dur, W0, null, 10, 3.4);
  for (const c of [-1, 1])
    k.fil(
      [
        [-0.004, 0.0304],
        [-0.02, 0.0371],
        [-0.04, 0.0416],
        [-0.062, 0.0431],
        [-0.082, 0.0423]
      ].map(([z, x]) => [c * x, -0.0034, z]),
      0.0009,
      G.couture,
      W0
    );
  // les coussinets de la paume
  k.bosse([0.0245, -0.0098, -0.03], [0.0148, 0.0118, 0.03], G.cuir, W0);
  k.bosse([0.001, -0.0128, -0.078], [0.036, 0.0068, 0.0115], G.cuir, W0, null, 14, 2.8);
  // le poignet nu, entre le gant et la manche
  k.tuyau(
    [
      [0.056, 0.0272, 0.0226, 0],
      [0.036, 0.0266, 0.0218, 0.15],
      [0.024, 0.0264, 0.0214, 0.5],
      [0.012, 0.0264, 0.0206, 0.85],
      [0.002, 0.026, 0.0196, 1]
    ].map(([z, x, y, t]) => ({
      c: [0, 0, z],
      x,
      y,
      k: [G.peau, G.creux],
      o: [
        [0, t],
        [1, 1 - t]
      ]
    })),
    null,
    18
  );
  // la sangle du poignet, sa patte et son bouton
  k.tuyau(
    [
      [0.019, 0.0258, 0.0204, G.ourlet],
      [0.0245, 0.0288, 0.0228, G.ourlet],
      [0.0235, 0.0318, 0.0254, G.ourlet],
      [0.02, 0.0322, 0.0257, G.dur],
      [0.0065, 0.0326, 0.0254, G.ourlet],
      [0.003, 0.0322, 0.025, G.ourlet],
      [0.0015, 0.03, 0.0228, G.ourlet]
    ].map(([z, x, y, c]) => ({c: [0, 0, z], x, y, k: c, o: W0, p: 2.4})),
    null,
    24
  );
  k.bosse([0.01, 0.0248, 0.0132], [0.0138, 0.0026, 0.0072], G.patte, W0, null, 12, 3.6);
  k.bosse([0.017, 0.0262, 0.0132], [0.0034, 0.0024, 0.0034], G.ourlet, W0);
  // la manche : un revers épais et sa couture, puis du tissu qui plisse près du poignet
  const B = [[1, 1]],
    ma = [
      [0.021, 0.0285, 0.024, G.ourlet],
      [0.0225, 0.0352, 0.0308, G.revers],
      [0.0245, 0.0368, 0.0322, G.revers],
      [0.0455, 0.0384, 0.0336, G.revers],
      [0.0475, 0.0372, 0.0324, G.revers],
      [0.0485, 0.0352, 0.0308, G.manche]
    ];
  for (let i = 1; i <= 24; i++) {
    const t = i / 24,
      z = 0.0485 + t * 0.43,
      p = 1 + (s < 0 && i < 3 ? 0 : 0.05 * sin(i * 2.15) * (1 - t * 0.6) + 0.018 * sin(i * 0.9 + 1));
    ma.push([z, lerp(0.0352, 0.05, t ** 0.7) * p, lerp(0.0312, 0.048, t ** 0.7) * p, G.manche, s < 0 && i < 3 ? 0 : 0.03 * (1 - t * 0.5)]);
  }
  // le haut du bras : il sort toujours de l'image, même quand la main monte
  ma.push([0.62, 0.056, 0.054, G.manche], [0.86, 0.064, 0.062, G.manche]);
  k.tuyau(
    ma.map(([z, x, y, c, pli]) => ({c: [0, 0, z], x, y, k: c, o: B, pli})),
    null,
    22
  );
  for (const z of [0.0262, 0.0438])
    k.tuyau(
      [
        [z - 0.0006, 1.0],
        [z, 1.014],
        [z + 0.0006, 1.0]
      ].map(([c, q]) => ({
        c: [0, 0, c],
        x: lerp(0.0368, 0.0384, (z - 0.0245) / 0.021) * q,
        y: lerp(0.0322, 0.0336, (z - 0.0245) / 0.021) * q,
        k: G.manche,
        o: B
      })),
      null,
      22
    );
  if (s < 0) {
    // la montre, le cadran en dedans du poignet : on la voit en tenant l'arme
    const z = 0.066,
      y = -0.0362;
    k.tuyau(
      [
        [z + 0.0092, 0.0362, 0.0332],
        [z + 0.0084, 0.0388, 0.0352],
        [z - 0.0084, 0.0388, 0.0352],
        [z - 0.0092, 0.0362, 0.0332]
      ].map(([c, a, b]) => ({c: [0, 0, c], x: a, y: b, k: G.bracelet, o: B})),
      null,
      22
    );
    k.bosse([0, y, z], [0.0155, 0.0042, 0.0155], G.boitier, B, null, 16, 2.1);
    k.bosse([0, y - 0.0034, z], [0.0122, 0.0016, 0.0122], G.cadran, B, null, 16, 2.1);
    k.bosse([0, y - 0.0048, z + 0.003], [0.0009, 0.0005, 0.0046], G.aiguille, B, null, 6);
    k.bosse([0.0034, y - 0.0048, z - 0.0006], [0.0046, 0.0005, 0.0009], G.aiguille, B, null, 6);
  }
  const g = k.geo(),
    grp = new T.Group(),
    sq = new T.Skeleton(os),
    m = new T.SkinnedMesh(g, mainM),
    e = new T.SkinnedMesh(k.geo(1), encreOs);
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
  // l'index dans un anneau, les autres doigts ouverts : le couteau tourne
  anneau: [
    [1.1, 1.2, 0.7, 0],
    [0.72, 0.72, 0.4, 0],
    [0.6, 0.64, 0.36, -0.02],
    [0.5, 0.58, 0.34, -0.06],
    [0.2, 0.3, 0.3, 0.05]
  ],
  // un manche de couteau, serré
  manche: [
    [1.14, 1.3, 0.72, 0],
    [1.18, 1.34, 0.74, 0],
    [1.2, 1.36, 0.76, 0],
    [1.22, 1.38, 0.78, 0],
    [0.5, 0.62, 0.5, -0.12]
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
