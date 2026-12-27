/* ---------- style cartoon : arêtes franches et trait d'encre ---------- */
// normales pliées : lisses en dessous de l'angle donné, à facettes au-dessus ; les bandes de lumière restent nettes
function plis(g, deg = 38) {
  g = g.index ? g.toNonIndexed() : g;
  const p = g.attributes.position,
    n = p.count,
    F = new Float32Array(n * 3),
    M = new Map(),
    a = V(),
    b = V(),
    c = V(),
    e = V(),
    lim = cos((deg * PI) / 180),
    A_ = p.array;
  let mx = 1e-6;
  for (let i = 0; i < A_.length; i++) mx = max(mx, abs(A_[i]));
  const q_ = 6e4 / mx,
    cle = i =>
      (Math.round(A_[i * 3] * q_) + 65536) * 17179869184 +
      (Math.round(A_[i * 3 + 1] * q_) + 65536) * 131072 +
      Math.round(A_[i * 3 + 2] * q_) +
      65536;
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1);
    c.fromBufferAttribute(p, i + 2);
    e.copy(c).sub(b).cross(a.clone().sub(b));
    for (let k = 0; k < 3; k++) {
      F.set([e.x, e.y, e.z], (i + k) * 3);
      const q = cle(i + k);
      M.has(q) ? M.get(q).push(i + k) : M.set(q, [i + k]);
    }
  }
  const N = new Float32Array(n * 3);
  for (const l of M.values())
    for (const i of l) {
      const x = F[i * 3],
        y = F[i * 3 + 1],
        z = F[i * 3 + 2],
        m = hypot(x, y, z);
      if (m < 1e-14) continue;
      let u = 0,
        v = 0,
        w = 0;
      for (const j of l) {
        const X = F[j * 3],
          Y = F[j * 3 + 1],
          Z = F[j * 3 + 2],
          q = hypot(X, Y, Z);
        if (q > 1e-14 && (x * X + y * Y + z * Z) / (m * q) > lim) {
          u += X;
          v += Y;
          w += Z;
        }
      }
      const s = hypot(u, v, w) || 1;
      N.set([u / s, v / s, w / s], i * 3);
    }
  g.setAttribute('normal', new T.BufferAttribute(N, 3));
  return g;
}
// contour : la même forme, retournée et gonflée de l'épaisseur du trait, constante à l'écran
const encreM = new T.ShaderMaterial({
  side: T.BackSide,
  toneMapped: false,
  uniforms: {ep: {value: 0.0007}},
  vertexShader:
    'uniform float ep;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalMatrix*normal;float l=length(n);if(l>1e-5)p.xyz+=n/l*clamp(-p.z,.12,2.)*ep;gl_Position=projectionMatrix*p;}',
  fragmentShader: 'void main(){gl_FragColor=vec4(.13,.125,.145,1.);}'
});
function contour(l) {
  const P = [],
    N = [];
  for (const m of l) {
    const g = plis(m.geometry.clone(), 181),
      p = g.attributes.position.array,
      n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i++) {
      P.push(p[i]);
      N.push(n[i]);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  return new T.Mesh(g, encreM);
}
