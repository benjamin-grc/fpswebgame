/* ---------- la neige : sur les toits, dans l'air, sous les pas ---------- */
// La poudre posée sur tout ce qui regarde le ciel est l'affaire des matières (POUDRE, 135-lueur.js). Ici, ce qui a une épaisseur :
// le manteau des toits, les flocons, les traces ; et l'image du relief, qui dit aux matières ce qui est à l'abri.

/* ---- le manteau d'un toit à deux pentes, d'une rive à l'autre, avec ses stalactites ---- */
// q : ce que la maison sait de son toit (4648-chantier.js) ; pr(u), sa hauteur à u mètres du faîte
function manteau(toit, b, q) {
  const {x, z, ax, S, Lr, dS, dL, y, pr, sl} = q,
    U = S + dS + 0.07,
    L = Lr + dL + 0.05,
    nu = 5,
    nl = Math.round(L),
    P = [],
    I = [],
    met = (u, l, h) => P.push(ax ? x + l : x + u, h, ax ? z + u : z + l),
    // épaisse au milieu de la pente, plus mince au faîte, soufflée par endroits
    ep = (u, l) => 0.25 + 0.17 * vn(x + l * 0.45, z + u * 0.5) - 0.07 * (1 - min(1, abs(u) / 0.7));
  for (let i = -1; i <= 2 * nl + 1; i++)
    for (let j = -1; j <= 2 * nu + 1; j++) {
      const bord = i < 0 || j < 0 || i > 2 * nl || j > 2 * nu,
        v = clamp(j, 0, 2 * nu) / nu - 1,
        w = clamp(i, 0, 2 * nl) / nl - 1,
        // l'arête est ronde : la dernière rangée est en retrait de l'avant-dernière
        u = v * (bord ? U : U - 0.13),
        l = w * (bord ? L : L - 0.12) + (bord || abs(w) < 1 ? 0 : 0);
      met(u, l, y + pr(0) - abs(u) * sl + 0.12 + (bord ? -0.1 : ep(u, l) * (abs(v) === 1 || abs(w) === 1 ? 0.72 : 1)));
    }
  const n = 2 * nu + 3;
  for (let i = 0; i < 2 * nl + 2; i++)
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j,
        c = a + n;
      if (ax) I.push(a, a + 1, c, a + 1, c + 1, c);
      else I.push(a, c, a + 1, a + 1, c, c + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  toit('neige', b, new Mk().add(g, 'x'), '#e9eff8');
  // stalactites, par grappes, le long des deux gouttières
  const k = new Mk();
  for (const s of [-1, 1])
    for (let l = -L + 0.3; l < L - 0.2; l += 0.17 + hz(x + l, z, s + 3) * 0.3) {
      const t = vn(x * 0.7 + l * 0.8, z + s * 9);
      if (t < 0.48) continue;
      const h = 0.1 + (t - 0.48) * (0.5 + hz(l, x, z) * 0.9),
        u = s * (U - 0.1);
      k.add(
        new T.ConeGeometry(0.018 + h * 0.055, h, 4, 1, true),
        'x',
        ax ? x + l : x + u,
        y + pr(0) - U * sl - h / 2 + 0.1,
        ax ? z + u : z + l,
        PI
      );
    }
  if (k.m.size) toit('uni', b, k, '#c4dcec');
  M_abri(b, ax ? L : U, ax ? U : L, (X, Z) => y + pr(0) - abs(ax ? Z - z : X - x) * sl - 0.35);
}
// ce qui est sous un toit, autour de la maison b ou d'un point {x, z} : à moins de a et c mètres, sous la hauteur f(x, z)
const ABRIS = [];
const M_abri = (b, a, c, f) => ABRIS.push({b, a, c, f});

/* ---- l'image du relief : en rouge, sous quel toit on est ; en vert, le niveau du sol ou de la maison ---- */
function peindreRelief(M) {
  const N = 480,
    D = new Uint8Array(N * N * 4),
    code = h => clamp(Math.round((h + 10) * 4), 0, 255),
    en = i => ((i + 0.5) / N) * 240 - 120,
    remplir = (x, z, a, c, f) => {
      for (let j = max(0, floor((z - c + 120) * 2)); j < min(N, (z + c + 120) * 2); j++)
        for (let i = max(0, floor((x - a + 120) * 2)); i < min(N, (x + a + 120) * 2); i++) f((j * N + i) * 4, en(i), en(j));
    };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) D[(j * N + i) * 4 + 1] = code(M.hf(en(i), en(j)));
  for (const b of M.blds) remplir(b.x, b.z, b.nx + 0.5, b.nz + 0.5, o => (D[o + 1] = code(b.base || 0)));
  for (const {b, a, c, f} of ABRIS) remplir(b.x, b.z, a, c, (o, x, z) => (D[o] = max(D[o], 1, code(f(x, z) + (b.base || 0)))));
  ABRIS.length = 0;
  const t = (M.relief = new T.DataTexture(D, N, N, T.RGBAFormat));
  t.minFilter = t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  M.niveau = (x, z) => D[(clamp(floor((z + 120) * 2), 0, N - 1) * N + clamp(floor((x + 120) * 2), 0, N - 1)) * 4 + 1] / 4 - 10;
}

