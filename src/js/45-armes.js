/* ---------- armes ---------- */
class Mk{constructor(){this.m=new Map()}add(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,c){g=g.index?g.toNonIndexed():g;_o.position.set(x,y,z);_o.rotation.set(rx,ry,rz);_o.scale.setScalar(1);_o.updateMatrix();g.applyMatrix4(_o.matrix);if(!this.m.has(m))this.m.set(m,{p:[],n:[],c:[]});const q=this.m.get(m),P=g.attributes.position.array,N=g.attributes.normal.array;for(let i=0;i<P.length;i++){q.p.push(P[i]);q.n.push(N[i])}if(c)for(let i=0;i<P.length/3;i++)q.c.push(c.r,c.g,c.b);return this}
 out(){const g=new T.Group();for(const [m,q] of this.m)g.add(new T.Mesh(this.geo(q),m));return g}
 geo(q){const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(q.p,3));b.setAttribute('normal',new T.Float32BufferAttribute(q.n,3));if(q.c.length)b.setAttribute('color',new T.Float32BufferAttribute(q.c,3));return b}}
function rb(w,h,d,r=.004){r=min(r,w*.45,h*.45,d*.45);const s=new T.Shape(),a=w/2-r,b=h/2-r;s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:2});g.translate(0,0,-d/2+r);return g}
const cy=(r,l,r2=r,n=18)=>{const g=new T.CylinderGeometry(r2,r,l,n);g.rotateX(-PI/2);return g},cp=(r,l)=>new T.CapsuleGeometry(r,l,5,12);
const S=(c,r,m)=>new T.MeshStandardMaterial({color:C(c),roughness:r,metalness:m,envMapIntensity:1.1});
const gm=S('#3a3f42',.42,.75),dk=S('#1d2022',.55,.5),py=S('#2b2e2f',.72,.05),tn=S('#a08a64',.62,.08),br=S('#d8a648',.28,.9),glv=S('#4a4c41',.9,0),glp=S('#26282a',.85,0),slv=S('#74765a',.95,0),wht=new T.MeshBasicMaterial({color:'#d8ffd0'});
const HOLO=new T.MeshBasicMaterial({color:'#9fd8e8',transparent:true,opacity:.07,depthWrite:false,stencilWrite:true,stencilRef:1,stencilZPass:T.ReplaceStencilOp,side:T.DoubleSide});
const dotM=new T.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false,stencilWrite:true,stencilRef:1,stencilFunc:T.EqualStencilFunc,map:tex(128,(g)=>{g.clearRect(0,0,128,128);g.strokeStyle=g.fillStyle='#ff2d18';g.lineWidth=9;g.beginPath();g.arc(64,64,48,0,7);g.stroke();for(let i=0;i<4;i++){g.save();g.translate(64,64);g.rotate(i*PI/2);g.fillRect(-4.5,38,9,22);g.restore()}g.beginPath();g.arc(64,64,9,0,7);g.fill()})});
function hand(right){const k=new Mk(),s=right?1:-1;k.add(rb(.05,.085,.075,.02),glv,0,0,0);k.add(rb(.052,.04,.05,.012),glp,s*.012,.03,.0);
 for(let i=0;i<4;i++){k.add(cp(.0105,.028),glv,-s*.03,.03-i*.021,-.028,0,0,PI/2);k.add(cp(.0098,.02),glp,-s*.044,.03-i*.021,-.008,PI/2,0,0)}k.add(cp(.012,.035),glv,s*.008,.047,-.02,PI/2.4,0,0);return k}
function arms(g,rh,lh){const r=hand(true);r.add(cp(.036,.4),slv,.071,-.13,.23,PI/2+.5,0,-.3);r.add(cy(.038,.04,.041),slv,.022,-.05,.08,.5,.3,0);const R1=r.out();R1.position.set(...rh);g.add(R1);g.R=R1;
 const l=hand(false);l.add(cp(.036,.4),slv,-.098,-.125,.22,PI/2+.5,0,.42);l.add(cy(.038,.04,.041),slv,-.03,-.05,.08,.5,-.42,0);const L=l.out();L.position.set(...lh);L.rotation.set(0,0,.0);g.add(L);g.L=L;g.L0=L.position.clone();return g}
