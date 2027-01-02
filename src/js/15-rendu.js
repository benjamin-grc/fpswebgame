/* ---------- rendu ---------- */
const cv = $('gl'),
  ren = new T.WebGLRenderer({canvas: cv, antialias: true, powerPreference: 'high-performance'});
ren.setPixelRatio(min(devicePixelRatio || 1, 1.6));
ren.outputEncoding = T.sRGBEncoding;
ren.toneMapping = T.LinearToneMapping;
ren.toneMappingExposure = 0.46;
ren.shadowMap.enabled = true;
ren.shadowMap.type = T.PCFSoftShadowMap;
ren.autoClear = false;
ren.shadowMap.autoUpdate = false; // voir ombres() : une image sur deux suffit
const scene = new T.Scene(),
  vs = new T.Scene(),
  cam = new T.PerspectiveCamera(78, 1, 0.08, 900),
  vc = new T.PerspectiveCamera(52, 1, 0.01, 120);
// lire le compte rendu de chaque matière fait attendre la carte graphique : seulement pendant les essais
ren.debug.checkShaderErrors = !!navigator.webdriver;
// three.js recalcule à chaque image la place de tout ce qui existe : armes rangées, butin des maisons d'à côté, soldats hors champ…
// ici, ce qui est caché attend d'être montré (sa place est recalculée à ce moment-là, dans la même image)
{
  const normal = T.Object3D.prototype.updateMatrixWorld,
    maj = (o, force) => {
      if (!o.visible) return;
      if (o.updateMatrixWorld !== normal) return o.updateMatrixWorld(force);
      if (o.matrixAutoUpdate) o.updateMatrix();
      if (o.matrixWorldNeedsUpdate || force) {
        o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
        o.matrixWorldNeedsUpdate = false;
        force = true;
      }
      for (const c of o.children) maj(c, force);
    };
  for (const s of [scene, vs])
    s.updateMatrixWorld = force => {
      for (const c of s.children) maj(c, force);
    };
}
cam.rotation.order = 'YXZ';
const FOG = '#c3c2b4';
scene.fog = new T.Fog(FOG, 45, 330);
const SUN = V(-0.62, 0.42, -0.5).normalize();
const sun = new T.DirectionalLight(C('#ffd5a0'), 2.75);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.05;
{
  const s = sun.shadow.camera;
  s.left = s.bottom = -52;
  s.right = s.top = 52;
  s.near = 1;
  s.far = 260;
}
const hemi = new T.HemisphereLight(C('#b4c8e2'), C('#8c7a62'), 1.02);
scene.add(sun, sun.target, hemi);
const vsun = new T.DirectionalLight(C('#ffe6c2'), 2.6);
vs.add(vsun, new T.HemisphereLight(C('#cfe2ee'), C('#6d6047'), 0.55));
const flashL = new T.PointLight(C('#ffc070'), 0, 16, 2),
  vflash = new T.PointLight(C('#ffc070'), 0, 2.4, 2);
scene.add(flashL);
vs.add(vflash);
const boomL = new T.PointLight(C('#ff9a4a'), 0, 40, 2);
scene.add(boomL);
const NOISE = `float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.;a*=.5;}return s;}`;
const U_CIEL = {
    s: {value: SUN},
    t: {value: 0},
    f: {value: new T.Color(FOG)},
    zn: {value: new T.Vector3(0.36, 0.55, 0.68)}
  },
  VS_CIEL = 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  // les nuages, les mêmes jour et nuit ; bas, haut, bord : du ventre à la crête ; pres : ce que devient leur couleur près de l'astre
  NUAGES = (bas, haut, bord, pres) => `
  // l'effilochage coûte cher : on ne le calcule qu'à portée d'un nuage
  vec2 wa=vec2(9.);float ef=0.;
  float A=atan(n.z,n.x)/6.28319+.5+t*.00035,e=n.y/max(length(n.xz),.05),as=atan(s.z,s.x);for(int L=0;L<2;L++){float N=L==0?8.:6.,x=A*N+(L==0?0.:.37),i=floor(x),fx=x-i;for(int k=-1;k<2;k++){float id=mod(i+float(k),N),h=h2(vec2(id,float(L)*7.+1.3)),h1=h2(vec2(id,float(L)*3.+5.1));if(h<(L==0?.2:.4))continue;
   float S=L==0?.17+.13*h1:.13+.09*h1,b=L==0?.10+.12*h:.46+.34*h,dx=(fx-float(k)-.5-(h1-.5)*.4)*6.28319/N;vec2 p=vec2(dx*.82,(e-b)/(1.+e*e*.5)*1.55)/S;if(abs(p.x)>2.62||p.y<-.86||p.y>1.96)continue;
   if(wa.x>8.){wa=vec2(fb(q*2.6+1.7),fb(q+s.xz*.18))-.5;ef=fb(q*6.5)-.5;}
   p+=wa*vec2(.42,.3);if(abs(p.x)>2.4||p.y<-.7||p.y>1.8)continue;
   float d=9.,l1=9.,l2=9.,sx=clamp(sin(as-(A*6.28319-3.14159))*2.,-1.,1.);for(int m=0;m<7;m++){float u=float(m)/6.*2.-1.,g=h2(vec2(id+float(m)*1.7,float(L)+2.)),r=(.26+.32*(1.-u*u))*(.75+.45*g);vec2 ce=vec2(u*(1.35+.35*h1),(1.-u*u)*(.28+.2*g)+.05);float w=length((p-ce)*vec2(.88,1.))-r;d=min(d,w);l1=min(l1,length((p-ce-vec2(sx*.14,.15))*vec2(.88,1.))-r*.9);l2=min(l2,length((p-ce-vec2(sx*.28,.3))*vec2(.88,1.))-r*.66);}
   float be=-(p.y+ef*.16);d=max(d+ef*.3,be);float a=.011/S,m=1.-smoothstep(-a,a,d);vec3 co=mix(${bas},${haut},1.-smoothstep(-.12,.10,l1+ef*.25));co=mix(co,${bord},1.-smoothstep(-.12,.10,l2+ef*.25));${pres}c=mix(c,co,m*(.94-.25*smoothstep(-.1,0.,d)));}}`;