/* ---- les flocons : toujours les mêmes, qui suivent l'œil ; aucun ne tombe sous un toit ---- */
function flocons(M, n = 1500) {
  const g = new T.BufferGeometry(),
    P = new Float32Array(n * 3).map(() => random()),
    U = {c: {value: V()}, tt: gU, h: smoke.m.material.uniforms.h, rl: gNuit.rl, nt: gNuit.nt};
  g.setAttribute('position', new T.BufferAttribute(P, 3));
  const m = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: U,
      vertexShader: `uniform vec3 c;uniform float tt,h;uniform sampler2D rl;varying float a;void main(){
 const vec3 L=vec3(38.,22.,38.);vec3 s=fract(position*vec3(37.1,53.7,71.3)),p=position*L;
 p+=vec3(tt*(.8+.5*s.x)+sin(tt*(.6+s.y)+s.z*6.3)*.4,-tt*(.85+.7*s.x),tt*.3+cos(tt*(.5+s.x)+s.y*6.3)*.4);
 vec3 o=c-L*.5;p=o+mod(p-o,L);float t=texture2D(rl,(p.xz+120.)/240.).r*63.75-10.;
 vec4 v=modelViewMatrix*vec4(p,1.);float d=max(-v.z,.05);a=smoothstep(.25,1.2,d)*(1.-smoothstep(13.,19.,length(p-c)));
 gl_Position=p.y<t?vec4(3.,3.,3.,1.):projectionMatrix*v;gl_PointSize=clamp((.012+.014*s.z)*h*1.7/d,1.2,9.);}`,
      fragmentShader:
        'uniform float nt;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(1.),vec3(.44,.54,.74),nt),a*(1.-smoothstep(.35,1.,d))*.88);}'
    })
  );
  m.frustumCulled = false;
  m.renderOrder = 11;
  M.g.add(m);
  M.flocons = U.c.value;
}