function fl(){const g=new T.Group(),m=new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false,map:tex(128,(c,n)=>{c.fillStyle='#000';c.fillRect(0,0,n,n);c.translate(64,64);c.globalCompositeOperation='lighter';for(let i=0;i<9;i++){c.rotate(i*2.4);const l=26+R()*36,q=c.createLinearGradient(0,0,l,0);q.addColorStop(0,'#fff1c4');q.addColorStop(.4,'#ff9a38');q.addColorStop(1,'#000');c.fillStyle=q;c.beginPath();c.moveTo(0,-7);c.quadraticCurveTo(l*.5,-5,l,0);c.quadraticCurveTo(l*.5,5,0,7);c.fill()}const q=c.createRadialGradient(0,0,2,0,0,30);q.addColorStop(0,'#fff');q.addColorStop(1,'#000');c.fillStyle=q;c.fillRect(-64,-64,128,128)})});
 const a=new T.Mesh(new T.PlaneGeometry(1,1),m);g.add(a);for(let i=0;i<2;i++){const b=new T.Mesh(new T.PlaneGeometry(1.5,.5),m);b.position.z=-.5;b.rotation.set(i*PI/2,PI/2,0,'YXZ');g.add(b)}g.visible=false;return g}
function gRifle(){const g=new T.Group(),k=new Mk();
 k.add(rb(.05,.058,.25,.007),gm,0,.036,-.06).add(rb(.044,.052,.2,.006),py,0,-.012,-.045).add(rb(.05,.06,.075,.006),py,0,-.03,-.115);
 k.add(rb(.052,.056,.3,.012),tn,0,.034,-.335);for(let i=0;i<6;i++)for(const s of [-1,1]){k.add(rb(.004,.014,.034,.0015),dk,s*.0262,.042,-.215-i*.046);k.add(rb(.004,.009,.034,.0015),dk,s*.0262,.02,-.215-i*.046)}
 k.add(rb(.021,.01,.54,.002),dk,0,.069,-.215);for(let i=0;i<26;i++)k.add(rb(.023,.005,.011,.001),dk,0,.076,.045-i*.0205);
 k.add(cy(.0098,.16),dk,0,.036,-.55).add(cy(.0155,.075,.0165,8),gm,0,.036,-.65);for(let i=0;i<3;i++)k.add(rb(.036,.007,.009,.001),dk,0,.036,-.632-i*.02);
 k.add(rb(.03,.03,.03,.004),dk,0,.045,-.5).add(cy(.011,.09,.011),gm,0,.005,-.45);
 k.add(cy(.0165,.13),gm,0,.026,.11).add(rb(.038,.105,.135,.012),tn,0,.0,.205).add(rb(.032,.03,.12,.01),tn,0,.055,.19).add(rb(.036,.12,.014,.005),dk,0,0,.277);
 k.add(rb(.034,.105,.046,.011),py,0,-.082,.03,-.32).add(rb(.012,.005,.066,.002),dk,0,-.056,-.032).add(rb(.012,.028,.005,.002),dk,0,-.044,-.066).add(rb(.007,.022,.006,.002),gm,0,-.042,-.028,.25);
 k.add(rb(.004,.02,.06,.001),dk,.0255,.04,-.075).add(cy(.006,.008),gm,-.026,-.012,.0,0,PI/2).add(rb(.004,.007,.02,.001),gm,-.027,-.012,-.008,.4);
 k.add(rb(.044,.016,.085,.004),dk,0,.087,-.05).add(rb(.0045,.046,.055,.002),dk,-.025,.115,-.055).add(rb(.0045,.046,.055,.002),dk,.025,.115,-.055).add(rb(.0545,.0045,.055,.002),dk,0,.139,-.055).add(cy(.007,.01),gm,.031,.1,-.03,0,PI/2);
 g.add(k.out());const ln=new T.Mesh(new T.PlaneGeometry(.046,.044),HOLO);ln.position.set(0,.116,-.07);ln.renderOrder=5;g.add(ln);const dt=new T.Mesh(new T.PlaneGeometry(2.5,2.5),dotM);dt.position.set(0,.116,-60);dt.renderOrder=6;g.add(dt);g.opt=[ln,dt];
 const m=new Mk();for(let i=0;i<5;i++)m.add(rb(.025,.042,.062-.0,.004),i===4?dk:py,0,-.02-i*.036,-.004-i*i*.0024,i*.055);m.add(cy(.0045,.03),br,0,.008,-.004);g.mag=new T.Group();g.mag.add(m.out());g.mag.position.set(0,-.045,-.118);g.add(g.mag);
 const b=new Mk().add(rb(.05,.009,.022,.002),dk,0,.066,.072).add(rb(.005,.016,.055,.001),gm,.0275,.04,-.075).out();g.bolt=b;g.add(b);
 arms(g,[0,-.075,.032],[-.004,-.012,-.33]);g.L.rotation.z=.9;g.mz=V(0,.036,-.7);g.ej=V(.035,.045,-.07);g.sy=.116;g.sz=-.29;return g}
