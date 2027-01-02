/* ---------- la nuit : pleine lune, étoiles, lampes, guirlandes, lucioles ---------- */
// Même carte, même partie : seule la lumière change. Tout ce qui est propre à la nuit est préparé la première fois qu'elle tombe.
const // d'où vient la lumière de la lune : assez haute pour éclairer les rues, assez basse pour qu'on la voie en marchant
  LUNE = [-0.74, 0.46, -0.47];
/* ---- le ciel ---- */
const cielNuit = new T.ShaderMaterial({
  side: T.BackSide,
  depthWrite: false,
  fog: false,
  uniforms: U_CIEL,
  vertexShader: VS_CIEL,
  fragmentShader: `varying vec3 d;uniform vec3 s,f;uniform float t;${NOISE}
 void main(){vec3 n=normalize(d);float y=max(n.y,0.),an=acos(clamp(dot(n,s),-1.,1.));
 vec3 c=mix(vec3(.125,.20,.345),vec3(.030,.055,.150),smoothstep(-.02,.62,y));
 // voie lactée, un ruban de travers
 vec3 vl=normalize(vec3(.62,.34,-.70));float ru=dot(n,vl),w=exp(-ru*ru*22.);
 vec2 q=n.xz/(y+.2)*1.15+t*.006;
 if(w>.02&&y>.02){vec2 g=vec2(dot(n,normalize(cross(vl,vec3(0.,1.,0.)))),ru)*4.;float v=fb(g*1.7+2.),z=fb(g*3.4+9.);c+=vec3(.105,.125,.215)*w*smoothstep(.28,.75,v)*(1.-.75*smoothstep(.48,.66,z)*exp(-ru*ru*90.));}
 // étoiles : au plus une par case d'une grille posée sur les six faces d'un cube
 {vec3 a=abs(n);float fa=a.x>a.y&&a.x>a.z?(n.x>0.?1.:2.):a.y>a.z?3.:(n.z>0.?4.:5.);vec2 g=fa<2.5?n.yz/a.x:fa<3.5?n.xz/a.y:n.xy/a.z;float px=max(fwidth(g.x),fwidth(g.y));if(px>.02)px=.0015;
  for(int k=0;k<3;k++){float N=k==0?8.:k==1?19.:44.;vec2 i=floor(g*N),p=fract(g*N);float h=h2(i+fa*17.+float(k)*5.),h1=h2(i.yx+fa*3.+float(k)*11.+2.);if(h<(k==0?.62:k==1?.58:.55-.35*w))continue;
   vec2 o=.18+.64*vec2(h2(i+fa+4.7),h2(i+fa+9.2));float r=(k==0?.0030:k==1?.0017:.0009)*(.7+.6*h1),l=length(p-o)/N,e=(1.-smoothstep(r-px*.6,r+px*.9,l))*min(1.,r/px*1.6);
   float br=(k==0?1.:k==1?.66:.34+.42*w)*(.72+.28*sin(t*(1.3+h1*2.6)+h*40.));vec3 co=mix(vec3(.72,.83,1.),vec3(1.,.90,.74),smoothstep(.55,.95,h1));
   c+=co*e*br*smoothstep(.0,.16,y);if(k==0)c+=co*.10*exp(-l*l/(r*r*26.))*br*smoothstep(.0,.16,y);}}
 // la lueur de la lune dans l'air, et son anneau
 c+=vec3(.40,.54,.86)*(.42*exp(-an*11.)+.20*exp(-an*3.2))+vec3(.30,.38,.55)*.10*exp(-pow((an-.30)*26.,2.));
 // pleine lune : un disque un peu plus grand que nature, ses mers, ses cratères
 const float R=.062;if(an<R*1.1){vec3 u=normalize(cross(s,vec3(0.,1.,0.))),v=cross(u,s);vec2 p=vec2(dot(n,u),dot(n,v))/sin(R);float r=length(p),b=fwidth(r);
  vec2 m=p+.42*(vec2(fb(p*1.9+3.),fb(p*1.9+8.))-.5)+.10*(vec2(fb(p*7.+1.),fb(p*7.+5.))-.5);float me=0.;
  me=max(me,1.-smoothstep(.20,.30,length((m-vec2(-.34,.30))*vec2(1.,1.1))));me=max(me,1.-smoothstep(.12,.21,length(m-vec2(.12,.40))));me=max(me,1.-smoothstep(.15,.24,length((m-vec2(.32,.12))*vec2(1.1,1.))));
  me=max(me,1.-smoothstep(.10,.18,length(m-vec2(.58,.02))));me=max(me,1.-smoothstep(.24,.38,length((m-vec2(-.50,-.08))*vec2(1.2,.8))));me=max(me,1.-smoothstep(.10,.18,length(m-vec2(-.20,-.38))));me=max(me,.8*(1.-smoothstep(.08,.15,length(m-vec2(.62,.34)))));
  float g=fb(p*5.+1.);vec3 k=mix(vec3(1.,.985,.94),vec3(.60,.625,.66),me*(.35+.9*g));k*=.86+.22*g;
  // cratères rayonnants
  for(int i=0;i<4;i++){vec2 o=i==0?vec2(-.06,-.70):i==1?vec2(-.36,.02):i==2?vec2(-.62,.28):vec2(.44,-.42);float l=length(p-o),z=i==0?.075:.045;k=mix(k,vec3(1.,1.,.97),.75*(1.-smoothstep(z*.5,z,l)));k-=.05*smoothstep(z*.8,z,l)*(1.-smoothstep(z,z*1.5,l));if(i==0){float a=atan(p.y-o.y,p.x-o.x);k=mix(k,vec3(1.,1.,.97),.55*smoothstep(.35,.95,sin(a*9.+2.+l*2.)*.5+.5)*(1.-smoothstep(.1,.95,l)));}}
  k*=1.-.16*r*r;c=mix(c,k,1.-smoothstep(1.-b,1.+b*.5,r));}
 float su=max(dot(n,s),0.);
 // voile haut : la lune l'argente
 if(y>.05){float vo=fb(vec2(q.x*.55+q.y*.2,q.y*1.9)+3.);c=mix(c,mix(vec3(.17,.23,.36),vec3(.62,.72,.90),pow(su,14.)),smoothstep(.52,.82,vo)*.32*smoothstep(.05,.35,y));}
 ${NUAGES('vec3(.070,.105,.185)', 'vec3(.135,.190,.310)', 'vec3(.300,.385,.545)', 'co+=(co*.7+vec3(.10,.13,.17))*(.9*pow(su,5.)+1.9*pow(su,40.));')}
 c=mix(c,mix(vec3(.150,.225,.365),vec3(.42,.52,.72),pow(su,4.)*.6),(1.-smoothstep(0.,.17,y))*.62);
 gl_FragColor=vec4(c,1.);}`
});
/* ---- les lampes ---- */
// force, distance à moitié de lumière, portée, couleur du verre, taille du verre, halo ; tous : visible à chaque étage de son bâtiment
const SORTES_FEU = {
  rue: [2.9, 4.2, 15, '#ffd9a0', 0.36, 2.5],
  seuil: [1.35, 1.9, 8, '#ffd59a', 0.19, 1],
  mur: [2.1, 3, 11, '#ffd59a', 0.19, 1.5],
  auvent: [2.8, 3.6, 11, '#ffe6bc', 0, 2.2],
  plafond: [2.5, 2.7, 10, '#ffe0ae', 0.15, 1.05],
  chevet: [0.9, 1.5, 5, '#ffcf92', 0.2, 0.7],
  atre: [1.6, 1.7, 7, '#ff9a48', 0, 1.1],
  forge: [2.6, 2, 9, '#ff7a30', 0, 1.7],
  cierge: [0.7, 1.4, 6, '#ffd08a', 0.05, 0.5],
  fanion: [0.42, 2.2, 9, '#ffd9a0', 0.085, 0.42],
  lanterne: [2.1, 2.7, 9.5, '#ffd59a', 0.12, 1.05]
};
// guirlandes d'ampoules : [de, à, creux]. À la fin du chantier, avant la première nuit
function guirlandes(M, liste) {
  const P = [],
    I = [],
    fil = (a, b) => {
      const o = P.length / 3,
        e = 0.011;
      P.push(a[0], a[1] - e, a[2], a[0], a[1] + e, a[2], b[0], b[1] - e, b[2], b[0], b[1] + e, b[2]);
      I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
    };
  for (const [a, b, creux] of liste) {
    const l = hypot(b[0] - a[0], b[2] - a[2]),
      n = Math.round(l / 0.62),
      pt = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - creux * 4 * t * (1 - t), lerp(a[2], b[2], t)];
    for (let i = 0; i < n; i++) {
      const p = pt(i / n);
      fil(p, pt((i + 1) / n));
      if (!i) continue;
      M.ampoules.push([p[0], p[1] - 0.09, p[2]]);
      if (i % 2) M.feux.push({x: p[0], y: p[1] - 0.09, z: p[2], sorte: 'fanion'});
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  const m = new T.Mesh(g, new T.MeshBasicMaterial({color: C('#1d1f22'), side: T.DoubleSide}));
  m.matrixAutoUpdate = false;
  M.g.add(m);
  // éteintes le jour, de petites boules de verre blanc
  const v = new T.InstancedMesh(new T.SphereGeometry(0.05, 7, 5), mat({color: C('#efe8d6')}, 'uni'), M.ampoules.length);
  M.ampoules.forEach(([x, y, z], i) => {
    _o.position.set(x, y, z);
    _o.rotation.set(0, 0, 0);
    _o.scale.set(1, 1.25, 1);
    _o.updateMatrix();
    v.setMatrixAt(i, _o.matrix);
  });
  etendue(v);
  M.g.add(v);
}
// au village, au-dessus des étals et du puits
guirlandes(MC, [
  [[-5.75, 4.5, -13.2], [12.75, 4.7, -11.2], 1],
  [[-5.75, 4.5, -13.2], [12.75, 4.9, -19.6], 1.05],
  [[-5.75, 4.5, -21.6], [12.75, 4.9, -19.6], 1],
  [[-5.75, 4.5, -21.6], [2.9, 4.4, -27.4], 0.7],
  [[4.1, 4.4, 10.4], [-4.9, 4.6, 13.4], 0.6]
]);
// maison habitée ou non : la moitié des pièces sont éclairées, celles qui fument le sont toujours
const allumee = f =>
  f.sorte === 'chevet' || f.sorte === 'atre'
    ? (f.b && f.b.fume && f.sorte === 'atre') || hz(f.x, f.z, 21) < 0.4
    : f.sorte === 'plafond'
      ? !f.b || !f.b.nom || f.b.fume || hz(f.b.x, f.b.z, floor(f.y / 3) + hz(f.x, f.z, 3) * 0.4) < 0.62
      : f.sorte === 'seuil'
        ? hz(f.x, f.z, 8) < 0.72
        : true;
/* ---- l'image des lumières : 960 cases de côté, 25 cm chacune ---- */
// le niveau du sol à cet endroit, ou celui de la maison où l'on est ; zéro partout, sauf à la montagne
const niveau_ = (M, x, z) => (M.niveau ? M.niveau(x, z) : 0);
function peindreLumieres(M, feux) {
  const N = 960,
    PAS = 4,
    cas = v => floor((v + 120) * PAS),
    mur = [new Uint8Array(N * N), new Uint8Array(N * N)],
    dedans = new Uint8Array(N * N),
    E = [new Float32Array(N * N), new Float32Array(N * N), new Float32Array(N * N)];
  // ce qui arrête la lumière à hauteur d'yeux, à chaque niveau : les fenêtres la laissent sortir
  for (const e of M.bx) {
    if (!e.on || (e.porte && e.porte.o0) || (e.nom && !/armoire|etagere|cheminee|buffet/.test(e.nom))) continue;
    const niv = niveau_(M, e.x, e.z);
    for (const k of [0, 1]) {
      const y = 1.7 + k * 3 + niv;
      if (e.y - e.hy > y || e.y + e.hy < y) continue;
      const r = hypot(e.hx, e.hz);
      for (let j = max(0, cas(e.z - r)); j <= min(N - 1, cas(e.z + r)); j++)
        for (let i = max(0, cas(e.x - r)); i <= min(N - 1, cas(e.x + r)); i++) {
          const x = (i + 0.5) / PAS - 120 - e.x,
            z = (j + 0.5) / PAS - 120 - e.z;
          if (abs(x * e.c - z * e.s) < e.hx && abs(x * e.s + z * e.c) < e.hz) mur[k][j * N + i] = 1;
        }
    }
  }
  const remplir = (x0, z0, x1, z1, f = () => true) => {
    for (let j = max(0, cas(z0)); j < min(N, cas(z1)); j++)
      for (let i = max(0, cas(x0)); i < min(N, cas(x1)); i++) if (f((i + 0.5) / PAS - 120, (j + 0.5) / PAS - 120)) dedans[j * N + i] = 1;
  };
  for (const b of M.blds) remplir(b.x - b.nx, b.z - b.nz, b.x + b.nx, b.z + b.nz);
  for (const t of M.tours) remplir(t.x - t.r, t.z - t.r, t.x + t.r, t.z + t.r, (x, z) => !t.rond || hypot(x - t.x, z - t.z) < t.r);
  for (const f of feux) {
    const [force, r0, R] = SORTES_FEU[f.sorte],
      fy = f.y - niveau_(M, f.x, f.z),
      k = fy > 3.1 && f.sorte !== 'rue' && f.sorte !== 'fanion' ? 1 : 0,
      // une lampe haute éclaire par-dessus les murs bas, pas à travers les maisons
      murs = mur[k],
      ici = dedans[clamp(cas(f.z), 0, N - 1) * N + clamp(cas(f.x), 0, N - 1)],
      haut = max(0.6, ici ? 1.2 : min(3.4, fy - 1));
    for (let j = max(0, cas(f.z - R)); j <= min(N - 1, cas(f.z + R)); j++)
      for (let i = max(0, cas(f.x - R)); i <= min(N - 1, cas(f.x + R)); i++) {
        const dx = (i + 0.5) / PAS - 120 - f.x,
          dz = (j + 0.5) / PAS - 120 - f.z,
          d = hypot(dx, dz);
        if (d >= R) continue;
        let libre = 1;
        for (let q = 0.3, n = max(1, d / 0.22), h = 1 / n; q * h < 1 && libre; q++) {
          const c = cas(f.z + dz * q * h) * N + cas(f.x + dx * q * h);
          // les derniers centimètres sont le mur lui-même : sa face est éclairée
          if (murs[c] && !f.tour && d * (1 - q * h) > 0.45) libre = 0;
        }
        if (!libre) continue;
        const o = j * N + i,
          v = (force * (1 - (d / R) ** 2) ** 2) / (1 + (d * d + haut * haut) / (r0 * r0));
        if (!dedans[o]) E[2][o] += f.tour ? 0 : k ? v * 0.35 : v;
        else if (f.tous) {
          E[0][o] += v;
          E[1][o] += v * 0.7;
        } else E[k][o] += ici ? v : v * 0.5;
      }
  }
  // un léger flou : les ombres portées ont un bord doux
  const D = new Uint8Array(N * N * 4),
    flou = new Float32Array(N * N);
  E.forEach((e, q) => {
    for (let j = 1; j < N - 1; j++)
      for (let i = 1; i < N - 1; i++) {
        const o = j * N + i;
        if (!(e[o] || e[o - 1] || e[o + 1] || e[o - N] || e[o + N])) {
          flou[o] = 0;
          continue;
        }
        flou[o] =
          (e[o] * 4 + (e[o - 1] + e[o + 1] + e[o - N] + e[o + N]) * 2 + e[o - N - 1] + e[o - N + 1] + e[o + N - 1] + e[o + N + 1]) / 16;
      }
    const c = [0, 1, 3][q];
    for (let o = 0; o < N * N; o++) D[o * 4 + c] = min(255, Math.round(sqrt(min(1, flou[o] / 4)) * 255));
  });
  for (let o = 0; o < N * N; o++) D[o * 4 + 2] = dedans[o] ? 255 : 0;
  const t = new T.DataTexture(D, N, N, T.RGBAFormat);
  t.minFilter = t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}
// un point de la carte est-il éclairé ? de 0, dans le noir, à 1 ; les soldats de l'ordinateur voient mal dans le noir
function clarte(p) {
  if (!nuit_.on || !cur.lumieres) return 1;
  for (const f of fusees) if (sousFusee(f, {p})) return 1;
  const {data, width: N} = cur.lumieres.image,
    o = (clamp(floor((p.z + 120) * 4), 0, N - 1) * N + clamp(floor((p.x + 120) * 4), 0, N - 1)) * 4,
    v = max(data[o + (p.y - niveau_(cur, p.x, p.z) > 3 ? 1 : 0)], data[o + 3]) / 255;
  return min(1, v * v * 9);
}
/* ---- ce qui brille : verres, halos, lucioles ---- */
function allumerCarte(M) {
  const g = (M.lueurs = new T.Group()),
    feux = M.feux.filter(allumee);
  for (const f of feux) {
    // sans étage, la lumière d'en bas monte jusqu'à la charpente ; au clocher et au moulin, elle ne sort que par les fenêtres
    if (f.b && !(f.b.etages && f.b.etages.length)) f.tous = 1;
    f.tour = M.tours.some(t => hypot(f.x - t.x, f.z - t.z) < t.r);
  }
  M.lumieres = peindreLumieres(M, feux);
  const verres = feux.filter(f => SORTES_FEU[f.sorte][4]),
    im = new T.InstancedMesh(
      new T.SphereGeometry(0.5, 9, 6),
      new T.MeshBasicMaterial({toneMapped: false}),
      verres.length + M.ampoules.length
    ),
    poser = (i, x, y, z, t, c) => {
      _o.position.set(x, y, z);
      _o.rotation.set(0, 0, 0);
      _o.scale.setScalar(t);
      _o.updateMatrix();
      im.setMatrixAt(i, _o.matrix);
      im.setColorAt(i, C(c));
    };
  verres.forEach((f, i) => poser(i, f.x, f.y, f.z, SORTES_FEU[f.sorte][4], SORTES_FEU[f.sorte][3]));
  M.ampoules.forEach(([x, y, z], i) => poser(verres.length + i, x, y, z, 0.125, '#ffe2b0'));
  etendue(im);
  g.add(im);
  // les fenêtres allumées des immeubles, un peu moins de la moitié ; les vitrines et les baies le sont toutes
  if (M.vitres) {
    const l = M.vitres.filter(([x, y, z, , , , sur]) => sur || hz(x, z, y) < 0.42),
      v = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({toneMapped: false}), l.length);
    l.forEach(([x, y, z, a, h, ry, sur], i) => {
      _o.position.set(x + sin(ry) * 0.032, y, z + cos(ry) * 0.032);
      _o.rotation.set(0, ry, 0);
      _o.scale.set(a, h, 1);
      _o.updateMatrix();
      v.setMatrixAt(i, _o.matrix);
      const t = hz(x, y, z);
      v.setColorAt(i, C(t < 0.6 ? '#e9b264' : t < 0.85 ? '#f0cd8a' : '#c99a62').multiplyScalar((sur ? 0.62 : 0.5) + hz(z, x, y) * 0.4));
    });
    etendue(v);
    g.add(v);
  }
  // halos : un point chacun, additionné à l'image ; il s'efface quand le regard le touche presque
  const P = [],
    K = [],
    S = [],
    h = (x, y, z, c, t, a) => {
      const q = C(c);
      P.push(x, y, z);
      K.push(q.r * a, q.g * a, q.b * a);
      S.push(t);
    };
  for (const f of feux)
    if (f.sorte !== 'fanion')
      h(
        f.x,
        f.y,
        f.z,
        f.sorte === 'forge' || f.sorte === 'atre' ? '#ff6a28' : '#ff9a45',
        SORTES_FEU[f.sorte][5],
        f.sorte === 'rue' ? 0.62 : 0.42
      );
  for (const [x, y, z] of M.ampoules) h(x, y, z, '#ff9a45', 0.5, 0.55);
  const hg = new T.BufferGeometry();
  hg.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  hg.setAttribute('k', new T.Float32BufferAttribute(K, 3));
  hg.setAttribute('t', new T.Float32BufferAttribute(S, 1));
  const point = (geo, vs, fs) => {
    const m = new T.Points(
      geo,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: {h: smoke.m.material.uniforms.h, tt: gU},
        vertexShader: vs,
        fragmentShader: fs
      })
    );
    m.frustumCulled = false;
    m.renderOrder = 12;
    g.add(m);
  };
  point(
    hg,
    'attribute vec3 k;attribute float t;varying vec3 c;uniform float h;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float d=max(-m.z,.05);c=k*smoothstep(.3,1.6,d)*(1.-.75*smoothstep(40.,190.,d));m.xyz*=1.-min(.22,d*.2)/d;gl_Position=projectionMatrix*m;gl_PointSize=min(t*h*1.7/d,h*1.1);}',
    'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.,a=max(0.,1.-d);gl_FragColor=vec4(c*(a*a*a*.9+a*.16*a),1.);}'
  );
  // lucioles, là où la carte le dit ; phalènes autour des réverbères
  const L = [],
    A_ = [],
    lu = (x, y, z, r, s) => {
      L.push(x, y, z);
      A_.push(hz(x, z, 4), hz(z, x, 6), r, s);
    };
  let essais = 0;
  while (L.length < 3 * 330 && essais++ < 9000) {
    const ou = M.luciole(hz(essais, 3.7), hz(essais, 9.1), hz(essais, 5));
    if (!ou) continue;
    const [x, z] = ou;
    if (max(abs(x), abs(z)) > 104 || M.dep(x, z) || M.blds.some(b => abs(x - b.x) < b.nx + 1 && abs(z - b.z) < b.nz + 1)) continue;
    lu(x, H(x, z) + 0.45 + hz(x, z) * 1.3, z, 1, 0);
  }
  for (const f of feux) if (f.sorte === 'rue') for (let i = 0; i < 6; i++) lu(f.x + i * 0.001, f.y - 0.1, f.z, 0.5, 1);
  const lg = new T.BufferGeometry();
  lg.setAttribute('position', new T.Float32BufferAttribute(L, 3));
  lg.setAttribute('a', new T.Float32BufferAttribute(A_, 4));
  point(
    lg,
    `attribute vec4 a;varying vec3 c;uniform float h,tt;void main(){float p=a.x*6.28,q=a.y*6.28;vec3 o=a.w<.5
      ?vec3(sin(tt*.31+p)*1.6+sin(tt*.83+q)*.5,sin(tt*.47+q)*.4,cos(tt*.27+q)*1.6+cos(tt*.71+p)*.5)
      :vec3(sin(tt*(3.1+a.x)+p*3.)*(.3+.3*a.y),sin(tt*(4.3+a.y)+p)*.28,cos(tt*(3.6+a.x)+q*2.)*(.3+.3*a.y));
      vec4 m=modelViewMatrix*vec4(position+o,1.);float d=max(-m.z,.05),b=a.w<.5?pow(max(0.,sin(tt*(.55+.5*a.y)+p)),3.):.55;
      c=(a.w<.5?vec3(.78,1.,.30):vec3(1.,.86,.62))*b*(1.-smoothstep(30.,60.,d))*smoothstep(.2,1.,d);gl_Position=projectionMatrix*m;gl_PointSize=clamp((a.w<.5?.17:.05)*h*1.7/d,b*2.2,h*.1);}`,
    'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.,a=max(0.,1.-d);gl_FragColor=vec4(c*(smoothstep(.55,.85,a)+a*a*.45),1.);}'
  );
  g.visible = false;
  M.g.add(g);
}
/* ---- passer du jour à la nuit ---- */
const jour_ = {
  soleil: [sun.color.clone(), sun.intensity],
  ciel: [hemi.color.clone(), hemi.groundColor.clone(), hemi.intensity],
  main: [vsun.color.clone(), vsun.intensity],
  matiere: sky.material,
  reflets: scene.environment
};
const vhemi = vs.children.find(o => o.isHemisphereLight),
  vhemi0 = vhemi.intensity;
