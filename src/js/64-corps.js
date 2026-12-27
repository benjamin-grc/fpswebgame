/* ---------- corps des deux autres styles, posés sur le même squelette animé ---------- */
// repère du squelette au repos : x vers la gauche du personnage, z vers le haut, -y vers l'avant
const CORPS={};
function corps(st,i,sk){i%=VT.length;const key=st+'_'+i;if(CORPS[key])return CORPS[key];const B=n=>sk.bones.findIndex(b=>b.name===n),P=[],N=[],K=[],I=[],W=[],
  A_=C(VT[i][0]),B_=C(VT[i][1]),PO=C(['#f0bd94','#e8a878','#f3c8a2','#c98a5e','#efb98e','#a86b45'][i]),NO=C('#1b1c22'),BL=C('#ffffff'),CH=C(['#5a3420','#2b2019','#d8a24a','#3a2418','#8a4a26','#1f1a18'][i]),BO=C('#3a3230');
 // lie : os seul, ou fonction (x,y,z) → [os, os, part du second]
 const put=(g,lie,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>{g=g.index?g.toNonIndexed():g;_o.position.set(x,y,z);_o.rotation.set(rx,ry,rz);_o.scale.set(sx,sy,sz);_o.updateMatrix();g.applyMatrix4(_o.matrix);const p=g.attributes.position,n=g.attributes.normal;for(let k=0;k<p.count;k++){const a=p.getX(k),b=p.getY(k),d=p.getZ(k);P.push(a,b,d);N.push(n.getX(k),n.getY(k),n.getZ(k));const q=typeof c==='function'?c(a,b,d):c;K.push(q.r,q.g,q.b);const l=typeof lie==='function'?lie(a,b,d):[lie,0,0];I.push(l[0],l[1],0,0);W.push(1-l[2],l[2],0,0)}};
 const bx3=(w,d,h)=>new T.BoxGeometry(w,d,h),sp=(r,a=22,b=16)=>new T.SphereGeometry(r,a,b),Hd=B('Head'),To=B('Torso'),Ab=B('Abdomen'),Ce=B('Chest'),Hi=B('Hips');
 if(st===0){ // cartoon : gants, revers, ceinturon, foulard et bottes par-dessus le modèle animé
  const CU=C('#3f2f23'),GA=C(['#5a4331','#3c414c','#66492f','#4a5038','#4f3d30','#66523a'][i]),CR=C(['#4b4a3c','#33383f','#4a3f34','#464334','#3a3f4a','#3b3842'][i]),FO=C(['#8a4438','#8b7a4c','#a89f8b','#6f6a4a','#5b7480','#7c6a86'][i]);
  for(const s of [-1,1]){const S_=s>0?'L':'R',la=B('LowerArm'+S_),wr=B('Wrist'+S_),ll=B('LowerLeg'+S_),ul3=B('UpperLeg'+S_);
   put(sp(.056,18,14),wr,GA,s*.715,-.07,.546,0,0,0,1.15,1,1.05);put(sp(.023,12,10),wr,GA,s*.69,-.122,.56,0,0,0,1.3,1,1);
   put(new T.CylinderGeometry(.062,.05,.085,16),la,GA,s*.635,-.062,.546,0,0,s*PI/2);put(new T.TorusGeometry(.058,.013,8,18),la,CR,s*.592,-.062,.546,0,PI/2,0);
   put(new T.TorusGeometry(.082,.02,8,18),ll,CR,s*.128,-.052,-.7,0,0,0,1,1.05,1);
   put(new T.SphereGeometry(.066,14,10),()=>[ul3,ll,.55],CU,s*.128,-.098,-.45,0,0,0,1,.72,1.1)}
  const ce=new T.CylinderGeometry(.186,.19,.062,22,1);ce.rotateX(PI/2);put(ce,Hi,CU,0,-.04,.045,0,0,0,1,.68,1);put(bx3(.07,.03,.058),Hi,C('#a88a4c'),0,-.172,.045);for(const s of [-1,1])put(bx3(.075,.055,.085),Hi,GA,s*.125,-.135,.03,0,0,s*.35);
  if(i!==1&&i!==4)put(new T.TorusGeometry(.082,.036,10,22),Ce,FO,0,-.03,.672,.14,0,0,1.05,1.1,1);if(i===0||i===3)put(new T.ConeGeometry(.085,.15,4),Ce,FO,0,-.15,.61,-PI/2-.2,0,0,1,.45,1)
 }else if(st===1){ // tout en rondeurs : un seul volume souple par membre
  const buste=(x,y,z)=>z<.077?[Hi,Ab,smooth(-.06,.077,z)]:z<.3?[Ab,To,smooth(.1,.3,z)]:[To,Ce,smooth(.33,.55,z)];
  const pr=[[0,-.18],[.14,-.165],[.215,-.1],[.24,0],[.258,.1],[.262,.2],[.252,.32],[.24,.42],[.212,.51],[.165,.585],[.1,.635],[.075,.67],[.072,.73]].map(([r,h])=>new T.Vector2(r,h)),t=new T.LatheGeometry(pr,30);t.rotateX(PI/2);put(t,buste,(x,y,z)=>z<.02?B_:A_,0,-.035,0,0,0,0,1.02,.84,1);
  put(new T.TorusGeometry(.238,.022,10,30),buste,BO,0,-.035,.03,0,0,0,1.03,.86,1);
  for(const s of [-1,1]){const S_=s>0?'L':'R',ua=B('UpperArm'+S_),la=B('LowerArm'+S_),wr=B('Wrist'+S_),ul=B('UpperLeg'+S_),ll=B('LowerLeg'+S_),ft=B('Foot'+S_);
   const bras=(x)=>{const u=abs(x);return u<.18?[Ce,ua,smooth(.09,.18,u)]:[ua,la,smooth(.29,.43,u)]};
   const ga=new T.CylinderGeometry(.084,.1,.5,18,14);ga.rotateZ(-PI/2);if(s<0)ga.rotateZ(PI);put(ga,bras,x=>abs(x)<.36?A_:PO,s*.37,-.055,.54);put(sp(.103),bras,A_,s*.125,-.055,.535);put(sp(.086),la,PO,s*.61,-.07,.544);
   put(sp(.074),wr,PO,s*.68,-.08,.544,0,0,0,1.12,1,1);put(sp(.03,12,10),wr,PO,s*.655,-.145,.544);
   const gl_=new T.CylinderGeometry(.128,.104,.96,18,16);gl_.rotateX(PI/2);put(gl_,(x,y,z)=>z>-.3?[Hi,ul,smooth(.1,-.02,z)||1-smooth(-.02,.1,z)]:[ul,ll,1-smooth(-.52,-.34,z)],B_,s*.118,-.05,-.42);
   put(sp(.104),ll,B_,s*.125,-.06,-.875);put(sp(.116),ft,BO,s*.13,-.105,-.915,0,0,0,.95,1.42,.72)}
  // sac à dos et bretelles, foulard pour certains
  const SA=C(['#a5683c','#5f8f5a','#c9553c','#4f7fc0','#d9a03a','#7d68ad'][(i*5+2)%6]),SB=SA.clone().multiplyScalar(.72);put(sp(.15),To,SA,0,.2,.4,0,0,0,1.12,.72,1.28);put(sp(.085),To,SB,0,.29,.33,0,0,0,1.25,.6,1);put(cp(.03,.17),To,SB,0,.2,.6,0,0,PI/2);for(const s of [-1,1])put(cp(.02,.27),(x,y,z)=>[To,Ce,smooth(.33,.55,z)],SB,s*.125,-.215,.43,PI/2+.1,0,0);
  if(i%3===0)put(new T.TorusGeometry(.098,.042,10,24),Ce,C(['#ffd23f','#ffffff','#ff6a4a'][(i/3|0)%3]),0,-.035,.668,.12,0,0);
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
// les chapeaux du cartoon, à la taille de sa tête
const COIF=(()=>{const mk=f=>{const k=new Mk();f((g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>k.add(g,'x',x,y,z,rx,ry,rz,C(c)));return k.geo(k.m.get('x'))},dome=(r,t,sy=1)=>{const g=new T.SphereGeometry(r,24,12,0,PI*2,0,PI*t);g.scale(1,sy,1);return g},an=(r,e,sy=1)=>{const g=new T.TorusGeometry(r,e,8,28);g.rotateX(PI/2);g.scale(1,sy,1);return g},cyl=(a,b,h)=>new T.CylinderGeometry(a,b,h,26),bord=(r1,r2,h)=>{const g=new T.CylinderGeometry(r1,r2,h,28);return g};
 return[a=>{a(dome(.19,.38),'#66704f',0,.73);a(an(.174,.011),'#4a5239',0,.8);a(an(.18,.006),'#3a3f2d',0,.838)}, // casque
  a=>{a(bord(.2,.275,.035),'#8a7d58',0,.797);a(dome(.168,.5,.74),'#948761',0,.805);a(an(.167,.011,1.6),'#5d5439',0,.83)}, // chapeau de brousse
  a=>{a(dome(.18,.42,.92),'#45525f',0,.748);a(an(.171,.009),'#353f49',0,.8);const v=new T.CylinderGeometry(.135,.15,.016,24,1,false,PI/2,PI);v.scale(1,1,1.05);a(v,'#353f49',0,.8,-.125,.13);a(new T.SphereGeometry(.013,10,8),'#353f49',0,.915)}, // casquette
  a=>{a(dome(.187,.44,1.06),'#7c4a3e',0,.735);a(an(.171,.022,1.7),'#68392f',0,.812)}, // bonnet
  a=>{const g=new T.SphereGeometry(.202,26,14);g.scale(1,.32,1);a(g,'#3e434d',.03,.842,.012,0,0,-.13);a(an(.16,.014),'#2c3038',0,.803);a(new T.BoxGeometry(.03,.036,.012),'#a88a4c',-.075,.835,-.148,0,-.42)}, // béret
  a=>{a(dome(.19,.38),'#7a7056',0,.73);a(an(.174,.012),'#575039',0,.8);a(an(.184,.013,1.5),'#3b3a35',0,.835);for(const s of [-1,1])a(new T.CylinderGeometry(.038,.04,.03,16),'#2f3236',s*.045,.842,-.185,PI/2-.25,0,0),a(new T.CylinderGeometry(.029,.029,.034,16),'#9fb0b5',s*.045,.843,-.187,PI/2-.25,0,0)}, // casque et lunettes
  a=>{a(bord(.262,.27,.016),'#69513a',0,.8);a(cyl(.128,.163,.135),'#735a41',0,.868);a(an(.158,.012,1.5),'#3d3026',0,.822);a(dome(.128,.5,.3),'#735a41',0,.934)}, // feutre
  a=>{a(dome(.186,.4),'#6f4038',0,.737);a(an(.172,.012,1.5),'#5a322c',0,.802);a(new T.SphereGeometry(.026,12,8),'#5a322c',0,.81,.18);for(const s of [-1,1])a(new T.ConeGeometry(.026,.12,4),'#6f4038',s*.03,.76,.2,-.25,0,s*.3)} // bandana
 ].map(mk)})();
let CHAC=null;function chac(i){CHAC=CHAC||COIF.map(g=>{const q=g.clone(),p=q.attributes.position;for(let k=0;k<p.count;k++)p.setXYZ(k,p.getX(k)*.82,.777+(p.getY(k)-.8)*.88,p.getZ(k)*.87);return plis(q,50)});return CHAC[i%8]}
const chairM=brut(new T.MeshStandardMaterial({vertexColors:true,roughness:.85,envMapIntensity:.5}),16,0);
// casques, dans le même repère local que l'ancien
// chapeaux du style rond : chacun le sien, et ils s'envolent
const CHAP=(()=>{const mk=f=>{const k=new Mk();f((g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>k.add(g,'x',x,y,z,rx,ry,rz,C(c)));return k.geo(k.m.get('x'))},dome=(r,t,sy=1)=>{const g=new T.SphereGeometry(r,26,14,0,PI*2,0,PI*t);g.scale(1,sy,1);return g},an=(r,e)=>{const g=new T.TorusGeometry(r,e,10,30);g.rotateX(PI/2);return g},cyl=(a,b,h)=>new T.CylinderGeometry(a,b,h,26);
 return[mk(a=>{a(dome(.186,.36),'#7d8c56',0,.732);a(an(.17,.017),'#64733f',0,.81)}), // casque
  mk(a=>{a(cyl(.29,.3,.018),'#f2cf74',0,.8);a(an(.293,.012),'#e0b552',0,.8);a(dome(.166,.5,.82),'#f6d885',0,.8);a(an(.166,.02),'#e8483c',0,.822)}), // paille
  mk(a=>{a(cyl(.168,.18,.17),'#b9c6d6',0,.875);a(cyl(.15,.168,.02),'#cfd9e6',0,.968);a(an(.182,.014),'#93a3b8',0,.795);a(new T.CapsuleGeometry(.021,.2,4,12),'#4a5570',0,.86,.29,PI/2)}), // casserole
  mk(a=>{a(dome(.19,.42),'#e8483c',0,.735);a(an(.172,.034),'#ffffff',0,.795);a(new T.SphereGeometry(.062,16,12),'#ffffff',0,.955);a(an(.152,.012),'#ffffff',0,.862)}), // bonnet
  mk(a=>{a(new T.BoxGeometry(.36,.025,.36),'#ff7a2e',0,.795);a(cyl(.115,.152,.12),'#ff7a2e',0,.865);a(cyl(.082,.115,.105),'#ffffff',0,.975);a(cyl(.022,.082,.17),'#ff7a2e',0,1.11);a(new T.SphereGeometry(.022,12,8),'#ff7a2e',0,1.195)}), // cône
  mk(a=>{const g=new T.SphereGeometry(.215,28,16);g.scale(1,.36,1);a(g,'#33466e',.035,.845,.01,0,0,-.12);a(an(.158,.02),'#26365a',0,.8);a(new T.CapsuleGeometry(.01,.03,3,8),'#33466e',.045,.935)}), // béret
  mk(a=>{a(cyl(.15,.155,.15),'#ffffff',0,.86);a(an(.156,.014),'#dfe6f0',0,.795);for(let i=0;i<7;i++){const t=i*.9;a(new T.SphereGeometry(.082,14,10),'#ffffff',cos(t)*.1,.965,sin(t)*.1)}a(new T.SphereGeometry(.11,16,12),'#ffffff',0,.985)}), // toque
  mk(a=>{a(dome(.186,.38),'#aab6c6',0,.732);a(an(.174,.022),'#c98f3a',0,.8);a(new T.BoxGeometry(.03,.02,.36),'#c98f3a',0,.918);for(const s of [-1,1]){a(cyl(.034,.046,.1),'#fff0d2',s*.2,.86,0,0,0,-s*1.15);a(cyl(.006,.034,.15),'#fff0d2',s*.265,.945,0,0,0,-s*.35)}})]})(); // viking
const CASQ=[null,(()=>{const c=C('#7d8c56'),k=new Mk();k.add(new T.SphereGeometry(.186,28,14,0,PI*2,0,PI*.36),'x',0,.732,0,0,0,0,c);const t=new T.TorusGeometry(.17,.015,8,28);t.rotateX(PI/2);k.add(t,'x',0,.81,0,0,0,0,C('#64733f'));return k.geo(k.m.get('x'))})(),(()=>{const c=C('#5d6b3c'),k=new Mk();k.add(new T.BoxGeometry(.31,.13,.31),'x',0,.86,0,0,0,0,c).add(new T.BoxGeometry(.33,.03,.35),'x',0,.8,-.01,0,0,0,C('#48542c')).add(new T.BoxGeometry(.2,.04,.2),'x',0,.94,0,0,0,0,c);return k.geo(k.m.get('x'))})()];
// range les pièces du corps selon le style
// têtes, mains et pieds : plus proches du réel en cartoon, plus gros dans les autres styles
const PROP={Head:.85,WristL:.88,WristR:.88,FootL:.92,FootR:.92};
Bot.prototype.habille=function(){if(!this.mdl)return;this.ech0=this.ech0||Object.keys(PROP).map(k=>[this.bn[k],this.bn[k].scale.clone(),PROP[k]]);for(const [b,e,k] of this.ech0)b.scale.copy(e).multiplyScalar(STY?1:k);if(!this.kit){this.kit=[];this.base_=[];this.mdl.traverse(o=>{if(o.isSkinnedMesh)this.base_.push(o)})}
 if(!this.kit[STY]){const o=this.base_[0],m=new T.SkinnedMesh(corps(STY,this.vi,o.skeleton),chairM);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;o.parent.add(m);m.bind(o.skeleton,o.bindMatrix);this.kit[STY]=m}
 for(const o of this.base_)o.visible=!STY;for(const k of [0,1,2])if(this.kit[k])this.kit[k].visible=STY===k;this.vest.visible=this.yeux.visible=!STY;this.hel0=this.hel0||this.hel.geometry;this.hel.geometry=STY===2?CASQ[2]:STY?CHAP[(this.vi*5+3)%8]:chac(this.vi*5+3);if(this.w!=null)this.arm(this.w)};
// style rond : le buste et la tête suivent le mouvement avec du retard, comme un pantin mou
Bot.prototype.mollesse=function(dt){if(STY!==1||!this.mdl||this.dead)return;const m=this.mou||(this.mou={x:new Sp(64,4.6),z:new Sp(58,4.2)}),sy=sin(this.yaw),cy_=cos(this.yaw),f=-(this.v.x*sy+this.v.z*cy_),l=this.v.x*cy_-this.v.z*sy,B=this.bn,s=hypot(f,l),D=V(cy_,0,-sy),F=V(-sy,0,-cy_),h=min(dt,.05);
 const a=clamp(m.x.up(h,-f*.045),-.6,.6),b=clamp(m.z.up(h,-l*.07),-.6,.6),pas=sin(this.ph)*min(1,s/3);
 rotW(B.Abdomen,D,a*.55);rotW(B.Torso,F,b*.6+pas*.13);rotW(B.Head,D,a*.9+abs(pas)*.08);rotW(B.Head,F,b*.9-pas*.2);this.mdl.scale.y=1+.03*cos(this.ph*2)*min(1,s/3)};
const flinch0=Bot.prototype.flinch;Bot.prototype.flinch=function(z,imp,d){flinch0.call(this,z,imp,d);if(STY===1&&this.mou){this.mou.x.v+=rnd(3,5)*(random()<.7?1:-1);this.mou.z.v+=sr()*6}};
// abattu : il décolle un peu avant de retomber
const drop0=Bot.prototype.drop;Bot.prototype.drop=function(z,imp,d,dist){drop0.call(this,z,imp,d,dist);if(STY===1){this.pop=max(this.pop,rnd(2.3,3.3));this.py=.01;this.v.x*=1.6;this.v.z*=1.6}if(this.mdl)this.mdl.scale.y=1};
const dress0=Bot.prototype.dress;Bot.prototype.dress=function(i){this.vi=i;dress0.call(this,i);this.habille()};