function gSniper(){const g=new T.Group(),k=new Mk();
 k.add(rb(.046,.06,.34,.012),tn,0,-.004,-.18).add(cy(.02,.3),gm,0,.036,-.07).add(rb(.044,.075,.24,.014),tn,0,-.012,.17,.06).add(rb(.036,.035,.13,.012),tn,0,.045,.18).add(rb(.04,.115,.018,.006),dk,0,-.015,.295).add(rb(.036,.1,.048,.014),tn,0,-.075,.055,-.45);
 k.add(cy(.0125,.56,.0095),dk,0,.036,-.55).add(cy(.018,.1,.018,8),gm,0,.036,-.86);for(let i=0;i<3;i++)k.add(rb(.04,.008,.013,.001),dk,0,.036,-.835-i*.026);
 k.add(cy(.0165,.24),dk,0,.098,-.09).add(cy(.0165,.07,.028),dk,0,.098,-.24).add(cy(.028,.05),dk,0,.098,-.3).add(cy(.024,.075),dk,0,.098,.06).add(cy(.012,.05),gm,0,.12,-.08,PI/2).add(cy(.012,.05),gm,.02,.098,-.08,0,PI/2);for(const z of [-.16,.0])k.add(rb(.026,.035,.022,.004),gm,0,.072,z);
 k.add(rb(.012,.005,.07,.002),dk,0,-.05,-.01).add(rb(.007,.024,.006,.002),gm,0,-.038,-.004,.25);for(const s of [-1,1])k.add(cy(.006,.2),gm,s*.02,-.03,-.42);
 g.add(k.out());const m=new Mk().add(rb(.03,.065,.09,.005),dk,0,-.03,0);g.mag=new T.Group();g.mag.add(m.out());g.mag.position.set(0,-.04,-.09);g.add(g.mag);
 const b=new Mk().add(cy(.009,.09),gm,0,.036,.06).add(cp(.0055,.045),gm,.034,.026,.075,0,0,PI/2.6).add(new T.SphereGeometry(.0125,12,10),dk,.06,.012,.075).out();g.bolt=b;g.add(b);
 arms(g,[0,-.07,.06],[-.004,-.045,-.27]);g.L.rotation.z=.9;g.mz=V(0,.036,-.93);g.ej=V(.03,.05,-.03);g.sy=.098;g.sz=-.16;return g}
function gPistol(){const g=new T.Group(),k=new Mk();
 k.add(rb(.026,.022,.175,.004),py,0,0,-.06).add(rb(.03,.11,.046,.01),py,0,-.058,.014,-.2).add(rb(.012,.005,.05,.002),py,0,-.036,-.045).add(rb(.012,.03,.006,.002),py,0,-.024,-.071).add(rb(.007,.02,.006,.002),gm,0,-.02,-.035,.25).add(cy(.007,.02),dk,0,.024,-.155);g.add(k.out());
 const b=new Mk().add(rb(.028,.03,.19,.005),gm,0,.026,-.062);for(let i=0;i<6;i++)b.add(rb(.0292,.022,.003,.0008),dk,0,.026,.018-i*.0065);b.add(rb(.004,.009,.008,.001),dk,0,.0445,-.148).add(rb(.0085,.01,.008,.001),dk,-.0078,.045,.022).add(rb(.0085,.01,.008,.001),dk,.0078,.045,.022);for(const [x,z] of [[0,-.1435],[-.0078,.0265],[.0078,.0265]])b.add(new T.SphereGeometry(.0017,8,6),wht,x,.046,z);b.add(rb(.004,.012,.034,.001),br,.0128,.03,-.055);g.bolt=b.out();g.add(g.bolt);
 const m=new Mk().add(rb(.021,.1,.034,.004),dk,0,0,0,-.2).add(rb(.028,.012,.046,.004),py,0,-.054,.011,-.2).out();g.mag=m;m.position.set(0,-.066,.016);g.add(m);
 arms(g,[0,-.055,.02],[-.012,-.068,.0]);g.L.rotation.set(.1,.25,.12);g.mz=V(0,.026,-.17);g.ej=V(.02,.04,-.05);g.sy=.0475;g.sz=-.42;return g}
