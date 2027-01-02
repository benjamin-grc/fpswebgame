/* ---------- la vitrine : une arme ou une caisse en grand ; l'ouverture est dans 79975-ouverture.js ---------- */
// Un petit monde à part, dessiné à la place du jeu pendant que l'inventaire est ouvert. Il a les mêmes lumières que l'arme en main,
// et la caméra reste à l'origine : les matières y sont donc les mêmes, et déjà prêtes.
const vit = {
  on: false,
  s: new T.Scene(),
  c: new T.PerspectiveCamera(28, 1, 0.05, 30),
  objet: new T.Group(), // ce qu'on montre
  cle: '',
  tourne: 0, // angle, vitesse, et si l'on tient l'arme
  va: 0,
  tenu: 0,
  ouv: null, // l'ouverture en cours
  t: 0,
  choc: new Sp(260, 13), // la scène tremble
  ecrase: new Sp(300, 11),
  penche: new Sp(190, 9),
  zoom: new Sp(170, 12),
  ble: new Sp(38, 3.2), // le blé couché par un choc
  base: -0.66 // où est le sol, sous l'objet
};
const LOIN = 4; // distance de l'objet
{
  const d = new T.DirectionalLight(C('#ffe6c2'), 2.3),
    p = new T.PointLight(C('#ffc070'), 0, 9, 2);
  d.position.set(-2.2, 3.4, 4);
  vit.lampe = p;
  p.position.set(0, 0, -LOIN);
  vit.s.add(d, new T.HemisphereLight(C('#dfe9ee'), C('#8a7350'), 0.85), p, vit.objet);
  vit.s.environment = vs.environment;
  const u = (vit.u = {
      t: {value: 0},
      k: {value: 1}, // largeur sur hauteur
      ray: {value: 0.35},
      nu: {value: 0},
      c: {value: new T.Color('#c9a45a')},
      ec: {value: 0}, // l'éclair
      sol: {value: -0.4}, // hauteur de l'horizon, et du pied de la caisse, entre -1 et 1
      pied: {value: -0.66},
      feu: {value: 0}, // la lumière qui sort de la caisse
      va: {value: 0}, // le blé qui se couche
      vue: {value: new T.Vector2(0, 1)}, // de combien la caméra s'est levée, et son grossissement
      im: {value: noir_}
    }),
    commun = `varying vec2 p;uniform float t,k,ray,nu,ec,sol,pied,feu,va;uniform vec3 c;uniform sampler2D im;
 float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}
 // le haut du champ, coupé aux ciseaux
 float bord(float x){return sol+.016*sin(x*2.3+.8)+.010*sin(x*5.9+2.)+.004*sin(x*17.);}\n`,
    // ce qui laisse voir dessous, mais se dessine avant les objets : three.js garderait le transparent pour la fin
    sous = (de, sur) => ({blending: T.CustomBlending, blendSrc: de, blendDst: sur}),
    // trois feuilles de papier l'une sur l'autre, derrière tout le reste
    feuille = (rang, f) => {
      const m = new T.Mesh(
        new T.PlaneGeometry(2, 2),
        new T.ShaderMaterial({
          depthTest: false,
          depthWrite: false,
          toneMapped: false,
          ...sous(T.OneFactor, T.OneMinusSrcAlphaFactor),
          uniforms: u,
          // le décor suit la caméra : il tremble et s'approche avec elle
          vertexShader:
            'varying vec2 p;uniform vec2 vue;void main(){p=position.xy/vue.y+vec2(0.,vue.x);gl_Position=vec4(position.xy,1.,1.);}',
          fragmentShader: commun + f
        })
      );
      m.frustumCulled = false;
      m.renderOrder = rang;
      vit.s.add(m);
    };
  // le ciel, le soleil et ses rayons ; puis les faisceaux qui sortent de la caisse
  feuille(
    -12,
    `void main(){vec2 q=vec2(p.x*k,p.y+.02)/min(1.,k*1.12);float r=length(q),a=atan(q.y,q.x),w=fwidth(r)*1.2;
  vec3 ciel=mix(vec3(.576,.678,.655),vec3(.095,.125,.215),nu),s=mix(ciel,c,mix(.30,.34,nu));
  float n=14.,x=fract(a/6.28318*n+t*.022),b=fwidth(a)*n*.17,ra=smoothstep(.5-b,.5,x)-smoothstep(1.-b,1.,x);
  ra*=smoothstep(3.1,.55,r);vec3 o=mix(ciel,s,ra*ray);
  // quand la caisse s'ouvre, deux ronds de lumière derrière l'arme, pour que son ombre se détache
  if(feu>.3){vec3 lu=mix(c,vec3(1.,.95,.85),.35);float z=feu*1.5+.03*sin(a*5.+1.);o=mix(o,lu,(.20+.16*nu)*(1.-smoothstep(z-w,z,r)));z*=.74;o=mix(o,lu,(.16+.20*nu)*(1.-smoothstep(z-w,z,r)));}
  float bo=.735+.018*sin(a*3.+.6)+.012*sin(a*7.+2.)+.008*sin(a*11.);
  vec3 so=mix(mix(vec3(.88,.80,.63),vec3(.72,.76,.84),nu),c,.20+.45*clamp(ray-.35,0.,1.));
  o=mix(o,o*.90,(1.-smoothstep(bo,bo+.05,length(q-vec2(-.02,-.03))))*.8);
  o=mix(o,so,1.-smoothstep(bo-w,bo,r));o=mix(o,so*1.045,1.-smoothstep(bo*.72-w,bo*.72,length(q-vec2(.01,.015))));
  if(feu>.01){vec2 d=vec2(p.x*k,p.y-pied-.16);float l=length(d),g=atan(d.y,d.x),m=0.;
   for(int i=0;i<11;i++){float f=float(i),z=h(vec2(f,3.)),e=.30+f*.254+.05*(z-.5)+.03*sin(t*(.6+z)+f*2.),y=(.028+.05*h(vec2(f,7.)))*(.8+.2*sin(t*3.+f)),n=feu*(.95+1.1*h(vec2(f,11.)));
    float v=abs(g-e)*l;m=max(m,(1.-smoothstep(y*l-.006,y*l,v))*(1.-smoothstep(n-.01,n,l+.1*sin(g*30.)*.2)));}
   o=mix(o,mix(c,vec3(1.,.95,.82),.55),m*min(.72,.35+feu*.3));}
  o+=(h(gl_FragCoord.xy)-.5)*.035;o=mix(o,vec3(.99,.95,.86),ec);gl_FragColor=vec4(o,1.);}`
  );
  // le blé, debout sur l'horizon : trois rangs, le plus loin est le plus petit et le plus pâle
  feuille(
    -11,
    `vec4 rang(float ta,float de,float pale,float f){float y=(p.y-bord(p.x*k)+.02)/ta+.33;if(y<0.||y>1.)return vec4(0.);
   float x=p.x*k/ta/4.958+de-(.020*sin(t*1.1+p.x*2.+f)+.012*sin(t*2.3+p.x*5.+f)+va*.05)*y*y;
   vec4 q=texture2D(im,vec2(x,y));q.rgb=mix(q.rgb,mix(vec3(.80,.74,.56)*q.a,vec3(.20,.25,.38)*q.a,nu),pale);return q;}
  void main(){float e=clamp(k,.75,1.6)/1.6;vec4 o=rang(.34*e,.13,.55,0.),q=rang(.42*e,.47,.25,1.7);o=q+o*(1.-q.a);q=rang(.52*e,.81,0.,3.1);o=q+o*(1.-q.a);
   if(o.a<.004)discard;o.rgb=mix(o.rgb,vec3(.99,.95,.86)*o.a,ec);gl_FragColor=o;}`
  );
  // le champ fauché, où la caisse est posée
  feuille(
    -10,
    `void main(){float x=p.x*k,g=bord(x),w=fwidth(p.y)*1.2,a=smoothstep(g+w,g,p.y);if(a<=0.)discard;
   float u=g-.11+.03*sin(x*1.3+2.)+.008*sin(x*7.),v=g-.34-.035*sin(x*1.1+.4)+.009*sin(x*6.+1.);
   vec3 A=mix(vec3(.776,.632,.372),vec3(.165,.205,.315),nu),B=mix(vec3(.822,.692,.440),vec3(.195,.238,.355),nu),D=mix(vec3(.745,.598,.345),vec3(.145,.180,.285),nu);
   vec3 o=mix(A,B,smoothstep(u+w,u,p.y));o=mix(o,D,smoothstep(v+w,v,p.y));
   // les lignes du chaume, serrées au loin
   float z=(g-p.y)*3.,li=fract(log(z+.16)*5.5+.05*sin(x*9.)),ch=step(.80,li)*step(.42,h(floor(vec2(x*(9.-min(z,1.)*4.)+floor(log(z+.16)*5.5)*3.7,log(z+.16)*5.5))));o*=1.-.075*ch;
   float l=length(vec2(x,(p.y-pied)*2.9));o=mix(o,mix(o,mix(c,vec3(1.,.93,.76),.5),.62),feu*(.55*(1.-smoothstep(.985,1.,l/.74))+.45*(1.-smoothstep(.985,1.,l/1.05))));
   o+=(h(gl_FragCoord.xy)-.5)*.035;o=mix(o,vec3(.99,.95,.86),ec*.85);gl_FragColor=vec4(o*a,a);}`
  );
  // l'ombre de la caisse sur le chaume
  const f = new T.Shape(
    [
      [-0.52, -0.5],
      [0.5, -0.53],
      [0.66, 0.1],
      [0.55, 0.56],
      [-0.5, 0.58],
      [-0.57, 0.05]
    ].map(q => new T.Vector2(...q))
  );
  vit.ombre = new T.Mesh(
    new T.ShapeGeometry(f).rotateX(-PI / 2),
    new T.MeshBasicMaterial({
      // elle assombrit ce qu'il y a dessous
      ...sous(T.ZeroFactor, T.SrcColorFactor),
      depthWrite: false,
      depthTest: false,
      toneMapped: false
    })
  );
  vit.ombre.renderOrder = -9;
  vit.ombre.rotation.order = 'XYZ';
  vit.s.add(vit.ombre);
}
// le blé de l'accueil, chargé quand on ouvre l'inventaire
const bles_ = {};
function planterBle(nuit) {
  const t = (bles_[+nuit] ||= new T.TextureLoader().load(nuit ? 'IMAGE(ble3-nuit.webp)' : 'IMAGE(ble3.webp)'));
  t.wrapS = T.RepeatWrapping;
  t.premultiplyAlpha = true;
  vit.u.im.value = t;
  vit.u.nu.value = +nuit;
}
/* éclats de bois et confettis de papier */
const miettes = {
  n: 190,
  l: [],
  i: 0,
  im: new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({side: T.DoubleSide, toneMapped: false}), 190)
};
for (let i = 0; i < miettes.n; i++) {
  miettes.im.setColorAt(i, new T.Color(1, 1, 1));
  miettes.l.push({v: 0, p: V(), d: V(), r: new T.Euler(), w: V(), s: V(1, 1, 1), air: 1});
}
miettes.im.frustumCulled = false;
vit.s.add(miettes.im);
function miette(x, y, z, vx, vy, vz, l, h, coul, air, vie) {
  const q = miettes.l[(miettes.i = (miettes.i + 1) % miettes.n)];
  q.v = vie;
  q.p.set(x, y, z);
  q.d.set(vx, vy, vz);
  q.r.set(rnd(6), rnd(6), rnd(6));
  q.w.set(sr() * 9, sr() * 9, sr() * 9);
  q.s.set(l, h, 1);
  q.air = air;
  miettes.im.setColorAt(miettes.i, C(coul));
  miettes.im.instanceColor.needsUpdate = true;
}
function volerMiettes(dt) {
  miettes.l.forEach((q, i) => {
    if (q.v > 0) {
      q.v -= dt;
      const k = exp(-q.air * dt);
      q.d.multiplyScalar(k);
      q.d.y -= 3.4 * dt;
      if (q.air > 1) q.d.x += sin(vit.t * 3 + i) * 0.7 * dt; // le papier flotte
      q.p.addScaledVector(q.d, dt);
      q.r.x += q.w.x * dt * k;
      q.r.y += q.w.y * dt * k;
      q.r.z += q.w.z * dt * k;
    }
    _o.position.copy(q.p);
    _o.rotation.copy(q.r);
    _o.scale.copy(q.s).multiplyScalar(clamp(q.v * 3, 0, 1));
    _o.updateMatrix();
    miettes.im.setMatrixAt(i, _o.matrix);
  });
  miettes.im.instanceMatrix.needsUpdate = true;
}
/* la poussière : des ronds de papier qui gonflent et s'en vont */
const bouffees = {
  n: 34,
  l: [],
  i: 0,
  im: new T.InstancedMesh(new T.CircleGeometry(1, 11), new T.MeshBasicMaterial({toneMapped: false, depthWrite: false}), 34)
};
for (let i = 0; i < bouffees.n; i++) {
  bouffees.im.setColorAt(i, new T.Color(1, 1, 1));
  bouffees.l.push({v: 0, d: 1, p: V(), u: V(), r: 0});
}
bouffees.im.frustumCulled = false;
vit.s.add(bouffees.im);
function bouffee(x, y, z, vx, vy, vz, r, vie, coul) {
  const q = bouffees.l[(bouffees.i = (bouffees.i + 1) % bouffees.n)];
  q.v = q.d = vie;
  q.p.set(x, y, z);
  q.u.set(vx, vy, vz);
  q.r = r;
  bouffees.im.setColorAt(bouffees.i, C(coul || (vit.u.nu.value ? ['#4a587e', '#5a6a94'] : ['#f0dfb4', '#e6cd95'])[bouffees.i % 2]));
  bouffees.im.instanceColor.needsUpdate = true;
}
function soufflerBouffees(dt) {
  bouffees.l.forEach((q, i) => {
    if (q.v > 0) {
      q.v -= dt;
      q.u.multiplyScalar(exp(-3.2 * dt));
      q.p.addScaledVector(q.u, dt);
    }
    const k = clamp(1 - q.v / q.d, 0, 1);
    _o.position.copy(q.p);
    _o.rotation.set(0, 0, i * 1.7);
    // gonfle vite, puis se vide
    _o.scale.setScalar(q.v > 0 ? q.r * (1 - (1 - k) ** 4) * (1 - k ** 3) : 0);
    _o.updateMatrix();
    bouffees.im.setMatrixAt(i, _o.matrix);
  });
  bouffees.im.instanceMatrix.needsUpdate = true;
}
/* ---------- les trois caisses, en morceaux qui se détachent ---------- */
// en millimètres, comme les armes ; chaque morceau : [modèle, place, d'où il part quand la caisse cède]
const boisC = ['#8d6a42', '#7d5b37', '#9a774c'].map(c => S(c, 0.72, 0.02, 'bois')),
  ferC = S('#3a4047', 0.5, 0.55),
  laitC = S('#b58a40', 0.35, 0.7),
  cuirC = S('#5b3a28', 0.75, 0.02, 'cuir'),
  tealC = S('#3f5f60', 0.62, 0.05, 'poly'),
  oliveC = S('#68704c', 0.62, 0.12, 'poly'),
  jauneC = S('#c99a3c', 0.6, 0.05, 'poly');
