/* ---------- corps des deux autres styles, posés sur le même squelette animé ---------- */
// repère du squelette au repos : x vers la gauche du personnage, z vers le haut, -y vers l'avant
const CORPS={};
function corps(st,i,sk){i%=VT.length;const key=st+'_'+i;if(CORPS[key])return CORPS[key];const B=n=>sk.bones.findIndex(b=>b.name===n),P=[],N=[],K=[],I=[],W=[],
  A_=C(VT[i][0]),B_=C(VT[i][1]),PO=C(['#f0bd94','#e8a878','#f3c8a2','#c98a5e','#efb98e','#a86b45'][i]),NO=C('#1b1c22'),BL=C('#ffffff'),CH=C(['#5a3420','#2b2019','#d8a24a','#3a2418','#8a4a26','#1f1a18'][i]),BO=C('#3a3230');
 // lie : os seul, ou fonction (x,y,z) → [os, os, part du second]
 const put=(g,lie,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>{g=g.index?g.toNonIndexed():g;_o.position.set(x,y,z);_o.rotation.set(rx,ry,rz);_o.scale.set(sx,sy,sz);_o.updateMatrix();g.applyMatrix4(_o.matrix);const p=g.attributes.position,n=g.attributes.normal;for(let k=0;k<p.count;k++){const a=p.getX(k),b=p.getY(k),d=p.getZ(k);P.push(a,b,d);N.push(n.getX(k),n.getY(k),n.getZ(k));const q=typeof c==='function'?c(a,b,d):c;K.push(q.r,q.g,q.b);const l=typeof lie==='function'?lie(a,b,d):[lie,0,0];I.push(l[0],l[1],0,0);W.push(1-l[2],l[2],0,0)}};
 const bx3=(w,d,h)=>new T.BoxGeometry(w,d,h),sp=(r,a=22,b=16)=>new T.SphereGeometry(r,a,b),Hd=B('Head'),To=B('Torso'),Ab=B('Abdomen'),Ce=B('Chest'),Hi=B('Hips');
 if(st===1){ // tout en rondeurs : un seul volume souple par membre
  const buste=(x,y,z)=>z<.077?[Hi,Ab,smooth(-.06,.077,z)]:z<.3?[Ab,To,smooth(.1,.3,z)]:[To,Ce,smooth(.33,.55,z)];
  const pr=[[0,-.18],[.14,-.165],[.215,-.1],[.24,0],[.258,.1],[.262,.2],[.252,.32],[.24,.42],[.212,.51],[.165,.585],[.1,.635],[.075,.67],[.072,.73]].map(([r,h])=>new T.Vector2(r,h)),t=new T.LatheGeometry(pr,30);t.rotateX(PI/2);put(t,buste,(x,y,z)=>z<.02?B_:A_,0,-.035,0,0,0,0,1.02,.84,1);
  put(new T.TorusGeometry(.238,.022,10,30),buste,BO,0,-.035,.03,0,0,0,1.03,.86,1);
  for(const s of [-1,1]){const S_=s>0?'L':'R',ua=B('UpperArm'+S_),la=B('LowerArm'+S_),wr=B('Wrist'+S_),ul=B('UpperLeg'+S_),ll=B('LowerLeg'+S_),ft=B('Foot'+S_);
   const bras=(x)=>{const u=abs(x);return u<.18?[Ce,ua,smooth(.09,.18,u)]:[ua,la,smooth(.29,.43,u)]};
   const ga=new T.CylinderGeometry(.084,.1,.5,18,14);ga.rotateZ(-PI/2);if(s<0)ga.rotateZ(PI);put(ga,bras,x=>abs(x)<.36?A_:PO,s*.37,-.055,.54);put(sp(.103),bras,A_,s*.125,-.055,.535);put(sp(.086),la,PO,s*.61,-.07,.544);
   put(sp(.074),wr,PO,s*.68,-.08,.544,0,0,0,1.12,1,1);put(sp(.03,12,10),wr,PO,s*.655,-.145,.544);
   const gl_=new T.CylinderGeometry(.128,.104,.96,18,16);gl_.rotateX(PI/2);put(gl_,(x,y,z)=>z>-.3?[Hi,ul,smooth(.1,-.02,z)||1-smooth(-.02,.1,z)]:[ul,ll,1-smooth(-.52,-.34,z)],B_,s*.118,-.05,-.42);
   put(sp(.104),ll,B_,s*.125,-.06,-.875);put(sp(.116),ft,BO,s*.13,-.105,-.915,0,0,0,.95,1.42,.72)}
  // tête en œuf, grands yeux qui louchent un peu
  put(sp(.172,30,22),Hd,PO,0,-.035,.872,0,0,0,1,.97,1.06);const lx=(i%3-1)*.006,ly=((i*7)%3-1)*.006;for(const s of [-1,1]){put(sp(.054,20,16),Hd,BL,s*.059,-.168,.89);put(sp(.024,14,12),Hd,NO,s*.055+lx,-.211,.89+ly)}
  if(i%3===0)put(new T.SphereGeometry(.181,26,14,0,PI*2,0,PI*.42),Hd,CH,0,-.028,.88,PI/2-.25,0,0,1,1.1,1);else if(i%3===1){put(new T.SphereGeometry(.181,26,14,0,PI*2,0,PI*.44),Hd,B_,0,-.03,.885,PI/2-.12,0,0,1,1.08,1);put(sp(.036,14,10),Hd,A_,0,-.01,1.085)}else for(let k=0;k<5;k++)put(sp(.05,14,10),Hd,CH,cos(k*1.4)*.07,-.02+sin(k*1.4)*.06,1.015+(k%2)*.02);
  if(i%2)put(cp(.012,.05),Hd,CH,0,-.198,.81,0,0,PI/2,1,1,1)
 }else{ // tout en cubes
  const G=(c,k)=>c.clone().multiplyScalar(k);
  put(bx3(.44,.25,.36),(x,y,z)=>[To,Ce,.35],A_,0,-.035,.475);put(bx3(.42,.24,.26),Ab,G(A_,.86),0,-.035,.18);put(bx3(.43,.25,.09),Hi,BO,0,-.035,.06);put(bx3(.41,.24,.12),Hi,B_,0,-.035,-.02);
  put(bx3(.36,.05,.3),To,G(B_,.9),0,-.18,.45);for(const s of [-1,1])put(bx3(.1,.05,.11),To,G(B_,1.35),s*.1,-.22,.38);put(bx3(.3,.13,.32),To,G(B_,.75),0,.15,.46);
  for(const s of [-1,1]){const S_=s>0?'L':'R';put(bx3(.27,.15,.15),B('UpperArm'+S_),A_,s*.265,-.05,.54);put(bx3(.25,.132,.132),B('LowerArm'+S_),PO,s*.49,-.06,.544);put(bx3(.09,.1,.1),B('Wrist'+S_),PO,s*.65,-.08,.544);
   put(bx3(.185,.2,.5),B('UpperLeg'+S_),B_,s*.115,-.05,-.2);put(bx3(.17,.185,.5),B('LowerLeg'+S_),G(B_,.82),s*.13,-.07,-.66);put(bx3(.16,.27,.11),B('Foot'+S_),BO,s*.13,-.1,-.935)}
  put(bx3(.27,.27,.29),Hd,PO,0,-.035,.855);put(bx3(.285,.285,.09),Hd,CH,0,-.03,.985);put(bx3(.285,.1,.2),Hd,CH,0,.068,.9);for(const s of [-1,1]){put(bx3(.055,.012,.06),Hd,BL,s*.066,-.172,.87);put(bx3(.032,.014,.05),Hd,NO,s*.058,-.175,.868);put(bx3(.07,.014,.018),Hd,CH,s*.066,-.173,.918)}
  if(i%2)put(bx3(.2,.02,.07),Hd,CH,0,-.175,.765);else put(bx3(.09,.014,.02),Hd,G(PO,.55),0,-.172,.775)}
 const g=new T.BufferGeometry();for(const [n,a,k] of [['position',P,3],['normal',N,3],['color',K,3],['skinWeight',W,4]])g.setAttribute(n,new T.Float32BufferAttribute(a,k));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(I,4));return CORPS[key]=g}