function gShotgun(){const g=new T.Group(),k=new Mk();
 k.add(rb(.044,.066,.22,.009),gm,0,.012,-.06).add(cy(.0125,.5),dk,0,.036,-.42).add(cy(.0115,.4),gm,0,.008,-.37).add(rb(.036,.012,.02,.003),dk,0,.02,-.55).add(new T.SphereGeometry(.0045,8,6),br,0,.061,-.655).add(rb(.005,.014,.01,.001),dk,0,.053,-.655);
 k.add(rb(.036,.1,.05,.014),tn,0,-.062,.045,-.5).add(rb(.04,.062,.2,.014),tn,0,-.018,.16,.12).add(rb(.038,.1,.05,.012),tn,0,-.03,.265).add(rb(.038,.108,.014,.005),dk,0,-.03,.295).add(rb(.012,.005,.07,.002),dk,0,-.052,-.02).add(rb(.007,.022,.006,.002),gm,0,-.036,-.014,.25).add(rb(.014,.006,.16,.002),dk,0,.047,-.06);g.add(k.out());
 const b=new Mk().add(rb(.05,.044,.15,.014),tn,0,.004,-.34);for(let i=0;i<5;i++)b.add(rb(.052,.03,.006,.002),dk,0,.004,-.29-i*.024);g.bolt=b.out();g.add(g.bolt);
 g.mag=new T.Group();g.mag.add(new Mk().add(cy(.0095,.045),S('#a83222',.6,0),0,0,-.0).add(cy(.0098,.012),br,0,0,.026).out());g.mag.position.set(0,.0,-.07);g.add(g.mag);
 arms(g,[0,-.066,.045],[-.004,-.034,-.34]);g.L.rotation.z=.9;g.mz=V(0,.036,-.7);g.ej=V(.03,.025,-.06);g.sy=.066;g.sz=-.3;return g}
function gSmg(){const g=new T.Group(),k=new Mk();
 k.add(rb(.044,.062,.27,.01),py,0,.03,-.08).add(rb(.04,.045,.1,.008),py,0,-.01,-.09).add(rb(.042,.04,.13,.012),dk,0,.024,-.27).add(cy(.0085,.1),dk,0,.034,-.37).add(cy(.014,.05),gm,0,.034,-.41);
 k.add(rb(.032,.1,.045,.011),py,0,-.075,.03,-.3).add(rb(.012,.005,.06,.002),dk,0,-.05,-.03).add(rb(.007,.02,.006,.002),gm,0,-.036,-.026,.25).add(rb(.02,.006,.24,.002),dk,0,.063,-.08);
 for(const s of [-1,1])k.add(cy(.005,.2),gm,s*.017,.03,.14);k.add(rb(.044,.1,.016,.006),dk,0,.0,.245);
 const t=new T.TorusGeometry(.0085,.0022,8,20);k.add(t,dk,0,.09,.02).add(rb(.012,.02,.012,.002),dk,0,.073,.02).add(rb(.03,.026,.014,.003),dk,0,.055,-.31).add(rb(.003,.024,.004,.0008),dk,0,.078,-.31).add(rb(.004,.022,.01,.001),dk,-.012,.076,-.31).add(rb(.004,.022,.01,.001),dk,.012,.076,-.31);g.add(k.out());
 const m=new Mk();for(let i=0;i<5;i++)m.add(rb(.021,.04,.034,.004),i===4?dk:py,0,-.02-i*.036,-i*i*.0014,i*.03);g.mag=new T.Group();g.mag.add(m.out());g.mag.position.set(0,-.03,-.105);g.add(g.mag);
 g.bolt=new Mk().add(cy(.006,.03),gm,-.03,.044,-.12,0,PI/2).add(rb(.004,.014,.045,.001),gm,.0225,.036,-.09).out();g.add(g.bolt);
 arms(g,[0,-.068,.03],[-.004,-.018,-.27]);g.L.rotation.z=.9;g.mz=V(0,.034,-.45);g.ej=V(.03,.04,-.08);g.sy=.09;g.sz=-.3;return g}