// le pochoir de face : une encre sombre, un épi et le nom
const pochoir = (() => {
  const faits = {};
  return (k, c) =>
    (faits[k] ||= new T.MeshBasicMaterial({
      transparent: true,
      toneMapped: false,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      map: tex(512, g => {
        g.clearRect(0, 0, 512, 512);
        g.scale(5.12, 5.12);
        const o = outils(g, 'boi');
        g.globalAlpha = 0.86;
        for (const s of k === 'l' ? [] : [-1, 1]) {
          g.save();
          g.translate(50 + s * 31, 62);
          g.rotate(s * 0.34);
          fleurs_.epi(o, 34, c, c);
          g.restore();
        }
        g.fillStyle = c;
        g.textAlign = 'center';
        g.font = '24px Gasoek,"Arial Black",sans-serif';
        g.textBaseline = 'middle';
        g.fillText(k === 'l' ? 'TETRAZZ' : 'T', 50, k === 'l' ? 50 : 47, 86);
        if (k !== 'l') {
          g.lineWidth = 2.4;
          g.strokeStyle = c;
          g.beginPath();
          g.ellipse(50, 48, 19, 19, 0, 0, 7);
          g.stroke();
        }
        // l'encre a manqué par endroits
        g.globalCompositeOperation = 'destination-out';
        g.globalAlpha = 1;
        for (let i = 0; i < 260; i++) o.rond(o.a(100), o.a(100), o.a(0.2, 0.9), '#000');
      })
    }));
})();
function construireCaisse(k) {
  const L = k === 'l' ? 480 : 430,
    H_ = k === 'l' ? 270 : 310,
    P = 320,
    g = new T.Group(),
    bouts = [],
    // f : ce qui la compose, encore à l'atelier ou déjà fait
    piece_ = (f, x, y, z, nx, ny, nz) => {
      const o = new T.Group().add(...[].concat(f).map(q => (q.fini ? q.fini() : q)));
      o.traverse(m => m.isMesh && m.geometry.attributes.us && plis(m.geometry, 36));
      encrer(o);
      const b = new T.Group();
      b.add(o);
      b.position.set(x / 1e3, y / 1e3, z / 1e3);
      b.userData = {p: b.position.clone(), n: V(nx, ny, nz), v: V(), w: V()};
      bouts.push(b);
      g.add(b);
      return b;
    },
    // une planche, le fil du bois dans sa longueur
    planche = (m, w, h, d) => {
      const x = w >= h && w >= d,
        y = !x && h >= d,
        o = new Forge().b(m, ...(x ? [d, h, w] : y ? [w, d, h] : [w, h, d]), 0, 0, 0).fini();
      o.rotation.set(y ? PI / 2 : 0, x ? PI / 2 : 0, 0);
      return o;
    },
    // la part du pochoir qui tombe sur cette planche
    marque = (b, w, h, y0, z, c) => {
      const q = new T.PlaneGeometry(w / 1e3, h / 1e3),
        uv = q.attributes.uv,
        T0 = k === 'l' ? 430 : 250;
      for (let i = 0; i < 4; i++) uv.setXY(i, 0.5 + ((uv.getX(i) - 0.5) * w) / T0, 0.5 + (y0 + (uv.getY(i) - 0.5) * h) / T0);
      // le carreau se répète : on ne garde que ce qui est dedans
      const m = new T.Mesh(q, pochoir(k, c));
      m.position.z = z / 1e3;
      m.renderOrder = 2;
      b.add(m);
    };
  if (k === 'v') {
    // planches clouées sur quatre montants
    const n = 3,
      h = (H_ - 8) / n;
    for (let i = 0; i < n; i++) {
      const y = -H_ / 2 + 4 + h * (i + 0.5),
        m = j => boisC[(i * 2 + j) % 3];
      for (const s of [1, -1]) {
        const f = new Forge();
        for (const u of [-1, 1]) for (const v of [-1, 1]) f.b(ferC, 9, 9, 4, u * (L / 2 - 34), v * h * 0.24, s * 9);
        const b = piece_([planche(m(s > 0 ? 0 : 1), L - 24, h - 7, 15), f], 0, y, s * (P / 2 - 8), 0, 0, s);
        if (s > 0) marque(b, 250, h - 8, y, 9.4, '#2b2320');
        piece_(planche(m(2), 15, h - 7, P - 42), s * (L / 2 - 8), y, 0, s, 0, 0);
      }
    }
    for (const s of [1, -1])
      for (const t of [1, -1]) piece_(planche(boisC[1], 42, H_ + 4, 42), s * (L / 2 - 16), 0, t * (P / 2 - 16), s, 0, t);
    for (let i = 0; i < 4; i++) {
      const z = -P / 2 + (P / 4) * (i + 0.5);
      piece_(planche(boisC[(i + 1) % 3], L + 8, 15, P / 4 - 6), 0, H_ / 2 + 8, z, 0, 1, 0);
    }
    for (const s of [1, -1]) {
      const f = new Forge();
      for (const t of [-1.5, -0.5, 0.5, 1.5]) f.b(ferC, 9, 4, 9, 0, 10, t * (P / 4));
      piece_([planche(boisC[0], 40, 17, P + 8), f], s * L * 0.32, H_ / 2 + 23, 0, 0, 1, 0);
    }
    piece_(planche(boisC[1], L - 20, 12, P - 20), 0, -H_ / 2 + 2, 0, 0, -1, 0);
  } else if (k === 'm') {
    // une malle peinte, sangles de cuir et coins de laiton
    const h1 = H_ * 0.62,
      h2 = H_ * 0.34;
    for (const s of [1, -1]) {
      const f = new Forge()
        .b(tealC, L - 20, h1, 16, 0, 0, 0)
        .b(boisC[1], L - 12, 20, 22, 0, h1 / 2 - 8, 0)
        .b(boisC[1], L - 12, 20, 22, 0, 8 - h1 / 2, 0);
      const b = piece_(f, 0, -H_ / 2 + h1 / 2, s * (P / 2 - 8), 0, 0, s);
      if (s > 0) marque(b, 250, h1, -H_ / 2 + h1 / 2 + 36, 9.6, '#e2d3ae');
      piece_(
        new Forge()
          .b(tealC, 16, h1, P - 36, 0, 0, 0)
          .b(cuirC, 12, 18, 120, s * 12, 30, 0)
          .b(laitC, 12, 26, 16, s * 13, 30, 56)
          .b(laitC, 12, 26, 16, s * 13, 30, -56),
        s * (L / 2 - 8),
        -H_ / 2 + h1 / 2,
        0,
        s,
        0,
        0
      );
    }
    // couvercle bombé, en trois lattes
    for (const [z, y, rx] of [
      [-P * 0.33, -12, -0.4],
      [0, 10, 0],
      [P * 0.33, -12, 0.4]
    ]) {
      const b = piece_(new Forge().b(tealC, L - 6, 18, P * 0.37, 0, 0, 0), 0, H_ / 2 - 6 + y, z, 0, 1, z / P);
      b.rotation.x = rx;
      b.userData.r0 = rx;
    }
    for (const s of [1, -1])
      piece_(new Forge().b(tealC, 16, h2 - 20, P - 40, 0, 0, 0), s * (L / 2 - 10), H_ / 2 - h2 / 2 - 8, 0, s, 0.4, 0);
    for (const s of [1, -1])
      piece_(new Forge().b(tealC, L - 34, h2 - 20, 14, 0, 0, 0), 0, H_ / 2 - h2 / 2 - 8, s * (P / 2 - 10), 0, 0.4, s);
    for (const s of [1, -1]) {
      piece_(
        new Forge()
          .b(cuirC, 34, H_ + 6, 8, 0, 0, P / 2 + 6)
          .b(cuirC, 34, 8, P - 60, 0, H_ / 2 + 19, 0)
          .b(laitC, 46, 32, 12, 0, 34, P / 2 + 9),
        s * L * 0.27,
        0,
        0,
        s * 0.5,
        0.6,
        1
      );
      for (const t of [1, -1])
        for (const v of [1, -1])
          piece_(
            new Forge().b(laitC, 46, 46, 46, 0, 0, 0),
            s * (L / 2 - 16),
            v * (H_ / 2 - 20) - (v > 0 ? 16 : 0),
            t * (P / 2 - 16),
            s,
            v,
            t
          );
    }
    piece_(new Forge().b(laitC, 58, 64, 16, 0, 0, 0).b(ferC, 12, 24, 8, 0, -6, 10), 0, 46, P / 2 + 5, 0, 0.3, 1);
  } else {
    // conteneur léger, nervuré, avec sa bande jaune
    for (const s of [1, -1]) {
      for (const u of [1, -1]) {
        const f = new Forge().b(oliveC, L / 2 - 10, H_ - 20, 15, 0, 0, 0);
        for (let i = -1; i < 2; i++) f.b(oliveC, 14, H_ - 30, 10, i * (L / 6.4), 0, s * 9);
        f.b(jauneC, L / 2 - 12, 24, 6, 0, -H_ / 2 + 46, s * 10);
        const b = piece_(f, (u * L) / 4, 0, s * (P / 2 - 8), u * 0.6, 0, s);
        if (s > 0) {
          const q = new T.Mesh(new T.PlaneGeometry(0.198, 0.1), pochoir('l', '#e6decb'));
          const uv = q.geometry.attributes.uv;
          for (let i = 0; i < 4; i++) uv.setXY(i, (u > 0 ? 0.5 : 0) + uv.getX(i) * 0.5, 0.37 + uv.getY(i) * 0.253);
          q.position.set(-u * 0.0205, 0.03, 0.0156);
          q.renderOrder = 2;
          b.add(q);
        }
      }
      piece_(
        new Forge().b(oliveC, 15, H_ - 20, P - 40, 0, 0, 0).b(jauneC, 6, 24, P - 44, s * 9, -H_ / 2 + 46, 0),
        s * (L / 2 - 8),
        0,
        0,
        s,
        0,
        0
      );
      piece_(new Forge().b(oliveC, L / 2 - 2, 15, P - 4, 0, 0, 0).b(ferC, 70, 10, 24, 0, 12, 0), (s * L) / 4, H_ / 2 - 4, 0, s * 0.5, 1, 0);
      for (const t of [1, -1]) piece_(new Forge().b(ferC, 34, H_ + 8, 34, 0, 0, 0), s * (L / 2 - 12), 0, t * (P / 2 - 12), s, 0.2, t);
    }
    piece_(new Forge().b(ferC, L - 30, 12, P - 30, 0, 0, 0), 0, -H_ / 2 + 4, 0, 0, -1, 0);
  }
  // ce qui luit à l'intérieur, et passe entre les planches
  const coeur = new T.Mesh(
    new T.BoxGeometry((L - 36) / 1e3, (H_ - 4) / 1e3, (P - 36) / 1e3),
    new T.MeshBasicMaterial({color: '#1a1310', toneMapped: false})
  );
  g.add(coeur);
  g.userData = {bouts, coeur, h: H_ / 1e3, l: L / 1e3, p: P / 1e3};
  return g;
}
// la voile du largage : des fuseaux crème et brique, et ses suspentes
function parachute() {
  const P = [],
    N = [],
    K = [],
    n = 12,
    c = [C('#c4b592'), C('#8f3d2b')],
    pt = (a, b) => [sin(b) * cos(a) * 0.36, cos(b) * 0.24, sin(b) * sin(a) * 0.36];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 4; j++) {
      const [a, b] = [(i / n) * 2 * PI, ((i + 1) / n) * 2 * PI],
        [u, v] = [(j / 4) * 1.45, ((j + 1) / 4) * 1.45],
        q = [pt(a, u), pt(b, u), pt(b, v), pt(a, u), pt(b, v), pt(a, v)],
        m = (a + b) / 2;
      for (const p of q) {
        P.push(...p);
        N.push(sin((u + v) / 2) * cos(m), cos((u + v) / 2), sin((u + v) / 2) * sin(m));
        K.push(c[i % 2].r, c[i % 2].g, c[i % 2].b);
      }
    }
  const g = new T.Group(),
    s = new T.BufferGeometry(),
    l = [];
  for (let i = 0; i < n; i++) l.push(...pt((i / n) * 2 * PI, 1.45), 0, -0.27, 0);
  s.setAttribute('position', new T.Float32BufferAttribute(l, 3));
  g.add(
    new T.Mesh(geom(P, N, K), new T.MeshStandardMaterial({vertexColors: true, roughness: 0.9, side: T.DoubleSide, flatShading: true})),
    new T.LineSegments(s, new T.LineBasicMaterial({color: '#2b2f38', toneMapped: false}))
  );
  return g;
}
/* ce qu'on montre */
function viderVitrine() {
  for (const o of [...vit.objet.children]) vit.objet.remove(o);
  vit.cle = '';
}
// une arme avec son motif, à l'échelle de la scène ; rend son groupe
function armeEnVitrine(i, id) {
  const m = modele(i, id);
  m.traverse(o => {
    o.castShadow = false;
  });
  encrer(m);
  const b = new T.Box3().setFromObject(m),
    c = b.getCenter(V()),
    g = new T.Group();
  m.position.sub(c);
  g.add(m);
  g.rotation.y = PI / 2;
  const q = new T.Group();
  q.add(g);
  q.userData.l = b.max.z - b.min.z;
  q.userData.h = b.max.y - b.min.y;
  q.userData.lame = i === FIST;
  return q;
}
// les plus longues armes tiennent dans la scène, les pistolets y restent plus petits qu'elles
function ajuster(q) {
  const l = 2 * LOIN * tan((vit.c.fov * deg) / 2) * vit.c.aspect,
    {l: long, h, lame: k} = q.userData;
  // un couteau se montre de près, sinon on n'en verrait pas le détail
  if (k) return min((l * 0.6) / long, 0.96 / max(long * 0.5, h), 6.5);
  const part = clamp((q.userData.l / 1.15) ** 0.45, 0.45, 1);
  return min((l * 0.72 * part) / q.userData.l, (1.5 * part) / (q.userData.l * 0.42), 3.4);
}
function montrerArme(i, id) {
  const cle = i + (id || '');
  if (vit.cle === cle) return;
  viderVitrine();
  vit.cle = cle;
  vit.ouv = null;
  vit.objet.add((vit.q = armeEnVitrine(i, id)));
  vit.pop = 0;
}
const caisses_ = {};
function montrerCaisse(k) {
  const cle = 'caisse' + k;
  if (vit.cle === cle && !vit.ouv) return;
  viderVitrine();
  vit.cle = cle;
  vit.ouv = null;
  const g = (caisses_[k] ||= construireCaisse(k));
  remonter_(g);
  vit.objet.add((vit.q = new T.Group().add(g)));
  vit.pop = 0;
  vit.tourne = 0.55;
  vit.va = 0;
}
// chaque morceau à sa place
function remonter_(g) {
  for (const b of g.userData.bouts) {
    b.position.copy(b.userData.p);
    b.rotation.set(b.userData.r0 || 0, 0, 0);
    b.visible = true;
  }
  g.userData.coeur.material.color.set('#1a1310');
  g.userData.coeur.visible = true;
  if (g.userData.nid) g.userData.nid.visible = false;
}
const _coul = new T.Color();
function tickVitrine(dt) {
  vit.t += dt;
  const u = vit.u,
    place = (vit.place = $('kScene').getBoundingClientRect());
  vit.c.aspect = u.k.value = max(1, place.width) / max(1, place.height);
  vit.c.updateProjectionMatrix();
  u.t.value = vit.t;
  vit.choc.up(dt);
  vit.ecrase.up(dt);
  vit.penche.up(dt);
  vit.c.zoom = 1 + vit.zoom.up(dt);
  u.va.value = vit.ble.up(dt);
  volerMiettes(dt);
  soufflerBouffees(dt);
  // on fait tourner l'arme avec la souris ; lâchée, elle finit sa course puis reprend son tour
  if (!vit.tenu) {
    vit.tourne += vit.va * dt;
    vit.va *= exp(-2.4 * dt);
  }
  const o = vit.ouv;
  if (o) tickOuverture(dt);
  else {
    u.ray.value = damp(u.ray.value, 0.35, 5, dt);
    u.ec.value = 0;
    u.feu.value = damp(u.feu.value, 0, 6, dt);
    vit.lampe.intensity = 0;
    const r = vit.rar === undefined ? '#c9a45a' : RARETES[vit.rar].c;
    u.c.value.lerp(_coul.set(r), 1 - exp(-7 * dt));
  }
  const q = vit.q;
  if (!q) return;
  // le sol : plus haut sur un écran étroit, où tout est plus petit ; et sous une arme seule, juste un horizon
  const caisse = o || vit.cle.startsWith('caisse'),
    a = vit.c.aspect,
    large = clamp((a - 0.6) / 0.6, 0, 1);
  vit.base = o ? -0.36 - 0.27 * large : -0.3 - 0.13 * large;
  const pied = vit.base / (LOIN * tan((vit.c.fov * deg) / 2));
  u.pied.value = pied;
  u.sol.value = damp(u.sol.value, caisse ? pied + 0.13 + 0.1 * large : -0.5 + 0.12 * (1 - large), 9, dt);
  vit.ombre.visible = !!caisse;
  if (caisse) poserCaisse(o, a, dt);
  else {
    vit.pop = min(1, vit.pop + dt * 3.4);
    q.scale.setScalar(ajuster(q) * (0.9 + 0.1 * retourSouple(vit.pop)));
    q.position.set(0, 0.04 + sin(vit.t * 1.3) * 0.015, -LOIN);
    q.rotation.set(0.04 + sin(vit.t * 0.7) * 0.03, vit.tourne + sin(vit.t * 0.45) * 0.26, 0);
  }
}
// la caisse, le fond posé sur le sol, et son ombre
function poserCaisse(o, a, dt) {
  const q = o ? o.q : vit.q,
    e = vit.ecrase.x,
    ouverte = o && (o.ph === 'casse' || o.ph === 'montre'),
    {l, h, p} = q.children[0].userData,
    P = 0.2; // on la voit d'un peu au-dessus
  vit.pop = min(1, (vit.pop ?? 1) + dt * 4);
  const s = (vit.q0s = min(o ? 2.2 : 1.66, 2.75 * a) * (o ? 1 : 0.85 + 0.15 * retourSouple(vit.pop))),
    m = (h / 2) * s * (1 + e),
    y = o ? max(0, o.y) : 0,
    tour = ouverte ? o.yaw : vit.tourne;
  q.scale.set(s * (1 - e * 0.5), s * (1 + e), s * (1 - e * 0.5));
  q.position.set(0, vit.base + m * cos(P) + y, -LOIN + m * sin(P));
  q.rotation.set(P, tour, (o && o.ph === 'tombe' ? q.rotation.z : 0) + (ouverte ? 0 : vit.penche.x * 0.35));
  // de haut, l'ombre est petite et pâle
  const k = min(1, y / 2);
  vit.ombre.position.set(0, vit.base, -LOIN);
  vit.ombre.rotation.set(P, tour, 0);
  vit.ombre.scale.set(l * s * 1.2 * (1 - k * 0.45), 1, p * s * 1.25 * (1 - k * 0.45));
  vit.ombre.material.color.setRGB(1, 1, 1).lerp(C('#a58a6c'), (ouverte ? 0.5 : 1) * (1 - k * 0.8));
}
// la scène occupe la place que lui laisse la page
function dessinerVitrine() {
  const r = vit.place,
    w = max(1, r.width),
    h = max(1, r.height),
    nt = gNuit.nt.value,
    oeil = gOeil.oeil.value.clone();
  vit.c.position.set(0, 0, 0);
  vit.c.rotation.set(vit.choc.x * 0.006, 0, vit.choc.x * 0.008);
  vit.u.vue.value.set((vit.choc.x * 0.006) / tan((vit.c.fov * deg) / 2), vit.c.zoom);
  // la lumière du lieu où l'on a laissé sa partie n'a rien à faire ici
  gNuit.nt.value = 0;
  ren.setRenderTarget(null);
  ren.clear();
  ren.setViewport(r.left, innerHeight - r.bottom, w, h);
  ren.render(vit.s, vit.c);
  ren.setViewport(0, 0, innerWidth, innerHeight);
  gNuit.nt.value = nt;
  gOeil.oeil.value.copy(oeil);
}