/* ---- les traces de pas : on peut suivre quelqu'un à la trace ---- */
// les plus anciennes s'effacent quand il en faut de nouvelles ; un seul objet à dessiner
const TRACES = 700;
function traces(M) {
  const g = new T.PlaneGeometry(0.17, 0.36);
  g.rotateX(-PI / 2);
  const m = new T.InstancedMesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      // multiplie ce qui est dessous : elles restent justes à l'ombre et la nuit
      blending: T.CustomBlending,
      blendSrc: T.DstColorFactor,
      blendDst: T.ZeroFactor,
      vertexShader:
        'varying vec2 p;varying float d;void main(){p=uv*2.-1.;vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);d=-v.z;gl_Position=projectionMatrix*v;}',
      // la semelle et le talon, un bord éclairé d'un côté, des crans
      fragmentShader: `varying vec2 p;varying float d;void main(){vec2 q=p*vec2(1.1,1.);
 float s=length(vec2(q.x*1.05,(q.y-.33)*1.55))-.86,t=length(vec2(q.x*1.35,(q.y+.62)*2.6))-.74,e=min(s,t),w=max(fwidth(e),.06),a=1.-smoothstep(-w,w,e);
 float cr=.5+.5*sin(p.y*26.),f=1.-smoothstep(22.,48.,d);vec3 c=mix(vec3(.66,.73,.86),vec3(.78,.84,.94),cr*(1.-smoothstep(4.,9.,d)));
 c=mix(c,vec3(1.1),(1.-smoothstep(.0,.14,abs(e-.05)))*.5*step(0.,q.x));gl_FragColor=vec4(mix(vec3(1.),c,a*f),1.);}`
    }),
    TRACES
  );
  for (let i = 0; i < TRACES; i++) m.setMatrixAt(i, RIEN_);
  m.frustumCulled = false;
  m.renderOrder = 3;
  m.visible = false;
  M.g.add(m);
  M.traces = {m, i: 0, n: 0};
}
// pas d'un marcheur : p, où il est ; a, où il regarde ou avance ; cote : 1 ou -1, quel pied
function empreinte(p, a, cote, t = 1) {
  const e = cur.traces;
  if (!e) return;
  const x = p.x + cos(a) * 0.13 * cote * t,
    z = p.z - sin(a) * 0.13 * cote * t,
    y = H(x, z);
  if (abs(p.y - y) > 0.35 || cur.pas(x, z) !== 'neige') return;
  const n = _tn.set(H(x - 0.3, z) - H(x + 0.3, z), 0.6, H(x, z - 0.3) - H(x, z + 0.3)).normalize();
  _tm.makeBasis(
    _tx
      .set(cos(a), 0, -sin(a))
      .addScaledVector(n, -(cos(a) * n.x - sin(a) * n.z))
      .normalize(),
    n,
    _tz.crossVectors(_tx, n)
  );
  _tm.setPosition(x, y + 0.02, z);
  e.m.setMatrixAt(e.i, _tm);
  e.i = (e.i + 1) % TRACES;
  e.n = min(TRACES, e.n + 1);
  e.m.visible = true;
  e.m.count = e.n;
  e.m.instanceMatrix.needsUpdate = true;
}
const _tm = new T.Matrix4(),
  _tn = V(),
  _tx = V(),
  _tz = V();
const surGlace = p => !!cur.glace && cur.glace(p.x, p.z) && p.y - H(p.x, p.z) < 0.1;
function effacerTraces() {
  for (const M of [MS]) if (M.traces) ((M.traces.i = M.traces.n = M.traces.m.count = 0), (M.traces.m.visible = false));
}