function preparerNuit(M) {
  if (!M.lumieres) allumerCarte(M);
  if (nuit_.reflets) return;
  // les reflets : ce même ciel, sans le disque de la lune, trop fort pour eux
  const pm = new T.PMREMGenerator(ren),
    es = new T.Scene(),
    b = new T.Mesh(
      new T.SphereGeometry(60, 24, 16),
      new T.ShaderMaterial({
        side: T.BackSide,
        uniforms: {s: {value: V(...LUNE).normalize()}},
        vertexShader: VS_CIEL,
        fragmentShader:
          'varying vec3 d;uniform vec3 s;void main(){vec3 n=normalize(d);float y=max(n.y,0.),q=max(dot(n,s),0.);gl_FragColor=vec4(mix(vec3(.105,.170,.315),vec3(.040,.075,.185),smoothstep(0.,.6,y))+vec3(.36,.48,.74)*(pow(q,5.)*.30+pow(q,50.)*.8),1.);}'
      })
    ),
    sol = new T.Mesh(new T.CircleGeometry(59, 24), new T.MeshBasicMaterial({color: C('#141a22')}));
  sol.rotation.x = -PI / 2;
  sol.position.y = -3;
  es.add(b, sol);
  nuit_.reflets = pm.fromScene(es, 0.02, 0.1, 100).texture;
}
function eclairer(m, n) {
  if (n) {
    preparerNuit(m);
    gNuit.lu.value = m.lumieres;
  }
  const J = jour_;
  gNuit.nt.value = n ? 1 : 0;
  SUN.set(...(n ? LUNE : m.sun)).normalize();
  [scene.fog.near, scene.fog.far] = n ? [60, 420] : m.fog;
  scene.fog.color.set(n ? '#16233c' : m.brume);
  U_CIEL.f.value.set(m.brume);
  U_CIEL.zn.value.set(...(m.zenith || [0.25, 0.43, 0.62]));
  sky.material = n ? cielNuit : J.matiere;
  scene.environment = vs.environment = n ? nuit_.reflets : J.reflets;
  const soleil = m.soleil ? [C(m.soleil[0]), m.soleil[1]] : J.soleil;
  sun.color.copy(n ? C('#8fb2ee') : soleil[0]);
  sun.intensity = n ? 1.15 : soleil[1];
  const ciel = m.ciel ? [C(m.ciel[0]), C(m.ciel[1]), m.ciel[2]] : J.ciel;
  hemi.color.copy(n ? C('#5876b4') : ciel[0]);
  hemi.groundColor.copy(n ? C(m.neige ? '#33415e' : '#20283c') : ciel[1]);
  hemi.intensity = n ? 0.72 : ciel[2];
  vsun.color.copy(n ? C('#9dbcf2') : J.main[0]);
  vsun.intensity = n ? 1.1 : J.main[1];
  vhemi.intensity = n ? 0.3 : vhemi0;
  post.m.uniforms.nt.value = gNuit.nt.value;
  if (m.lueurs) m.lueurs.visible = !!n;
}
nuit_.ici = true;
// les fusées en l'air éclairent tout le quartier
function lueurFusees() {
  gNuit.fz.value.forEach((v, i) => {
    const f = fusees[i];
    v.w = 0;
    if (f && nuit_.on) v.set(f.m.position.x, f.m.position.y, f.m.position.z, 1.5 * (f.vif ?? 1));
  });
}
/* ---- au menu : jouer de jour ou de nuit, gardé pour la prochaine fois ; entre amis, vaut pour la partie que l'on crée ---- */
function choisirHeure(n) {
  if (cfg.nuit !== +n) regler('nuit', +n);
  $('menu').classList.toggle('nuit', !!n);
  $('heure').textContent = n ? 'Jouer de jour' : 'Jouer de nuit';
  $('heure').setAttribute('aria-pressed', !!n);
  $(n ? 'aNuit' : 'aJour').checked = true;
  // allumer la carte prend un instant : autant le faire pendant qu'on est au menu
  if (n) setTimeout(() => cur.habitee && preparerNuit(cur), 400);
}
/* ---- la carte, choisie au même endroit et de la même façon ---- */
// nom : sur le bouton ; ici : dans une phrase ; clic : la case de la partie entre amis. Une carte de plus, c'est une ligne de plus
const CARTES = [
  {M: MC, nom: 'village', ici: 'au village', clic: 'aVillage', batir() {}},
  {M: MV, nom: 'ville', ici: 'en ville', clic: 'aVille', batir: batirVille},
  {M: MS, nom: 'station de ski', ici: 'à la station de ski', clic: 'aStation', batir: batirStation}
];
// la ville et la station se bâtissent en une ou deux secondes : on le fait au menu, une fois l'affiche à l'écran, plutôt qu'au
// départ de la partie
let chantierT = 0;
function preparerCarte() {
  clearTimeout(chantierT);
  chantierT = setTimeout(() => {
    if (state === 'play' || state === 'pause') return;
    // entre amis, c'est la carte de la partie
    const m = laCarte(net.etat === 'salle' ? net.ville : cfg.ville);
    if (m === cur) return;
    useMap(m);
    nav();
    par_ = 0;
    // la carte graphique découvre ses matières maintenant, et non à la première image de la partie
    prepare = false;
    chauffe = 0;
    if (cfg.nuit) preparerNuit(m);
  }, 350);
}
function choisirCarte(v) {
  if (cfg.ville !== v) regler('ville', v);
  const c = CARTES[v];
  $('ville').textContent = `Carte : ${c.nom}`;
  $('ville').dataset.c = v;
  $(c.clic).checked = true;
  $('ouJoue').textContent = `${c.ici[0].toUpperCase() + c.ici.slice(1)}. La zone se referme : survivez aux quatorze autres.`;
  preparerCarte();
}
$('ville').onclick = () => choisirCarte((cfg.ville + 1) % CARTES.length);
CARTES.forEach((c, v) => ($(c.clic).onchange = () => choisirCarte(v)));
$('heure').onclick = () => choisirHeure(!cfg.nuit);
choisirHeure(cfg.nuit);
