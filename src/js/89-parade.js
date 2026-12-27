/* ---------- vignettes des armes et parade du menu ---------- */
// photo de profil de chaque arme, prise une fois par style avec l'éclairage du jeu
const vig_={};let vigR=null;
function vignette(i){const k=STY+'_'+i;if(vig_[k])return vig_[k];if(!W[i].mod)return vig_[k]=poing();const L_=448,H_=208;
 if(!vigR){vigR=new T.WebGLRenderTarget(L_,H_);ren.setRenderTarget(vigR);ren.clear();ren.setRenderTarget(null);vigR.isXRRenderTarget=true;vigR.texture.encoding=T.sRGBEncoding}
 const g=W[i].mod.clone();g.traverse(o=>{const q=SG[o.userData.sg];if(q){o.geometry=q.g[STY];o.material=q.m[STY]}else if(o.userData.mire)o.visible=STY===2-o.userData.mire;o.castShadow=false});if(STY===0)encrer(g,1);
 const vis=vs.children.map(o=>[o,o.visible]);rig.visible=false;vs.add(g);g.updateMatrixWorld(true);const b=new T.Box3().setFromObject(g),c=b.getCenter(V()),s=b.getSize(V()),l=max(s.z*1.1,s.y*1.2*L_/H_)/2,o=new T.OrthographicCamera(-l,l,l*H_/L_,-l*H_/L_,.01,5);o.position.set(c.x+1.9,c.y+.35,c.z+.28);o.lookAt(c);
 const pc=ren.getClearColor(new T.Color()),pa=ren.getClearAlpha(),pos=vsun.position.clone();vsun.position.set(3,5,2);ren.setRenderTarget(vigR);ren.setClearColor(0,0);ren.clear();ren.render(vs,o);const px=new Uint8Array(L_*H_*4);ren.readRenderTargetPixels(vigR,0,0,L_,H_,px);ren.setRenderTarget(null);ren.setClearColor(pc,pa);vsun.position.copy(pos);vs.remove(g);for(const [q,v] of vis)q.visible=v;
 const cv_=document.createElement('canvas');cv_.width=L_;cv_.height=H_;const x=cv_.getContext('2d'),im=x.createImageData(L_,H_);for(let y=0;y<H_;y++)im.data.set(px.subarray((H_-1-y)*L_*4,(H_-y)*L_*4),y*L_*4);x.putImageData(im,0,0);return vig_[k]=cv_.toDataURL()}
function poing(){return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 52"><g fill="#d9a05e" stroke="#1d1430" stroke-width="3" stroke-linejoin="round"><rect x="34" y="12" width="44" height="30" rx="9"/><path d="M45 12v13M56 12v13M67 12v13"/><rect x="38" y="24" width="28" height="10" rx="5"/></g></svg>')}
// dans le menu, quelques joueurs prennent la pose devant l'église
let par_=0;const POSE=[[.17,4.1,0,.2],[-.05,3.9,5,-.15],[-.25,4.5,3,-.3],[.29,5.9,9,.3],[.06,6.1,1,.1],[-.14,6.6,6,-.25]];
function parade(dt){const X=3,Z=17,y0=H(X,Z),larg=innerWidth/innerHeight,Y0=.35,dec=larg>1.25?.3:-.12;
 if(par_!==1){par_=1;bots.forEach((b,i)=>{const p=POSE[i];if(!p){b.g.visible=false;return}const a=Y0+p[0]-.02,x=X-sin(a)*p[1],z=Z-cos(a)*p[1];b.off=0;b.spawn(x,z);b.arm(p[2]);b.v.set(0,0,0);b.tg=null;b.mk.visible=false;b.sa=rnd(2,7)})}
 cam.fov=larg>1.25?46:60;cam.up.set(0,1,0);cam.position.set(X+sin(tm*.27)*.16,y0+1.5+sin(tm*.4)*.04,Z+cos(tm*.23)*.1);cam.rotation.set(-.035,Y0+dec+sin(tm*.19)*.012,0);cam.updateProjectionMatrix();rig.visible=false;const sy=me.yaw;me.yaw=cam.rotation.y;
 bots.forEach((b,i)=>{const p=POSE[i];if(!p)return;b.sa-=dt;let h=0;if(b.sa<.5){h=max(0,sin((.5-b.sa)*PI*2))*.22;if(b.sa<0)b.sa=rnd(4,11)}b.yaw=atan2(b.p.x-cam.position.x,b.p.z-cam.position.z)+p[3]+sin(tm*.5+i*2)*.12;b.g.position.set(b.p.x,H(b.p.x,b.p.z)+h,b.p.z);b.g.rotation.y=b.yaw;b.anim(dt,0,0);b.mk.visible=false});me.yaw=sy}
