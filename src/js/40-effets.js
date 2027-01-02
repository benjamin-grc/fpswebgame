/* ---------- particules, débris, impacts, douilles ---------- */
class Pool {
  constructor(n, add) {
    this.n = n;
    this.i = 0;
    this.a = [];
    for (let i = 0; i < n; i++) this.a.push({l: 0, p: V(), v: V()});
    const g = (this.g = new T.BufferGeometry());
    this.P = new Float32Array(n * 3);
    this.K = new Float32Array(n * 4);
    this.S = new Float32Array(n * 2);
    g.setAttribute('position', new T.BufferAttribute(this.P, 3));
    g.setAttribute('k', new T.BufferAttribute(this.K, 4));
    g.setAttribute('s', new T.BufferAttribute(this.S, 2));
    this.m = new T.Points(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: add ? T.AdditiveBlending : T.NormalBlending,
        uniforms: {h: {value: 800}, gr: {value: grain}, nt: gNuit.nt},
        vertexShader:
          'attribute vec4 k;attribute vec2 s;varying vec4 c;varying float r;uniform float h;void main(){c=k;r=s.y;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(s.x*h/max(-m.z,.05),h*1.3);c.a*=smoothstep(.1,1.1,-m.z+' +
          (add ? '1.' : '0.') +
          ');}',
        fragmentShader: add
          ? 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),1.6);gl_FragColor=vec4(c.rgb*a*c.a*1.6,1.);}'
          : 'varying vec4 c;varying float r;uniform sampler2D gr;uniform float nt;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;mat2 m=mat2(cos(r),-sin(r),sin(r),cos(r));vec2 u=m*q;float n=texture2D(gr,u*.35+r).r;float a=smoothstep(.86,.76,d+(n-.5)*.42)*.92*c.a;if(a<.01||d>1.)discard;float to=mix(.74,1.06,smoothstep(.5,.42,length(q-vec2(-.09,-.12))*1.35));gl_FragColor=vec4(c.rgb*to*mix(vec3(1.),vec3(.23,.28,.40),nt),a);}'
      })
    );
    this.m.frustumCulled = false;
    scene.add(this.m);
  }
  add(p, vx, vy, vz, l, s0, s1, c, al, gv = 0, dr = 0) {
    const q = this.a[(this.i = (this.i + 1) % this.n)];
    q.p.copy(p);
    q.v.set(vx, vy, vz);
    q.l = q.L = l;
    q.s0 = s0;
    q.s1 = s1;
    q.c = c;
    q.al = al;
    q.g = gv;
    q.d = dr;
    q.r = random() * 6;
    return q;
  }
  up(dt) {
    this.a.forEach((q, i) => {
      if (q.l <= 0) {
        this.S[i * 2] = 0;
        this.K[i * 4 + 3] = 0;
        return;
      }
      q.l -= dt;
      const t = 1 - max(0, q.l / q.L),
        k = exp(-q.d * dt);
      q.v.multiplyScalar(k);
      q.v.y -= q.g * dt;
      q.p.addScaledVector(q.v, dt);
      this.P.set([q.p.x, q.p.y, q.p.z], i * 3);
      this.K.set([q.c[0], q.c[1], q.c[2], q.al * (1 - t) * min(1, t * 14 + 0.35)], i * 4);
      this.S[i * 2] = lerp(q.s0, q.s1, 1 - (1 - t) ** 2.2);
      this.S[i * 2 + 1] = q.r + t * 0.5;
    });
    for (const k of ['position', 'k', 's']) this.g.attributes[k].needsUpdate = true;
  }
}
const smoke = new Pool(1100, false),
  fire = new Pool(700, true);