function gFists(){const g=new T.Group();g.mag=new T.Group();g.bolt=new T.Group();g.add(g.mag,g.bolt);arms(g,[.13,-.01,.02],[-.13,-.01,-.06]);g.R.rotation.set(-.25,.25,.5);g.L.rotation.set(-.25,-.25,-.5);g.mz=V(0,0,-.2);g.ej=V();g.sy=0;g.sz=-.42;return g}
const FIST=5,RAR=[{n:'commun',c:'#d5dcdc'},{n:'rare',c:'#4fb0ff'},{n:'épique',c:'#ffb02e'}];
const W=[
 {name:'Fusil MR-7',make:gRifle,rpm:720,auto:1,dmg:27,hs:2.1,vel:640,mag:30,res:180,ads:.2,zoom:1.45,hip:[.125,-.15,-.43],spr:[1.7,.045],bloom:[.24,.035],kz:.034,kr:.036,ky:.012,rec:n=>[n===0?.78:n<9?.5:.3,.2*sin(n*.62+.5)+.06*sr()],rt:[2,2.55],snd:{len:.13,body:1.25,hi:6200,lo:420,th:1.35,f:172,rev:.85},ret:9,shk:.13,fs:.24},
 {name:'Fusil de précision L-90',make:gSniper,rpm:48,bolt:1,dmg:88,hs:2.4,vel:820,mag:5,res:35,ads:.32,zoom:6,scope:1,hip:[.13,-.155,-.44],spr:[4,0],bloom:[0,0],kz:.1,kr:.12,ky:.03,rec:()=>[3.1,rnd(-.5,.5)],rt:[2.6,3],snd:{len:.24,body:1.5,hi:5200,lo:190,th:1.8,f:128,rev:1.7},ret:4.5,shk:.4,fs:.4},
 {name:'Pistolet P-11',make:gPistol,rpm:420,dmg:34,hs:2,vel:380,mag:15,res:75,ads:.14,zoom:1.2,hip:[.1,-.12,-.44],spr:[1.3,.08],bloom:[.5,.12],kz:.03,kr:.13,ky:.02,rec:()=>[1.05,rnd(-.3,.3)],rt:[1.35,1.7],snd:{len:.1,body:1,hi:7200,lo:600,th:1,f:215,rev:.6},ret:11,shk:.12,fs:.17},
 {name:'Fusil à pompe T-12',make:gShotgun,rpm:78,bolt:1,pump:1,pel:9,dmg:15,hs:1.5,vel:400,mag:6,res:36,ads:.22,zoom:1.2,hip:[.12,-.135,-.42],spr:[2.9,2.1],bloom:[0,0],kz:.085,kr:.13,ky:.03,rec:()=>[2.6,rnd(-.5,.5)],rt:[2.2,2.6],snd:{len:.2,body:1.6,hi:4600,lo:240,th:1.7,f:140,rev:1.2},ret:7,shk:.34,fs:.36},
 {name:'PM K-5',make:gSmg,rpm:880,auto:1,dmg:19,hs:1.8,vel:420,mag:32,res:192,ads:.15,zoom:1.25,hip:[.11,-.14,-.42],spr:[1.35,.12],bloom:[.17,.05],kz:.022,kr:.03,ky:.014,rec:n=>[n<6?.36:.27,.24*sin(n*.8)+.09*sr()],rt:[1.8,2.2],snd:{len:.09,body:1,hi:7000,lo:650,th:.95,f:205,rev:.5},ret:10,shk:.09,fs:.17},
 {name:'Mains nues',make:gFists,melee:1,rpm:125,dmg:34,hs:1.5,vel:1,mag:1,res:0,ads:.2,zoom:1,hip:[0,-.17,-.44],spr:[.4,.4],bloom:[0,0],kz:0,kr:0,ky:0,rec:()=>[0,0],rt:[1,1],snd:{},ret:9,shk:.05,fs:.1}];
const rig=new T.Group();vs.add(rig);
for(const w of W){w.g=w.make();w.g.visible=false;rig.add(w.g);w.fl=fl();w.fl.position.copy(w.g.mz);w.g.add(w.fl);w.L0=w.g.L.position.clone();w.M0=w.g.mag.position.clone()}
class Sp{constructor(k,d){this.k=k;this.d=d;this.x=this.v=0}up(dt,t=0){const n=Math.ceil(dt*240),h=dt/n;for(let i=0;i<n;i++){this.v+=((t-this.x)*this.k-this.v*this.d)*h;this.x+=this.v*h}return this.x}}
const sp={z:new Sp(420,24),rx:new Sp(340,21),ry:new Sp(300,19),rz:new Sp(260,15),sx:new Sp(130,17),sy:new Sp(130,17),dip:new Sp(150,16),cz:new Sp(210,15),lean:new Sp(70,14)};
const tr=(p,k)=>{if(p<=k[0][0])return k[0].slice(1);for(let i=1;i<k.length;i++)if(p<=k[i][0]){const a=k[i-1],b=k[i],t=ss((p-a[0])/(b[0]-a[0]));return a.slice(1).map((v,j)=>lerp(v,b[j+1],t))}return k[k.length-1].slice(1)};