/* ---- les sapins, chargés de neige ---- */
// n : étages de branches, p : pointes par étage ; de près, le vert et la neige se séparent nettement
function sapin(n, p, fin) {
  const k = {p: [], c: []},
    H_ = 7.6,
    sombre = C('#1d3530'),
    vert = C('#2d5043'),
    clair = C('#3b6352'),
    // de loin, la neige des pointes se fond dans le vert
    neige = C(fin ? '#bccad4' : '#8ba19f'),
    tri = (a, b, c, ca, cb, cc) => {
      k.p.push(...a, ...b, ...c);
      for (const q of [ca, cb, cc]) k.c.push(q.r, q.g, q.b);
    };
  for (let e = 0; e < n; e++) {
    const t = e / n,
      y0 = 0.85 + t * (H_ - 1.5),
      r = 2.2 * (1 - t * 0.9) * (1 + 0.08 * hz(e, n)),
      h = (H_ / n) * 1.55,
      haut = [0, y0 + h, 0],
      de = hz(e, 3) * 6.28,
      pt = (i, f) => {
        // une pointe sur deux retombe, l'autre est en creux
        const a = de + (i / (p * 2)) * 2 * PI,
          creux = i % 2,
          R_ = r * f * (creux ? 0.74 : 0.94 + 0.16 * hz(i, e, 5)),
          y = lerp(y0 + h, y0 + (creux ? 0.3 : -0.16 - 0.1 * hz(i, e)), f ** 1.15);
        return [cos(a) * R_, y, sin(a) * R_];
      };
    for (let i = 0; i < p * 2; i++) {
      const a = pt(i, 1),
        b = pt(i + 1, 1);
      if (!fin) {
        tri(haut, b, a, vert, i % 2 ? neige : vert, i % 2 ? vert : neige);
        continue;
      }
      const c = pt(i, 0.62),
        d = pt(i + 1, 0.62),
        u = pt(i, 0.7).map((v, q) => v + (q === 1 ? 0.07 : 0)),
        w = pt(i + 1, 0.7).map((v, q) => v + (q === 1 ? 0.03 : 0)),
        ca = i % 2 ? vert : neige,
        cb = i % 2 ? neige : vert;
      tri(haut, d, c, sombre, vert, vert);
      // la neige s'est posée sur le bout des branches
      tri(c, w, u, clair, i % 2 ? neige : clair, i % 2 ? clair : neige);
      tri(c, d, w, clair, clair, i % 2 ? neige : clair);
      tri(u, b, a, ca, cb, ca);
      tri(u, w, b, ca, cb, cb);
    }
  }
  // la cime, et le tronc
  tri([0, H_ + 0.35, 0], [0.16, H_ - 0.7, 0.1], [-0.16, H_ - 0.7, 0.1], neige, vert, vert);
  tri([0, H_ + 0.35, 0], [-0.16, H_ - 0.7, -0.1], [0.16, H_ - 0.7, -0.1], neige, vert, vert);
  const br = C('#5a4636'),
    m = fin ? 7 : 4;
  for (let i = 0; i < m; i++) {
    const a = (i / m) * 2 * PI,
      b = ((i + 1) / m) * 2 * PI,
      A = [cos(a) * 0.2, -0.3, sin(a) * 0.2],
      B = [cos(b) * 0.2, -0.3, sin(b) * 0.2],
      D = [cos(a) * 0.14, 1.9, sin(a) * 0.14],
      E = [cos(b) * 0.14, 1.9, sin(b) * 0.14];
    tri(A, D, B, br, br, br);
    tri(B, D, E, br, br, br);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(k.p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(k.c, 3));
  g.computeVertexNormals();
  // un peu vers le ciel et vers l'extérieur : l'arbre se lit comme un volume, pas comme des facettes
  const P = g.attributes.position,
    N = g.attributes.normal;
  for (let i = 0; i < N.count; i++) {
    const v = _tn.fromBufferAttribute(N, i);
    if (v.y < 0) v.negate();
    _tx.set(P.getX(i), 0.9, P.getZ(i)).normalize();
    v.multiplyScalar(0.55).addScaledVector(_tx, 0.6).normalize();
    N.setXYZ(i, v.x, v.y, v.z);
  }
  return souder(g);
}
let matSapin_ = null;
const MATIERE_SAPIN = () => (matSapin_ ||= mat({vertexColors: true, side: T.DoubleSide}, 'sapin'));
// l : [x, y, z, taille]
function planterSapins(M, l) {
  const fin = sapin(7, 8, 1),
    moyen = sapin(5, 6, 0),
    loin = sapin(3, 5, 0);
  new Lot(
    M,
    MATIERE_SAPIN(),
    [
      {geo: fin, max: 34},
      {geo: moyen, max: 85},
      {geo: loin, ombre: false}
    ],
    l.map(([x, y, z, s]) => [
      x,
      y,
      z,
      s * (0.92 + hz(x, z, 9) * 0.2),
      s,
      s * (0.92 + hz(x, z, 9) * 0.2),
      hz(x, z, 3) * 6.28,
      C('#ffffff').multiplyScalar(0.84 + hz(x, z, 2) * 0.24)
    ])
  );
}