const chairM=brut(new T.MeshStandardMaterial({vertexColors:true,roughness:.85,envMapIntensity:.5}),16,0);
// casques, dans le même repère local que l'ancien
const CASQ=[null,(()=>{const c=C('#7d8c56'),k=new Mk();k.add(new T.SphereGeometry(.186,28,14,0,PI*2,0,PI*.36),'x',0,.732,0,0,0,0,c);const t=new T.TorusGeometry(.17,.015,8,28);t.rotateX(PI/2);k.add(t,'x',0,.81,0,0,0,0,C('#64733f'));return k.geo(k.m.get('x'))})(),(()=>{const c=C('#5d6b3c'),k=new Mk();k.add(new T.BoxGeometry(.31,.13,.31),'x',0,.86,0,0,0,0,c).add(new T.BoxGeometry(.33,.03,.35),'x',0,.8,-.01,0,0,0,C('#48542c')).add(new T.BoxGeometry(.2,.04,.2),'x',0,.94,0,0,0,0,c);return k.geo(k.m.get('x'))})()];
// range les pièces du corps selon le style
Bot.prototype.habille=function(){if(!this.mdl)return;if(!this.kit){this.kit=[];this.base_=[];this.mdl.traverse(o=>{if(o.isSkinnedMesh)this.base_.push(o)})}
 if(STY&&!this.kit[STY]){const o=this.base_[0],m=new T.SkinnedMesh(corps(STY,this.vi,o.skeleton),chairM);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;o.parent.add(m);m.bind(o.skeleton,o.bindMatrix);this.kit[STY]=m}
 for(const o of this.base_)o.visible=!STY;for(const k of [1,2])if(this.kit[k])this.kit[k].visible=STY===k;this.vest.visible=this.yeux.visible=!STY;this.hel0=this.hel0||this.hel.geometry;this.hel.geometry=STY?CASQ[STY]:this.hel0};