const COL = {
  stone: [0.78, 0.74, 0.66],
  dirt: [0.55, 0.46, 0.34],
  wood: [0.62, 0.5, 0.34],
  metal: [0.6, 0.6, 0.6],
  flesh: [0.42, 0.1, 0.08]
};
class Phys {
  constructor(n, geo, m) {
    this.im = new T.InstancedMesh(geo, m, n);
    this.im.frustumCulled = false;
    this.im.castShadow = true;
    this.a = Array.from({length: n}, () => ({l: 0, p: V(), v: V(), r: new T.Euler(), w: V(), s: 1}));
    this.i = 0;
    scene.add(this.im);
    const w = new T.Color(1, 1, 1);
    for (let i = 0; i < n; i++) this.im.setColorAt(i, w);
  }
  add(p, v, l, s, c) {
    const k = (this.i = (this.i + 1) % this.a.length),
      q = this.a[k];
    q.p.copy(p);
    q.v.copy(v);
    q.l = l;
    q.s = s;
    q.r.set(rnd(6), rnd(6), rnd(6));
    q.w.set(sr() * 22, sr() * 22, sr() * 22);
    q.fl = null;
    if (c) {
      this.im.setColorAt(k, c);
      this.im.instanceColor.needsUpdate = true;
    }
    return q;
  }
  up(dt) {
    this.a.forEach((q, i) => {
      if (q.l > 0) {
        q.l -= dt;
        q.v.y -= 14 * dt;
        q.p.addScaledVector(q.v, dt);
        const g = max(H(q.p.x, q.p.z), q.fl ?? -99) + 0.02 * q.s;
        if (q.p.y < g) {
          q.p.y = g;
          if (abs(q.v.y) > 1) {
            q.v.y *= -0.35;
            q.v.x *= 0.55;
            q.v.z *= 0.55;
            q.w.multiplyScalar(0.5);
          } else {
            q.v.set(0, 0, 0);
            q.w.set(0, 0, 0);
          }
        }
        q.r.x += q.w.x * dt;
        q.r.y += q.w.y * dt;
        q.r.z += q.w.z * dt;
      }
      _o.position.copy(q.p);
      _o.rotation.copy(q.r);
      _o.scale.setScalar(q.l > 0 ? q.s * min(1, q.l * 3) : 0);
      _o.updateMatrix();
      this.im.setMatrixAt(i, _o.matrix);
    });
    this.im.instanceMatrix.needsUpdate = true;
  }
}
const rubble = new Phys(260, new T.BoxGeometry(1, 0.6, 0.8), mat({}, 'stone')),
  casings = new Phys(
    70,
    new T.CylinderGeometry(0.0055, 0.0065, 0.046, 8),
    new T.MeshStandardMaterial({color: C('#d8a648'), metalness: 0.9, roughness: 0.28})
  );
