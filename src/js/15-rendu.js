/* ---------- rendu ---------- */
const cv=$('gl'),ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
ren.setPixelRatio(min(devicePixelRatio||1,1.6));ren.outputEncoding=T.sRGBEncoding;ren.toneMapping=T.LinearToneMapping;ren.toneMappingExposure=.46;
ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.autoClear=false;
const scene=new T.Scene(),vs=new T.Scene(),cam=new T.PerspectiveCamera(78,1,.08,900),vc=new T.PerspectiveCamera(52,1,.01,120);
cam.rotation.order='YXZ';
const FOG='#c3c2b4';scene.fog=new T.Fog(FOG,45,330);
const SUN=V(-.62,.42,-.5).normalize();
const sun=new T.DirectionalLight(C('#ffe0b0'),3.1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;
{const s=sun.shadow.camera;s.left=s.bottom=-52;s.right=s.top=52;s.near=1;s.far=260}
const hemi=new T.HemisphereLight(C('#bcd6e6'),C('#7a6a4c'),.62);scene.add(sun,sun.target,hemi);
const vsun=new T.DirectionalLight(C('#ffe6c2'),2.6);vs.add(vsun,new T.HemisphereLight(C('#cfe2ee'),C('#6d6047'),.55));
const flashL=new T.PointLight(C('#ffc070'),0,16,2),vflash=new T.PointLight(C('#ffc070'),0,2.4,2);scene.add(flashL);vs.add(vflash);
const boomL=new T.PointLight(C('#ff9a4a'),0,40,2);scene.add(boomL);
const NOISE=`float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.;a*=.5;}return s;}`;
const sky=new T.Mesh(new T.SphereGeometry(600,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{s:{value:SUN},t:{value:0},f:{value:new T.Color(FOG)},zn:{value:new T.Vector3(.36,.55,.68)},st:{value:STY}},
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform vec3 s,f,zn;uniform float t,st;${NOISE}
 void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(f,zn,smoothstep(.0,.55,y));
 float su=max(dot(n,s),0.);c+=vec3(1.,.72,.4)*(pow(su,6.)*.22+pow(su,60.)*.35)+vec3(1.,.95,.85)*smoothstep(.9982,.9986,su);
 vec2 q=n.xz/(y+.2)*1.15+t*.006;float cl=smoothstep(.5,.57,fb(q))*smoothstep(.02,.25,y);float sh=fb(q+s.xz*.18);
 if(st<.5)c=mix(c,mix(vec3(1.,.985,.95),vec3(.88,.86,.95),smoothstep(.54,.62,sh)),cl*.92);
 else if(st<1.5){ // nuages rebondis, peu nombreux
  vec2 w=n.xz/(y+.34)*1.9+t*.005,i=floor(w),f2=fract(w);float best=0.,sd=0.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 o=vec2(float(a),float(b));float h=h2(i+o+3.1);if(h<.52)continue;vec2 ce=o+vec2(h2(i+o),h2(i+o+9.7))*.5+.25;for(int k=0;k<4;k++){vec2 q2=f2-ce-vec2((float(k)-1.5)*.13,sin(float(k)*2.1+h*9.)*.05);float r=.12+.06*h2(i+o+float(k));float m=1.-smoothstep(r*.86,r,length(q2*vec2(1.,1.35)));best=max(best,m);sd=max(sd,m*smoothstep(-.12,.16,dot(q2,s.xz)+.04));}}
  c=mix(c,mix(vec3(.86,.89,.96),vec3(1.,.99,.97),sd),best*smoothstep(.05,.2,y)*.95);}
 else{ // nuages en carrés
  vec2 w=floor((n.xz/(y+.12)*1.5+t*.008)*9.)/9.;float b_=step(.56,fb(w*1.15+4.));c=mix(c,vec3(.97,.985,1.),b_*smoothstep(.05,.16,y)*.88);}
 gl_FragColor=vec4(c,1.);}`}));
sky.renderOrder=-10;scene.add(sky);
{const pm=new T.PMREMGenerator(ren),es=new T.Scene();es.add(sky.clone());es.children[0].scale.setScalar(.1);const g=new T.Mesh(new T.CircleGeometry(59,24),new T.MeshBasicMaterial({color:C('#8a7a58')}));g.rotation.x=-PI/2;g.position.y=-3;es.add(g);const e=pm.fromScene(es,.02,.1,100).texture;scene.environment=e;vs.environment=e}
/* matière commune : grain triplanaire en coordonnées monde */
function tex(n,fn){const c=document.createElement('canvas');c.width=c.height=n;fn(c.getContext('2d'),n);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
const grain=tex(256,(g,n)=>{const im=g.createImageData(n,n),v=[4,8,16,32,64,128].map(k=>[k,Float32Array.from({length:k*k},R)]);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let s=0,a=.34,w=0;for(const [k,t] of v){const u=x/n*k,q=y/n*k,i=floor(u),j=floor(q),f=ss(u-i),h=ss(q-j),i1=(i+1)%k,j1=(j+1)%k;s+=a*lerp(lerp(t[j*k+i],t[j*k+i1],f),lerp(t[j1*k+i],t[j1*k+i1],f),h);w+=a;a*=.8}const o=(y*n+x)*4,z=clamp((s/w-.5)*2.4+.5,0,1)*255;im.data[o]=im.data[o+1]=im.data[o+2]=z;im.data[o+3]=255}g.putImageData(im,0,0)});
function mat(o,kind){const {biseau,...q0}=o,m=new T.MeshStandardMaterial(Object.assign({roughness:.93,metalness:0,envMapIntensity:.55},q0));
 m.onBeforeCompile=s=>{s.uniforms.gr={value:grain};
  const bi=STY===1&&o.biseau?'#define BISEAU\nvarying vec3 bP,bH,bX,bY,bZ;\n':'';s.vertexShader=bi+'varying vec3 wP,wN;\n'+s.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
  vec4 q_=vec4(transformed,1.);vec3 n_=objectNormal;
  #ifdef USE_INSTANCING
  q_=instanceMatrix*q_;n_=mat3(instanceMatrix)*(n_/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));
  #endif
  wP=(modelMatrix*q_).xyz;wN=mat3(modelMatrix)*n_;
  #ifdef BISEAU
  bP=vec3(0.);bH=vec3(1e3);bX=bY=bZ=vec3(0.);
  #ifdef USE_INSTANCING
  {vec3 sc_=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));bP=position*sc_;bH=sc_*.5;bX=normalMatrix*(instanceMatrix[0].xyz/max(sc_.x,1e-4));bZ=normalMatrix*(instanceMatrix[2].xyz/max(sc_.z,1e-4));bY=normalMatrix*(instanceMatrix[1].xyz/max(sc_.y,1e-4));}
  #endif
  #endif`);
  s.fragmentShader=bi+'uniform sampler2D gr;varying vec3 wP,wN;\n'+HASH+`float G_(vec2 p){return ${STY===2?'textureLod(gr,p,0.)':'texture2D(gr,p)'}.r;}\n`+s.fragmentShader.replace('#include <map_fragment>',`
  vec3 a_=abs(normalize(wN)),wQ=wP,base_=diffuseColor.rgb;
  #if STYLE==2
  // de près, tout se lit sur une grille de pixels de 12 cm ; au loin elle se fond
  float px_=1.-smoothstep(26.,46.,length(vViewPosition));vec3 c8_=floor(wP*8.+.013);wQ=mix(wP,(c8_+.5)/8.,step(.5,px_));
  #endif
  vec2 uv_=a_.y>.6?wQ.xz:(a_.x>a_.z?wQ.zy:wQ.xy);
  float g1=G_(uv_*.11),g2=G_(uv_*.73),g3=G_(uv_*.021);g1=mix(.5,g1,.2);g2=mix(.5,g2,.12);g3=mix(.5,g3,.5);
  #if STYLE==2
  {vec2 cu_=floor((a_.y>.6?wP.xz:(a_.x>a_.z?wP.zy:wP.xy))*8.+.013);float h_=hp_(vec3(cu_,a_.y>.6?1.:a_.x>a_.z?2.:3.));g1=.5+(h_-.5)*${kind==='feuille'?'.9':'.42'}*px_;g2=.5+(hp_(vec3(cu_.yx,7.))-.5)*.3*px_;g3=.5;}
  #endif
  ${kind==='uni'?'diffuseColor.rgb*=.8+.4*g1;':kind==='feuille'?'diffuseColor.rgb*=.62+.76*g1;':
    kind==='rib'?'if(a_.y<.6){float r_=sin((a_.x>a_.z?wQ.z:wQ.x)*15.);diffuseColor.rgb*=.8+.24*smoothstep(-.5,.5,r_);}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.07,.035),smoothstep(.62,.8,g1*.7+g2*.3)*.85);':
    kind==='wood'?'float pl_=floor(uv_.y*2.6);diffuseColor.rgb*=.9+.2*fract(sin(pl_*37.7)*91.3);diffuseColor.rgb*=.78+.22*smoothstep(.02,.07,abs(fract(uv_.y*2.6)-.02));':
    kind==='fac'?`diffuseColor.rgb*=.66+.4*g1+.12*g2;if(a_.y<.6){vec2 c_=vec2(uv_.x/2.5,(uv_.y-.1)/3.1),f_=fract(c_),i_=floor(c_);float r_=fract(sin(dot(i_,vec2(12.9898,78.233))+(a_.x>a_.z?7.:0.))*43758.5);float w_=step(.25,f_.x)*step(f_.x,.75)*step(.27,f_.y)*step(f_.y,.83),o_=step(.2,f_.x)*step(f_.x,.8)*step(.23,f_.y)*step(f_.y,.87);vec3 v_=mix(vec3(.02,.032,.042),vec3(.16,.2,.23),smoothstep(.3,.83,f_.y)*.7+.3*r_);if(r_>.82)v_=vec3(.42,.38,.3)*(.7+.3*g2);v_*=.35+.65*step(.02,abs(f_.x-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.68,.6),o_);diffuseColor.rgb=mix(diffuseColor.rgb,v_,w_);diffuseColor.rgb*=.82+.18*smoothstep(0.,.05,f_.y);}`:
    kind==='bag'?'diffuseColor.rgb*=.75+.45*g2;':
    kind==='pierre'?`{vec2 q=uv_;if(a_.y>.6)q=uv_;float rw=floor(q.y/.42),jx=fract(sin(rw*91.7)*437.5);vec2 c=vec2(q.x/.8+jx*3.+.35*G_(vec2(rw*.13,q.x*.12)),q.y/.42);vec2 id=floor(c),f=fract(c);float h=fract(sin(dot(id,vec2(41.3,289.1)))*4758.5);float ed=min(min(f.x,1.-f.x)*.8,min(f.y,1.-f.y)*.42);float mo=smoothstep(.014,.05,ed+(g2-.5)*.03);vec3 st=diffuseColor.rgb*(.86+.2*h);st=mix(st,st*vec3(1.08,.93,.78),step(.7,fract(h*7.)));diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.76,.72,.72),st,mix(.35,1.,mo));diffuseColor.rgb*=(.78+.36*g1);}`:
    kind==='tuile'?`{float hx=a_.x>a_.z?wQ.z:wQ.x;float rw=floor(wQ.y/.3),f=fract(wQ.y/.3);float cx=hx/.42+mod(rw,2.)*.5;float id=floor(cx),u=fract(cx);float h=fract(sin(id*12.9+rw*78.2)*43758.5);float cu=sqrt(max(0.,1.-pow(u*2.-1.,2.)));diffuseColor.rgb*=(.88+.16*h)*(.8+.24*cu)*(.78+.26*smoothstep(0.,.3,1.-f));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.2,.1),0.);}`:
    kind==='paille'?'diffuseColor.rgb*=.55+.8*G_(uv_*vec2(.5,3.7));diffuseColor.rgb*=.8+.4*g2;':
    kind==='mur'?'diffuseColor.rgb*=.66+.46*g1;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.13,.085)*(.75+.5*step(.12,fract(wQ.y*4.))),0.);diffuseColor.rgb*=(.88+.24*g2)*(.8+.2*smoothstep(0.,1.3,wQ.y));':
    kind==='wall'?'diffuseColor.rgb*=.62+.55*g1;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.13,.085)*(.75+.5*step(.12,fract(wQ.y*4.))),0.);diffuseColor.rgb*=.86+.28*g2;':
    'diffuseColor.rgb*=.5+.42*g1+.34*g2+.2*g3;'}
  #if STYLE==1
  // pâte à modeler : aplats lisses, les motifs ne restent qu'en léger relief
  {float l0=max(.001,dot(base_,vec3(.33))),l1=dot(diffuseColor.rgb,vec3(.33));vec3 u_=base_*(.95+.1*g3);diffuseColor.rgb=mix(u_,diffuseColor.rgb*min(1.6,l0/max(l1,.001)*.5+.5),${kind==='fac'?'1.':kind==='tuile'?'.5':kind==='wood'||kind==='pierre'?'.3':kind==='rib'?'.45':'0.'});}
  #endif
  `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  #ifdef BISEAU
  {vec3 w_=min(bH*.5,vec3(.075)),e_=smoothstep(bH-w_,bH,abs(bP))*sign(bP);normal=normalize(normal+(bX*e_.x+bY*e_.y+bZ*e_.z)*.7);}
  #endif`)};
 m.customProgramCacheKey=()=>'k'+kind+STY+(o.biseau?'b':'');return m}
let WG=new T.Group();scene.add(WG); // groupe de la carte en construction