// style rond : le buste et la tête suivent le mouvement avec du retard, comme un pantin mou
Bot.prototype.mollesse=function(dt){if(STY!==1||!this.mdl||this.dead)return;const m=this.mou||(this.mou={x:new Sp(64,4.6),z:new Sp(58,4.2)}),sy=sin(this.yaw),cy_=cos(this.yaw),f=-(this.v.x*sy+this.v.z*cy_),l=this.v.x*cy_-this.v.z*sy,B=this.bn,s=hypot(f,l),D=V(cy_,0,-sy),F=V(-sy,0,-cy_),h=min(dt,.05);
 const a=clamp(m.x.up(h,-f*.045),-.6,.6),b=clamp(m.z.up(h,-l*.07),-.6,.6),pas=sin(this.ph)*min(1,s/3);
 rotW(B.Abdomen,D,a*.55);rotW(B.Torso,F,b*.6+pas*.13);rotW(B.Head,D,a*.9+abs(pas)*.08);rotW(B.Head,F,b*.9-pas*.2);this.mdl.scale.y=1+.03*cos(this.ph*2)*min(1,s/3)};
const flinch0=Bot.prototype.flinch;Bot.prototype.flinch=function(z,imp,d){flinch0.call(this,z,imp,d);if(STY===1&&this.mou){this.mou.x.v+=rnd(3,5)*(random()<.7?1:-1);this.mou.z.v+=sr()*6}};
// abattu : il décolle un peu avant de retomber
const drop0=Bot.prototype.drop;Bot.prototype.drop=function(z,imp,d,dist){drop0.call(this,z,imp,d,dist);if(STY===1){this.pop=max(this.pop,rnd(2.3,3.3));this.py=.01;this.v.x*=1.6;this.v.z*=1.6}if(this.mdl)this.mdl.scale.y=1};
const dress0=Bot.prototype.dress;Bot.prototype.dress=function(i){this.vi=i;dress0.call(this,i);this.habille()};
