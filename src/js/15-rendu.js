/* ---------- rendu ---------- */
const cv=$('gl'),ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
ren.setPixelRatio(min(devicePixelRatio||1,1.6));ren.outputEncoding=T.sRGBEncoding;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=.9;
ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.autoClear=false;
const scene=new T.Scene(),vs=new T.Scene(),cam=new T.PerspectiveCamera(78,1,.08,900),vc=new T.PerspectiveCamera(52,1,.01,120);
cam.rotation.order='YXZ';
const FOG='#c3c2b4';scene.fog=new T.Fog(FOG,45,330);
const SUN=V(-.62,.42,-.5).normalize();
const sun=new T.DirectionalLight(C('#ffe0b0'),3.1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;
{const s=sun.shadow.camera;s.left=s.bottom=-52;s.right=s.top=52;s.near=1;s.far=260}
scene.add(sun,sun.target,new T.HemisphereLight(C('#bcd6e6'),C('#7a6a4c'),.62));
const vsun=new T.DirectionalLight(C('#ffe6c2'),2.6);vs.add(vsun,new T.HemisphereLight(C('#cfe2ee'),C('#6d6047'),.55));
const flashL=new T.PointLight(C('#ffc070'),0,16,2),vflash=new T.PointLight(C('#ffc070'),0,2.4,2);scene.add(flashL);vs.add(vflash);
const boomL=new T.PointLight(C('#ff9a4a'),0,40,2);scene.add(boomL);
const NOISE=`float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.;a*=.5;}return s;}`;
const sky=new T.Mesh(new T.SphereGeometry(600,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{s:{value:SUN},t:{value:0},f:{value:new T.Color(FOG)}},
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform vec3 s,f;uniform float t;${NOISE}
 void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(f,vec3(.36,.55,.68),smoothstep(.0,.55,y));
 float su=max(dot(n,s),0.);c+=vec3(1.,.72,.4)*(pow(su,6.)*.22+pow(su,60.)*.35)+vec3(1.,.95,.85)*smoothstep(.9992,.9996,su);
 vec2 q=n.xz/(y+.12)*1.5+t*.006;float cl=smoothstep(.46,.8,fb(q))*smoothstep(.02,.25,y);float sh=fb(q+s.xz*.18);
 c=mix(c,mix(vec3(.98,.94,.87),vec3(.55,.6,.64),smoothstep(.35,.75,sh)),cl*.85);gl_FragColor=vec4(c,1.);}`}));
sky.renderOrder=-10;scene.add(sky);
{const pm=new T.PMREMGenerator(ren),es=new T.Scene();es.add(sky.clone());es.children[0].scale.setScalar(.1);const g=new T.Mesh(new T.CircleGeometry(59,24),new T.MeshBasicMaterial({color:C('#8a7a58')}));g.rotation.x=-PI/2;g.position.y=-3;es.add(g);const e=pm.fromScene(es,.02,.1,100).texture;scene.environment=e;vs.environment=e}
/* matière commune : grain triplanaire en coordonnées monde */
function tex(n,fn){const c=document.createElement('canvas');c.width=c.height=n;fn(c.getContext('2d'),n);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
const grain=tex(256,(g,n)=>{const im=g.createImageData(n,n),v=[4,8,16,32,64,128].map(k=>[k,Float32Array.from({length:k*k},R)]);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let s=0,a=.34,w=0;for(const [k,t] of v){const u=x/n*k,q=y/n*k,i=floor(u),j=floor(q),f=ss(u-i),h=ss(q-j),i1=(i+1)%k,j1=(j+1)%k;s+=a*lerp(lerp(t[j*k+i],t[j*k+i1],f),lerp(t[j1*k+i],t[j1*k+i1],f),h);w+=a;a*=.8}const o=(y*n+x)*4,z=clamp((s/w-.5)*2.4+.5,0,1)*255;im.data[o]=im.data[o+1]=im.data[o+2]=z;im.data[o+3]=255}g.putImageData(im,0,0)});
function mat(o,kind){const m=new T.MeshStandardMaterial(Object.assign({roughness:.93,metalness:0,envMapIntensity:.55},o));
 m.onBeforeCompile=s=>{s.uniforms.gr={value:grain};
  s.vertexShader='varying vec3 wP,wN;\n'+s.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
  vec4 q_=vec4(transformed,1.);vec3 n_=objectNormal;
  #ifdef USE_INSTANCING
  q_=instanceMatrix*q_;n_=mat3(instanceMatrix)*(n_/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));
  #endif
  wP=(modelMatrix*q_).xyz;wN=mat3(modelMatrix)*n_;`);
  s.fragmentShader='uniform sampler2D gr;varying vec3 wP,wN;\n'+s.fragmentShader.replace('#include <map_fragment>',`
  vec3 a_=abs(normalize(wN));vec2 uv_=a_.y>.6?wP.xz:(a_.x>a_.z?wP.zy:wP.xy);
  float g1=texture2D(gr,uv_*.11).r,g2=texture2D(gr,uv_*.73).r,g3=texture2D(gr,uv_*.021).r;
  ${kind==='rib'?'if(a_.y<.6){float r_=sin((a_.x>a_.z?wP.z:wP.x)*15.);diffuseColor.rgb*=.8+.24*smoothstep(-.5,.5,r_);}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.07,.035),smoothstep(.62,.8,g1*.7+g2*.3)*.85);':
    kind==='wood'?'diffuseColor.rgb*=.75+.5*texture2D(gr,uv_*vec2(.2,2.2)).r;diffuseColor.rgb*=.75+.25*smoothstep(.03,.09,abs(fract(uv_.y*4.)-.5));':
    kind==='fac'?`diffuseColor.rgb*=.66+.4*g1+.12*g2;if(a_.y<.6){vec2 c_=vec2(uv_.x/2.5,(uv_.y-.1)/3.1),f_=fract(c_),i_=floor(c_);float r_=fract(sin(dot(i_,vec2(12.9898,78.233))+(a_.x>a_.z?7.:0.))*43758.5);float w_=step(.25,f_.x)*step(f_.x,.75)*step(.27,f_.y)*step(f_.y,.83),o_=step(.2,f_.x)*step(f_.x,.8)*step(.23,f_.y)*step(f_.y,.87);vec3 v_=mix(vec3(.02,.032,.042),vec3(.16,.2,.23),smoothstep(.3,.83,f_.y)*.7+.3*r_);if(r_>.82)v_=vec3(.42,.38,.3)*(.7+.3*g2);v_*=.35+.65*step(.02,abs(f_.x-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.68,.6),o_);diffuseColor.rgb=mix(diffuseColor.rgb,v_,w_);diffuseColor.rgb*=.82+.18*smoothstep(0.,.05,f_.y);}`:
    kind==='bag'?'diffuseColor.rgb*=.75+.45*g2;':
    kind==='mur'?'diffuseColor.rgb*=.66+.46*g1;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.13,.085)*(.75+.5*step(.12,fract(wP.y*4.))),smoothstep(.735,.76,g1*.5+g2*.18+g3*.32)*step(a_.y,.6));diffuseColor.rgb*=(.88+.24*g2)*(.8+.2*smoothstep(0.,1.3,wP.y));':
    kind==='wall'?'diffuseColor.rgb*=.62+.55*g1;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.13,.085)*(.75+.5*step(.12,fract(wP.y*4.))),smoothstep(.66,.7,g1*.55+g2*.2+g3*.25)*step(a_.y,.6));diffuseColor.rgb*=.86+.28*g2;':
    'diffuseColor.rgb*=.5+.42*g1+.34*g2+.2*g3;'}`)};
 m.customProgramCacheKey=()=>'k'+kind;return m}
let WG=new T.Group();scene.add(WG); // groupe de la carte en construction