const holeT = tex(64, (g, n) => {
  g.clearRect(0, 0, n, n);
  const q = g.createRadialGradient(32, 32, 3, 32, 32, 30);
  q.addColorStop(0, 'rgba(12,10,8,1)');
  q.addColorStop(0.22, 'rgba(22,19,16,.95)');
  q.addColorStop(0.36, 'rgba(190,180,160,.5)');
  q.addColorStop(1, 'rgba(190,180,160,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, n, n);
});
const scT = tex(128, (g, n) => {
  const q = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  q.addColorStop(0, 'rgba(15,12,9,.95)');
  q.addColorStop(0.5, 'rgba(24,19,14,.7)');
  q.addColorStop(1, 'rgba(24,19,14,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, n, n);
});
const dec = (n, t) => {
    const m = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({
        map: t,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3
      }),
      n
    );
    m.frustumCulled = false;
    _o.scale.setScalar(0);
    _o.updateMatrix();
    for (let i = 0; i < n; i++) m.setMatrixAt(i, _o.matrix);
    m.k = 0;
    m.own = [];
    scene.add(m);
    return m;
  },
  holes = dec(160, holeT),
  scorch = dec(24, scT);
function decal(m, p, n, s, own) {
  const i = (m.k = (m.k + 1) % m.count);
  _o.position.copy(p).addScaledVector(n, 0.012);
  _o.up.set(0, abs(n.y) > 0.9 ? 0 : 1, abs(n.y) > 0.9 ? 1 : 0);
  _o.lookAt(_o.position.x + n.x, _o.position.y + n.y, _o.position.z + n.z);
  _o.rotateZ(random() * 6);
  _o.scale.setScalar(s);
  _o.updateMatrix();
  m.setMatrixAt(i, _o.matrix);
  m.own[i] = own;
  m.instanceMatrix.needsUpdate = true;
  _o.up.set(0, 1, 0);
}
const RIEN_ = new T.Matrix4().makeScale(0, 0, 0),
  _p = V(),
  _v = V(),
  _q = V(),
  _n = V();
function impact(p, n, m, b, big) {
  const c = COL[m] || COL.stone;
  if (m === 'metal') {
    for (let i = 0; i < 9; i++)
      fire.add(
        p,
        n.x * rnd(2, 7) + sr() * 4,
        n.y * rnd(2, 7) + rnd(-1, 4),
        n.z * rnd(2, 7) + sr() * 4,
        rnd(0.12, 0.4),
        0.05,
        0.01,
        [1, 0.75, 0.35],
        1.5,
        12,
        1
      );
    fire.add(p, 0, 0, 0, 0.05, 0.5, 0.2, [1, 0.8, 0.5], 1);
  }
  const k = m === 'dirt' ? 7 : m === 'metal' ? 2 : 5;
  for (let i = 0; i < k; i++) {
    const s = m === 'dirt' ? rnd(1, 4.6) : rnd(0.5, 3);
    smoke.add(
      p,
      n.x * s + sr() * 0.5,
      n.y * s + rnd(0.6),
      n.z * s + sr() * 0.5,
      rnd(0.35, 0.95),
      0.08,
      rnd(0.45, 1) * (big || 1),
      c,
      0.6,
      m === 'dirt' ? 3 : 0.4,
      2.6
    );
  }
  if (m === 'stone' || m === 'wood') {
    for (let i = 0; i < 3; i++)
      smoke.add(
        p,
        n.x * rnd(0.3, 1.1) + sr() * 0.25,
        rnd(0.05, 0.4),
        n.z * rnd(0.3, 1.1) + sr() * 0.25,
        rnd(1.1, 2.2),
        0.12,
        rnd(0.7, 1.5) * (big || 1),
        c,
        0.3,
        0.03,
        1.5
      );
    if (m === 'stone')
      for (let i = 0; i < 3; i++)
        fire.add(
          p,
          n.x * rnd(1, 4) + sr() * 2,
          rnd(3),
          n.z * rnd(1, 4) + sr() * 2,
          rnd(0.06, 0.16),
          0.035,
          0.01,
          [1, 0.85, 0.6],
          1.1,
          10,
          1
        );
  }
  if (m !== 'metal')
    for (let i = 0; i < (big > 1 ? 9 : 6); i++) {
      _v.set(n.x * rnd(1, 4) + sr() * 1.6, n.y * rnd(1, 4) + rnd(1, 3), n.z * rnd(1, 4) + sr() * 1.6);
      rubble.add(p, _v, rnd(0.7, 1.4), rnd(0.02, 0.06), new T.Color(...c).multiplyScalar(0.6));
    }
  if (m !== 'dirt') decal(holes, p, n, m === 'metal' ? 0.09 : rnd(0.13, 0.2), b);
  A.mat(p, m);
}
// les traces laissées sur une boîte qui disparaît ou qui bouge : sans cela, elles resteraient en l'air
function essuyer(b) {
  for (const m of [holes, stain])
    for (let i = 0; i < m.count; i++)
      if (m.own[i] === b) {
        m.setMatrixAt(i, RIEN_);
        m.own[i] = null;
        m.instanceMatrix.needsUpdate = true;
      }
}
// ce que ma balle casse est cassé pour tous ; le reste (rangées du dessus, meuble entier) suit pareil chez chacun
function casser(b, p) {
  const dit = jeu.multi && b.on && b.br;
  if (dit) direCasse(b);
  kill1(b, p);
  if (dit) ecroulements();
}
function kill1(b, p) {
  if (!b.on || !b.br) return;
  b.on = false;
  place(b);
  // un meuble fait de plusieurs boîtes part d'un bloc
  if (b.avec) for (const o of b.avec) kill1(o, p);
  navDirty = 1;
  essuyer(b);
  _q.set(b.x, b.y, b.z);
  const k = b.col;
  for (let i = 0; i < 7; i++) {
    _v.set(b.x - p.x, b.y - p.y + 0.7, b.z - p.z)
      .normalize()
      .multiplyScalar(rnd(2, 8));
    _v.x += sr() * 2;
    _v.z += sr() * 2;
    _p.set(b.x + sr() * b.hx, b.y + sr() * b.hy, b.z + sr() * b.hz);
    rubble.add(_p, _v, rnd(4, 9), rnd(0.15, 0.5), k);
  }
  for (let i = 0; i < 2; i++)
    smoke.add(_q, sr() * 2, rnd(1.5), sr() * 2, rnd(1.5, 3), 1, rnd(3, 5), COL[b.m === 'wood' ? 'wood' : 'stone'], 0.5, -0.1, 1.6);
  if (b.wall) {
    b.bld.n--;
    for (const o of b.bld.w) if (o.on && o.key === b.key && o.row > b.row) kill1(o, p);
  }
}
// une maison qui a perdu plus de la moitié de ses murs s'écroule. vite : c'était avant qu'on arrive, on n'en voit que les ruines
function ecroulements(vite) {
  for (const b of blds) if (!b.down && !b.solide && b.n < b.w.length * 0.45) collapse(b, vite);
}
function collapse(b, vite) {
  if (b.down) return;
  b.down = 1;
  apres(vite ? 0 : 0.45, () => {
    if (b.roofM) b.roofM.visible = false;
    for (const e of b.all) if (e.on) kill1(e, _q.set(e.x, e.y + 2, e.z).clone());
    if (vite) return;
    for (let i = 0; i < 26; i++) {
      _p.set(b.x + sr() * 5, H(b.x, b.z) + rnd(3), b.z + sr() * 5);
      smoke.add(_p, sr() * 4, rnd(0.5, 2), sr() * 4, rnd(3, 6), 2, rnd(6, 10), COL.stone, 0.6, -0.05, 1);
    }
    A.boom(V(b.x, 1, b.z));
    shake(0.5);
  });
}
// ce qu'on voit, entend et ressent d'une explosion
function souffler(p) {
  A.boom(p);
  boomL.color.copy(C('#ff9a4a'));
  boomL.position.copy(p).y += 1;
  boomL.intensity = 60;
  const d = p.distanceTo(cam.position);
  shake(clamp(1.3 - d / 32, 0, 1));
  if (d < 38) rumble(1.2 - d / 38, 0.8 - d / 50, 380);
  for (let i = 0; i < 26; i++)
    fire.add(p, sr() * 9, rnd(1, 9), sr() * 9, rnd(0.12, 0.45), rnd(1, 2), rnd(2.5, 4.5), [1, rnd(0.35, 0.6), 0.12], 1.2, 0, 5);
  for (let i = 0; i < 34; i++) fire.add(p, sr() * 16, rnd(2, 17), sr() * 16, rnd(0.4, 1.1), 0.12, 0.03, [1, 0.7, 0.3], 1.6, 14, 0.7);
  for (let i = 0; i < 20; i++)
    smoke.add(p, sr() * 6, rnd(1, 7), sr() * 6, rnd(1.6, 4.2), 1, rnd(3.5, 6), i % 2 ? [0.2, 0.18, 0.16] : COL.dirt, 0.75, -0.3, 2.2);
  for (let i = 0; i < 12; i++) {
    _v.set(sr() * 7, rnd(4, 11), sr() * 7);
    rubble.add(p, _v, rnd(2, 4), rnd(0.08, 0.25), C('#6b5a43'));
  }
  const g = H(p.x, p.z);
  if (p.y - g < 1.2) decal(scorch, _p.set(p.x, g + 0.05, p.z), _n.set(0, 1, 0), 5);
}
function explode(p, own) {
  souffler(p);
  // la grenade d'un ami : c'est lui qui compte ce qu'elle casse et qui elle touche
  if (jeu.multi && own !== me) return;
  for (const b of bx) {
    if (!b.on || !b.br || b.hard) continue;
    const dx = max(0, hypot(b.x - p.x, b.z - p.z) - max(b.hx, b.hz) * 0.7),
      dd = hypot(dx, b.y - p.y);
    if (b.red) {
      if (dd < 5) pop(b, own, rnd(0.08, 0.3));
      continue;
    }
    if (dd < 2.9) casser(b, p);
  }
  ecroulements();
  for (const e of [...bots, me]) {
    if (e.dead) continue;
    const pl_ = e === me ? me.co : e.net && e.ca > 0.5,
      q = _p.set(e.p.x, e.p.y + (pl_ ? 0.35 : 1), e.p.z),
      r = q.distanceTo(p);
    if (r > 8.5 || (own && own !== e && !foe(own, e))) continue;
    _q.copy(p);
    _q.y += 0.35;
    if (r > 1.5 && !los(_q.clone(), q.clone())) continue;
    hurt(
      e,
      150 * (1 - r / 8.5) * (pl_ ? 0.65 : 1),
      own,
      p,
      false,
      'Explosion',
      V(e.p.x - p.x, 2.5, e.p.z - p.z)
        .normalize()
        .multiplyScalar(9)
    );
  }
}
function pop(b, own, t) {
  if (b.fuse) return;
  b.fuse = 1;
  apres(t, () => {
    if (!b.on) return;
    b.on = false;
    place(b);
    navDirty = 1;
    explode(V(b.x, b.y + 0.2, b.z), own);
  });
}