const sky = new T.Mesh(
  new T.SphereGeometry(600, 32, 20),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: U_CIEL,
    vertexShader: VS_CIEL,
    fragmentShader: `varying vec3 d;uniform vec3 s,f,zn;uniform float t;${NOISE}
 void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(f,zn,smoothstep(.0,.55,y));
 float su=max(dot(n,s),0.);c+=vec3(1.,.72,.4)*(pow(su,6.)*.22+pow(su,60.)*.35)+vec3(1.,.95,.85)*smoothstep(.9982,.9986,su);
 vec2 q=n.xz/(y+.2)*1.15+t*.006;
 {float q=dot(n,s);c=mix(c,vec3(1.,.93,.78),.22*smoothstep(.985,.9999,q));c=mix(c,vec3(1.,.985,.88),smoothstep(.9981,.9984,q));}
 { // voile haut, puis cumulus étirés aux bords effilochés, base dans l'ombre
  if(y>.06){float vo=fb(vec2(q.x*.55+q.y*.2,q.y*1.9)+3.);c=mix(c,vec3(.93,.90,.86),smoothstep(.5,.8,vo)*.22*smoothstep(.06,.4,y));}
${NUAGES('vec3(.60,.63,.70)', 'vec3(.79,.785,.79)', 'vec3(.965,.925,.86)', 'co=mix(co,co*vec3(1.06,.96,.82)+vec3(.05,.02,0.),.6*pow(su,3.));')}
  c=mix(c,mix(f,vec3(1.,.86,.66),pow(su,4.)*.7),(1.-smoothstep(0.,.2,y))*.55);}
 gl_FragColor=vec4(c,1.);}`
  })
);
// dessiné après tout ce qui est opaque : sous un toit ou derrière une colline, ses nuages ne coûtent plus rien
sky.renderOrder = 10;
scene.add(sky);
{
  const pm = new T.PMREMGenerator(ren),
    es = new T.Scene();
  es.add(sky.clone());
  es.children[0].scale.setScalar(0.1);
  const g = new T.Mesh(new T.CircleGeometry(59, 24), new T.MeshBasicMaterial({color: C('#8a7a58')}));
  g.rotation.x = -PI / 2;
  g.position.y = -3;
  es.add(g);
  const e = pm.fromScene(es, 0.02, 0.1, 100).texture;
  scene.environment = e;
  vs.environment = e;
  // les reflets gardent ce premier ciel ; celui qu'on voit est plus profond
  sky.material.uniforms.zn.value.set(0.25, 0.43, 0.62);
}
/* matière commune : grain triplanaire en coordonnées monde */
function tex(n, fn) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  fn(c.getContext('2d'), n);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const grain = tex(256, (g, n) => {
  const im = g.createImageData(n, n),
    v = [4, 8, 16, 32, 64, 128].map(k => [k, Float32Array.from({length: k * k}, R)]);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let s = 0,
        a = 0.34,
        w = 0;
      for (const [k, t] of v) {
        const u = (x / n) * k,
          q = (y / n) * k,
          i = floor(u),
          j = floor(q),
          f = ss(u - i),
          h = ss(q - j),
          i1 = (i + 1) % k,
          j1 = (j + 1) % k;
        s += a * lerp(lerp(t[j * k + i], t[j * k + i1], f), lerp(t[j1 * k + i], t[j1 * k + i1], f), h);
        w += a;
        a *= 0.8;
      }
      const o = (y * n + x) * 4,
        z = clamp((s / w - 0.5) * 2.4 + 0.5, 0, 1) * 255;
      im.data[o] = im.data[o + 1] = im.data[o + 2] = z;
      im.data[o + 3] = 255;
    }
  g.putImageData(im, 0, 0);
});
// du bruit doux : le filtrer finement en biais coûterait la moitié du calcul des matières sans que rien ne se voie
grain.anisotropy = 1;
const L3 = c => {
  const k = C(c);
  return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`;
};
// sol du village : chemins, place pavée et berge aux bords nets, lus dans une carte de distances
const SOL = `{vec4 so=texture2D(sm,(wQ.xz+120.)/240.);float n1=G_(wQ.xz*.045)-.5,n2=G_(wQ.xz*.23)-.5,aw=1.-smoothstep(20.,60.,length(vViewPosition));
  float rd=so.r*4.-2.+n1*.9+n2*.22,pl=so.g*4.-2.+n2*.3,lc=so.b*.4+.8+n1*.03,aa=max(fwidth(rd),.02),ap=max(fwidth(pl),.02),al=max(fwidth(lc),.002);
  // herbe : grandes taches et petites touffes dessinées
  {float se=G_(wQ.xz*.019+2.)*.6+G_(wQ.xz*.09)*.4,fi=G_(wQ.xz*.6);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.29,.115),.55*smoothstep(.5,.72,se)*(1.-so.a));diffuseColor.rgb*=(.80+.22*fi)*(1.-.12*smoothstep(.55,.8,G_(wQ.xz*.05+7.)));}
  {float ta=smoothstep(.02,.05,G_(wQ.xz*.03)-.56);diffuseColor.rgb*=1.+.09*ta*(1.-so.a);vec2 c=wQ.xz/.8,i=floor(c),f=fract(c)-.5;float h=hp_(vec3(i,2.));vec2 o=(vec2(hp_(vec3(i,4.)),hp_(vec3(i,6.)))-.5)*.5;vec2 p=f-o;float an=h*6.28,q=1e3;for(int k=-1;k<2;k++){float b=an+float(k)*.55;vec2 d=vec2(cos(b),sin(b)),r=vec2(dot(p,d)-.12,dot(p,vec2(-d.y,d.x)));q=min(q,length(r*vec2(1.,3.4))-.13);}float tw=max(fwidth(c.x),.01);diffuseColor.rgb*=1.-(h>.45?.13:-.1)*(1.-smoothstep(-tw*2.,tw*2.,q))*step(.3,h)*aw*(1.-so.a);}
  // chemin : liseré d'herbe foncée, terre, milieu tassé plus clair, cailloux ; rien à calculer là où il n'y en a pas
  if(rd<.36+aa){diffuseColor.rgb*=1.-.17*(1.-smoothstep(-aa,aa,rd-.34));
  vec3 t_=mix(${L3('#e3b676')},${L3('#f0cd92')},1.-smoothstep(-aa,aa,rd+.62+n2*.5));t_*=.97+.06*g3;
  t_*=vec3(.80,.765,.71);t_*=.84+.24*G_(wQ.xz*.21)+.08*G_(wQ.xz*1.1);t_*=1.-.2*(1.-smoothstep(.05,.16,abs(rd+.95+n2*.25)));t_=mix(t_,vec3(.17,.12,.07),.5*smoothstep(.68,.8,G_(wQ.xz*.12+4.)));
  {vec2 c=wQ.xz/1.25,i=floor(c),f=fract(c)-.5;float h=hp_(vec3(i,3.));if(h>.55){vec2 o=(vec2(hp_(vec3(i,5.)),hp_(vec3(i,9.)))-.5)*.6,p=(f-o)*vec2(1.,1.45);float d=length(p)-.085*h,w=max(fwidth(c.x),.008);t_=mix(t_,t_*.8,(1.-smoothstep(-w,w,length(p-vec2(.015,.03))-.09*h))*aw);t_=mix(t_,mix(${L3('#f7ead0')},${L3('#d9c3a0')},fract(h*17.)),(1.-smoothstep(-w,w,d))*aw);}}
  diffuseColor.rgb=mix(diffuseColor.rgb,t_,1.-smoothstep(-aa,aa,rd));}
  // place : pavés arrondis en rangs décalés
  if(pl<.32+ap){float a1=.26;vec2 p=mat2(cos(a1),sin(a1),-sin(a1),cos(a1))*wQ.xz,z=vec2(1.05,.78),q=p/z;q.x+=.5*mod(floor(q.y),2.)+.12*sin(floor(q.y)*2.3);vec2 id=floor(q),f=(fract(q)-.5)*z,e=abs(f)-z*.5+vec2(.21);float d=length(max(e,0.))-.165,w=max(fwidth(p.x)+fwidth(p.y),.015)*.8,h=hp_(vec3(id,8.));
   vec3 pv=mix(${L3('#e6d8bb')},${L3('#cbbb9c')},h);pv=mix(pv,${L3('#e9bfa0')},step(.86,h));pv=mix(pv,${L3('#b9c6cc')},step(h,.12));pv*=1.05-.12*smoothstep(-.12,0.,d);vec3 jo=${L3('#a48f70')};vec3 c=mix(jo,pv,1.-smoothstep(-w,w,d));c=mix(mix(jo,${L3('#dccdb0')},.72),c,clamp(1.6-w*7.,0.,1.));
   diffuseColor.rgb*=1.-.17*(1.-smoothstep(-ap,ap,pl-.3))*step(rd,1e3);diffuseColor.rgb=mix(diffuseColor.rgb,c,1.-smoothstep(-ap,ap,pl));}
  // berge
  if(lc<1.1+al){vec3 s_=mix(${L3('#f3dca6')},${L3('#dcb877')},1.-smoothstep(-al,al,lc-1.012));diffuseColor.rgb*=1.-.15*(1.-smoothstep(-al,al,lc-1.09));diffuseColor.rgb=mix(diffuseColor.rgb,s_,1.-smoothstep(-al,al,lc-1.072));}}`;
// sol de la station : poudreuse, piste damée, neige tassée des rues, glace, roche ; lu dans une carte de distances (4659-station.js) :
// r, le bord des rues ; g, le bord des pistes damées ; b, le bord de la glace ; a, le bord de la place déneigée
const SOLN = `{vec4 so=texture2D(sm,(wQ.xz+120.)/240.);float di=length(vViewPosition),pr=1.-smoothstep(18.,55.,di),n1=G_(wQ.xz*.045)-.5,n2=G_(wQ.xz*.23)-.5,n3=G_(wQ.xz*.9)-.5;
  vec3 nn=normalize(wN);
  float rd=so.r*4.-2.+n1*.8+n2*.3,pi_=so.g*8.-4.+n1*1.4,gl=so.b*4.-2.+n2*.25,pl=so.a*4.-2.+n1*.4+n2*.2;
  // poudreuse : de longues vagues sculptées par le vent, des creux bleutés
  float va=G_(vec2(wQ.x*.07+wQ.z*.02,wQ.z*.02-wQ.x*.006));
  vec3 c=vec3(.765,.81,.885)*(.93+.12*va+.08*n3);c=mix(c,vec3(.60,.69,.84),.42*smoothstep(.52,.78,va));
  // piste damée : velours côtelé dans le sens de la pente, traces de skis
  {float a=1.-smoothstep(-.9,.3,pi_),s=sin(wQ.x*34.+n2*1.2);vec3 d=vec3(.80,.845,.91)*(1.+.045*s*(1.-smoothstep(5.,17.,di)));
   for(int i=0;i<3;i++){float f=float(i),x=wQ.x*(.33+f*.05)+f*3.7+2.1*sin(wQ.z*(.10+f*.025)+f*2.),e=abs(fract(x)-.5)/(.33+f*.05),h=hp_(vec3(floor(x),f,3.)),w=max(fwidth(wQ.x),.012);if(h>.35)d*=1.-.17*pr*(1.-smoothstep(.02,.03+w,abs(e-.09)));}
   c=mix(c,d,a);}
  // rues : neige tassée et salie par les roues, avec deux ornières
  {float a=1.-smoothstep(-.25,.25,rd);vec3 d=mix(vec3(.735,.765,.81),vec3(.60,.62,.655),smoothstep(-.1,.45,n1+n2*.6));float o=1.-smoothstep(.12,.34,abs(rd+1.05+n2*.3));d=mix(d,vec3(.50,.505,.52),.55*o);d*=.92+.16*n3*pr+.06;c*=1.-.12*(1.-smoothstep(-.1,.7,rd));c=mix(c,d,a);}
  // la place : des dalles déneigées, de la neige dans les joints et par plaques
  {float a=1.-smoothstep(-.12,.12,pl);if(a>0.){vec2 z=vec2(1.15,.78),q=wQ.xz/z;q.x+=.5*mod(floor(q.y),2.);vec2 f=(fract(q)-.5)*z,e=abs(f)-z*.5;float d=max(e.x,e.y),w=max(fwidth(wQ.x)+fwidth(wQ.z),.012),h=hp_(vec3(floor(q),4.));
   vec3 k=mix(vec3(.37,.355,.34),vec3(.49,.465,.435),h)*(.9+.2*n3);k=mix(k,vec3(.79,.83,.90),smoothstep(-.05-w,-.02,d)*(1.-smoothstep(14.,40.,di))*.9);k=mix(k,vec3(.80,.84,.91),smoothstep(.06,.14,n1*.9+n2*.5));c=mix(c,k,a);}}
  // glace : bleue, rayée, avec des bulles et des fissures claires
  {float a=1.-smoothstep(-.06,.06,gl);if(a>0.){float fi=abs(G_(wQ.xz*.05+2.)-.5),f2=abs(G_(wQ.xz*.13+7.)-.5);vec3 k=mix(vec3(.36,.56,.68),vec3(.55,.73,.82),G_(wQ.xz*.08));k=mix(k,vec3(.86,.93,.97),.75*(1.-smoothstep(.002,.012,fi))+.45*pr*(1.-smoothstep(.001,.008,f2)));float ra=G_(vec2(wQ.x*.9+wQ.z*.5,wQ.z*.03))*G_(vec2(wQ.x*.05,wQ.z*1.3-wQ.x*.7));k*=1.+.28*pr*smoothstep(.30,.5,ra);k=mix(k,vec3(.83,.88,.95),smoothstep(.10,.24,n1+n2*.4));c=mix(c,k,a);}}
  // là où c'est trop raide, la neige ne tient pas
  {float r_=smoothstep(.70,.60,nn.y+n2*.1+n3*.08);vec3 k=mix(vec3(.17,.18,.21),vec3(.33,.345,.38),G_(vec2(wQ.x*.1+wQ.z*.1,wQ.y*.55)))*(.85+.3*n3);c=mix(c,k,r_);}
  // paillettes au soleil, de près
  {vec2 g=wQ.xz*26.;float h=hp_(vec3(floor(g),7.)),l=length(fract(g)-.5);c+=vec3(.5)*step(.985,h)*(1.-smoothstep(.1,.3,l))*(1.-smoothstep(5.,13.,di))*(.35+.65*fract(h*91.+dot(cameraPosition.xz,vec2(1.7,2.3))));}
  diffuseColor.rgb=c;}`;
// les matières de la ville : uv_ est la position sur la face, a_ dit de quel côté elle regarde, g1 à g3 du bruit doux.
// de loin, les joints s'effacent (pv_) : trop fins, ils scintilleraient
const JOINT = `float pv_=1.-smoothstep(12.,46.,length(vViewPosition));`;
const SOLV = {
  asphalte: `diffuseColor.rgb*=.84+.3*g2*g1+.12*G_(uv_*2.3);{float r_=abs(G_(uv_*.055+3.)-.5),p_=smoothstep(.60,.612,G_(uv_*.033+7.));diffuseColor.rgb*=1.-.12*p_;diffuseColor.rgb*=1.-.3*(1.-smoothstep(.0,.006,r_))*(1.-smoothstep(20.,50.,length(vViewPosition)));}`,
  dalle: `${JOINT}{vec2 z=vec2(1.2,.8),q=uv_/z;q.x+=.5*mod(floor(q.y),2.);vec2 f=(fract(q)-.5)*z,e=abs(f)-z*.5;float d=max(e.x,e.y),w=max(fwidth(uv_.x)+fwidth(uv_.y),.012),h=hp_(vec3(floor(q),4.));diffuseColor.rgb*=.9+.13*h*pv_+.1*g2;diffuseColor.rgb*=1.-.34*pv_*smoothstep(-.02-w,-.012,d);}`,
  pave: `${JOINT}{float a1=.0;vec2 z=vec2(.62,.42),q=uv_/z;q.x+=.5*mod(floor(q.y),2.)+.1*sin(floor(q.y)*2.3);vec2 id=floor(q),f=(fract(q)-.5)*z,e=abs(f)-z*.5+vec2(.11);float d=length(max(e,0.))-.085,w=max(fwidth(uv_.x)+fwidth(uv_.y),.01),h=hp_(vec3(id,2.));vec3 k=diffuseColor.rgb*(.84+.3*h);k=mix(k,k*vec3(1.08,.95,.86),step(.8,h));diffuseColor.rgb=mix(diffuseColor.rgb*.94,mix(k,diffuseColor.rgb*.6,smoothstep(-w,w,d)),pv_);diffuseColor.rgb*=.92+.16*g1;}`,
  gazon: `{float t_=G_(uv_*.09),u_=G_(uv_*.6),v_=G_(uv_*2.6);diffuseColor.rgb*=.78+.26*t_+.2*u_*v_;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.30,.12),.5*smoothstep(.56,.74,G_(uv_*.05+4.)));}`,
  gravier: `diffuseColor.rgb*=.80+.18*G_(uv_*3.1)+.2*G_(uv_*.21)+.08*g3;`,
  enduit: `diffuseColor.rgb*=.80+.2*g1+.1*g2+.08*G_(uv_*2.1);if(a_.y<.6){float co=G_(vec2(uv_.x*.62,uv_.y*.035));diffuseColor.rgb*=1.-.13*smoothstep(.55,.85,co);diffuseColor.rgb*=.86+.14*smoothstep(0.,1.1,wQ.y);}diffuseColor.rgb*=1.-.1*smoothstep(.5,.72,G_(uv_*.05+2.));`,
  brique: `${JOINT}{vec2 b=uv_/vec2(.44,.145);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float w=max(fwidth(b.x)+fwidth(b.y),.02),j=smoothstep(.0,.05+w*.4,f.x)*smoothstep(.0,.13+w*.4,f.y),h=hp_(vec3(floor(b),5.));diffuseColor.rgb*=mix(.93,mix(1.,.72+.5*h,j),pv_*.8);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.36,.30),(1.-j)*pv_*.55);diffuseColor.rgb*=.86+.2*g1;}`,
  zinc: `${JOINT}if(a_.y<.98){float h=a_.x>a_.z?wQ.z:wQ.x,f=abs(fract(h/.62)-.5)*.62,w=max(fwidth(h),.01);diffuseColor.rgb*=1.+.22*pv_*(smoothstep(.27-w,.285,f)-1.6*smoothstep(.293-w,.302,f));}diffuseColor.rgb*=.82+.3*G_(uv_*vec2(.3,.12))+.06*g2;`,
  ardoise: `${JOINT}{float hx=a_.x>a_.z?wQ.z:wQ.x,rw=floor(wQ.y/.2),f=fract(wQ.y/.2),cx=hx/.3+mod(rw,2.)*.5,h=hp_(vec3(floor(cx),rw,1.)),u=fract(cx);diffuseColor.rgb*=mix(.95,(.78+.36*h)*(1.-.34*smoothstep(.8,1.,1.-f)*1.)*(1.-.25*(1.-smoothstep(.0,.07,u))),pv_);diffuseColor.rgb*=.86+.24*g1;}`,
  verre: `diffuseColor.rgb*=.72+.5*G_(vec2(uv_.x*.13+uv_.y*.09,uv_.y*.05));`,
  neige: `diffuseColor.rgb*=.90+.10*G_(uv_*.6)+.06*g1;`,
  solneige: ` `,
  sapin: `diffuseColor.rgb*=.80+.34*G_(wP.xz*1.3+wP.y*.9);`
};
// abri : sous terre, où le soleil n'entre pas ; sans cela, il passerait par les coutures des ombres
function mat(o, kind) {
  const {sol, abri, ...q0} = o,
    m = new T.MeshStandardMaterial(Object.assign({roughness: 0.93, metalness: 0, envMapIntensity: 0.55}, q0));
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, gNuit);
    s.uniforms.gr = {value: grain};
    if (sol) s.uniforms.sm = sol;
    if (kind === 'feuille') s.uniforms.tt = gU;
    s.vertexShader =
      (kind === 'feuille' ? 'uniform float tt;\n' : '') +
      'varying vec3 wP,wN;\n' +
      s.vertexShader
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
  ${
    kind === 'feuille'
      ? `
  #ifdef USE_INSTANCING
  {vec3 i_=instanceMatrix[3].xyz;float v_=sin(tt*1.15+i_.x*.35+i_.z*.2)+.5*sin(tt*2.3+i_.z*.6+position.y*2.);transformed+=vec3(v_*.035,sin(tt*1.9+i_.x+position.x*2.)*.02,v_*.022)*(1.+position.y*.6);}
  #endif`
      : ''
  }`
        )
        .replace(
          '#include <fog_vertex>',
          `#include <fog_vertex>
  vec4 q_=vec4(transformed,1.);vec3 n_=objectNormal;
  #ifdef USE_INSTANCING
  q_=instanceMatrix*q_;n_=mat3(instanceMatrix)*(n_/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));
  #endif
  wP=(modelMatrix*q_).xyz;wN=mat3(modelMatrix)*n_;`
        );
    if (kind === 'feuille')
      s.fragmentShader = s.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n{vec3 vd_=normalize(vViewPosition);normal=normalize(vNormal);normal=normalize(normal+vd_*max(0.,.3-dot(normal,vd_)));}'
      );
    s.fragmentShader =
      (sol ? 'uniform sampler2D sm;\n' : '') +
      'uniform sampler2D gr;varying vec3 wP,wN;\n' +
      HASH +
      LUEUR +
      `float G_(vec2 p){return texture2D(gr,p).r;}\n` +
      s.fragmentShader
        .replace(
          '#include <emissivemap_fragment>',
          abri
            ? // sous terre, il fait le même jour gris à toute heure
              '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.60,.56,.48)*nt;'
            : kind === 'verre'
              ? // un vitrail, éclairé de l'intérieur : le verre brille, pas la pierre ni le plomb
                ECLAT('wP', 'normalize(wN)') +
                '\n{float a=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),b=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));totalEmissiveRadiance+=diffuseColor.rgb*nt*3.4*smoothstep(.5,.7,(a-b)/max(a,.001))*smoothstep(.03,.08,a);}'
              : ECLAT('wP', 'normalize(wN)')
        )
        .replace(
          '#include <map_fragment>',
          `
  vec3 a_=abs(normalize(wN)),wQ=wP;
  vec2 uv_=a_.y>.6?wQ.xz:(a_.x>a_.z?wQ.zy:wQ.xy);
  float g1=G_(uv_*.11),g2=G_(uv_*.73),g3=G_(uv_*.021);g1=mix(.5,g1,.2);g2=mix(.5,g2,.12);g3=mix(.5,g3,.5);
  ${
    SOLV[kind]
      ? SOLV[kind]
      : kind === 'uni'
        ? 'diffuseColor.rgb*=.8+.4*g1;'
        : kind === 'feuille'
          ? `
  {float ew=1.-smoothstep(16.,42.,length(vViewPosition));vec2 c=uv_/.46;c.x+=.5*mod(floor(c.y),2.);vec2 i=floor(c),f=fract(c)-.5;float h=hp_(vec3(i,1.)),an=h*6.28+.6;vec2 p=f-(vec2(hp_(vec3(i,4.)),hp_(vec3(i,6.)))-.5)*.34;p=vec2(cos(an)*p.x+sin(an)*p.y,cos(an)*p.y-sin(an)*p.x);float q=length(vec2(p.x,p.y*(2.1+1.6*p.x)))-.26,w=max(fwidth(c.x)+fwidth(c.y),.02)*.6;diffuseColor.rgb*=1.+(h>.42?.17:-.15)*(1.-smoothstep(-w,w,q))*step(.16,h)*ew;}
  `
          : kind === 'rib'
            ? 'if(a_.y<.6){float r_=sin((a_.x>a_.z?wQ.z:wQ.x)*15.);diffuseColor.rgb*=.8+.24*smoothstep(-.5,.5,r_);}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.07,.035),smoothstep(.62,.8,g1*.7+g2*.3)*.85);'
            : kind === 'wood'
              ? 'float pl_=floor(uv_.y*2.6);diffuseColor.rgb*=.9+.2*fract(sin(pl_*37.7)*91.3);diffuseColor.rgb*=.78+.22*smoothstep(.02,.07,abs(fract(uv_.y*2.6)-.02));'
              : kind === 'bag'
                ? 'diffuseColor.rgb*=.75+.45*g2;'
                : kind === 'pierre'
                  ? `{vec2 q=uv_;if(a_.y>.6)q=uv_;float rw=floor(q.y/.42),jx=fract(sin(rw*91.7)*437.5);vec2 c=vec2(q.x/.8+jx*3.+.35*G_(vec2(rw*.13,q.x*.12)),q.y/.42);vec2 id=floor(c),f=fract(c);float h=fract(sin(dot(id,vec2(41.3,289.1)))*4758.5);float ed=min(min(f.x,1.-f.x)*.8,min(f.y,1.-f.y)*.42);float mo=smoothstep(.014,.05,ed+(g2-.5)*.03);vec3 st=diffuseColor.rgb*(.86+.2*h);st=mix(st,st*vec3(1.08,.93,.78),step(.7,fract(h*7.)));diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.76,.72,.72),st,mix(.35,1.,mo));diffuseColor.rgb*=(.78+.36*g1);}`
                  : kind === 'tuile'
                    ? `{float hx=a_.x>a_.z?wQ.z:wQ.x;float rw=floor(wQ.y/.3),f=fract(wQ.y/.3);float cx=hx/.42+mod(rw,2.)*.5;float id=floor(cx),u=fract(cx);float h=fract(sin(id*12.9+rw*78.2)*43758.5);float cu=sqrt(max(0.,1.-pow(u*2.-1.,2.)));diffuseColor.rgb*=(.88+.16*h)*(.8+.24*cu)*(.78+.26*smoothstep(0.,.3,1.-f));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.2,.1),0.);}`
                    : kind === 'paille'
                      ? 'diffuseColor.rgb*=.55+.8*G_(uv_*vec2(.5,3.7));diffuseColor.rgb*=.8+.4*g2;' + PALE
                      : kind === 'mur'
                        ? 'diffuseColor.rgb*=.66+.46*g1;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.13,.085)*(.75+.5*step(.12,fract(wQ.y*4.))),0.);diffuseColor.rgb*=(.88+.24*g2)*(.8+.2*smoothstep(0.,1.3,wQ.y));'
                        : kind === 'wall'
                          ? 'diffuseColor.rgb*=.62+.55*g1;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.13,.085)*(.75+.5*step(.12,fract(wQ.y*4.))),0.);diffuseColor.rgb*=.86+.28*g2;'
                          : 'diffuseColor.rgb*=.5+.42*g1+.34*g2+.2*g3;'
  }
  // usure : grandes salissures, coulures, crépi tombé qui montre la brique, mousse, bois grisé
  {float u1=G_(uv_*.041+3.1),u2=G_(uv_*.19+.7),u3=G_(uv_*.83),lu=dot(diffuseColor.rgb,vec3(.33)),pr=1.-smoothstep(28.,70.,length(vViewPosition));
  ${
    kind === 'mur' || kind === 'wall'
      ? `
  diffuseColor.rgb*=.90;diffuseColor.rgb*=.86+.22*u1*u2+.08*u3;
  if(a_.y<.6){float co=G_(vec2(uv_.x*.62,uv_.y*.035));diffuseColor.rgb*=1.-.17*smoothstep(.55,.85,co)*(.5+.5*u2);
   float ch=u1*.6+u2*.3+u3*.1,tr=smoothstep(.700,.707,ch),bo=smoothstep(.672,.694,ch)*(1.-tr);vec2 b=uv_/vec2(.36,.125);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float jo=step(.06,f.x)*step(.15,f.y),hb=hp_(vec3(floor(b),5.));
   vec3 br=mix(vec3(.30,.255,.21),mix(vec3(.30,.135,.085),vec3(.42,.215,.13),hb),mix(1.,jo,pr*.8+.2));br*=.8+.35*u3;diffuseColor.rgb=mix(diffuseColor.rgb,br,tr);diffuseColor.rgb*=1.-.34*bo;diffuseColor.rgb*=1.-.35*smoothstep(.720,.700,ch)*tr;
   float fi=abs(G_(uv_*.33+5.)-.5);diffuseColor.rgb*=1.-.28*(1.-smoothstep(.0,.012,fi))*smoothstep(.55,.7,u1)*(1.-tr)*pr;}`
      : kind === 'pierre'
        ? `diffuseColor.rgb*=.80+.30*u1+.10*u3;if(a_.y<.6){float co=G_(vec2(uv_.x*.5,uv_.y*.04));diffuseColor.rgb*=1.-.2*smoothstep(.55,.85,co);}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.125,.05)+.25*lu,.5*smoothstep(.62,.78,u2*.7+u1*.3)*(a_.y>.6?1.:.55));`
        : kind === 'tuile'
          ? `{float hx=a_.x>a_.z?wQ.z:wQ.x;vec2 it=vec2(floor(hx/.42+mod(floor(wQ.y/.3),2.)*.5),floor(wQ.y/.3));float ht=hp_(vec3(it,2.));diffuseColor.rgb*=mix(1.,.62+.62*ht,.55*pr+.2);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lu)*vec3(1.05,.95,.82),.18+.3*smoothstep(.5,.8,u1));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.12,.055),.55*smoothstep(.66,.8,u2*.6+u1*.4));}`
          : kind === 'wood'
            ? `{float gr=G_(uv_*vec2(5.2,.42)),gs=G_(uv_*vec2(.42,5.2));float ve=(a_.y>.6?gr:min(gr,gs)*.5+max(gr,gs)*.5);diffuseColor.rgb*=.80+.34*ve;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.08,1.,.9),.16+.26*smoothstep(.45,.75,u2));}`
            : kind === 'uni'
              ? `diffuseColor.rgb*=.86+.2*u2+.08*u3;`
              : kind === 'rib' || kind === 'paille'
                ? `diffuseColor.rgb*=.86+.24*u1;`
                : kind === 'feuille' || kind === 'sol' || SOLV[kind]
                  ? ''
                  : `diffuseColor.rgb*=.84+.24*u1+.1*u3;`
  }
  }
  `
        )
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\n' +
            (kind === 'sol'
              ? SOL
              : kind === 'solneige'
                ? SOLN
                : kind === 'neige' || kind === 'sapin'
                  ? ''
                  : POUDRE('wP', 'normalize(wN)', 'G_(uv_*.7)'))
        );
    if (abri)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <lights_fragment_begin>',
        T.ShaderChunk.lights_fragment_begin.replace('NUM_DIR_LIGHTS > 0', '0 > 1')
      );
  };
  m.customProgramCacheKey = () => 'k' + kind + (abri ? 'a' : '');
  m.name = kind;
  return m;
}
let WG = new T.Group();
scene.add(WG); // groupe de la carte en construction
