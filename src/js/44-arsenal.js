/* ---------- modèles : KR-762, LX-8, DM-4, VS-9, R-44, C-2 ---------- */
// matières propres à ces armes, créées au premier usage
const AM={};const am_=(k,...a)=>AM[k]||(AM[k]=S(...a));
const wood_=()=>am_('w','#5c3219',.55,.02),steel_=()=>am_('s','#565c60',.3,.85),blue_=()=>am_('b','#2a3038',.34,.8),olive_=()=>am_('o','#5a6244',.75,.05),grey_=()=>am_('g','#7f868a',.6,.15);
function tube(r,l,n=18){const g=new T.CylinderGeometry(r,r,l,n,1,true);g.rotateX(-PI/2);return g}
function gKR(){const g=new T.Group(),k=new Mk(),wd=wood_();
 k.add(rb(.044,.05,.27,.005),gm,0,.008,-.07).add(rb(.04,.026,.2,.012),gm,0,.042,-.06).add(rb(.03,.02,.05,.005),dk,0,.054,-.175);
 k.add(rb(.05,.042,.17,.016),wd,0,.012,-.285).add(rb(.042,.028,.15,.013),wd,0,.05,-.28).add(cy(.0095,.3),dk,0,.02,-.5).add(cy(.0085,.17),gm,0,.05,-.42).add(cy(.014,.05,.0165,10),dk,0,.02,-.665);
 k.add(rb(.012,.045,.014,.003),dk,0,.045,-.59).add(rb(.003,.02,.003,.0006),dk,0,.072,-.59);for(const s of [-1,1])k.add(rb(.003,.026,.012,.001),dk,s*.0095,.074,-.59);
 for(const s of [-1,1])k.add(rb(.008,.014,.008,.001),dk,s*.0065,.071,-.175);
 k.add(rb(.036,.1,.24,.014),wd,0,-.024,.18,.13).add(rb(.038,.112,.012,.004),dk,0,-.04,.3,.05).add(rb(.032,.098,.042,.012),wd,0,-.072,.035,-.35).add(rb(.012,.005,.066,.002),dk,0,-.046,-.03).add(rb(.007,.024,.006,.002),gm,0,-.032,-.024,.25).add(rb(.003,.012,.1,.001),steel_(),.0235,.014,-.05,.08);g.add(k.out());
 const m=new Mk(),mg=am_('mg','#4d2413',.45,.02);for(let i=0;i<6;i++)m.add(rb(.026,.04,.066,.005),mg,0,-.018-i*.031,-.002-i*i*.0052,i*.115);g.mag=new T.Group();g.mag.add(m.out());g.mag.position.set(0,-.014,-.115);g.add(g.mag);
 g.bolt=new Mk().add(rb(.004,.014,.07,.001),steel_(),.0205,.03,-.08).add(cy(.005,.03),steel_(),.036,.03,-.105,0,PI/2).out();g.add(g.bolt);
 arms(g,[0,-.066,.036],[-.004,-.028,-.29]);g.L.rotation.z=.9;g.mz=V(0,.02,-.7);g.ej=V(.035,.035,-.08);g.sy=.079;g.sz=-.28;return g}
function gLX(){const g=new T.Group(),k=new Mk(),o=olive_();
 k.add(rb(.06,.075,.34,.008),gm,0,.016,-.07).add(rb(.064,.022,.26,.006),dk,0,.063,-.06).add(rb(.058,.05,.16,.012),o,0,.008,-.31).add(cy(.0135,.42),dk,0,.036,-.54).add(cy(.019,.06,.021,8),gm,0,.036,-.77);for(let i=0;i<9;i++)k.add(cy(.0185,.006),dk,0,.036,-.42-i*.024);
 k.add(cy(.01,.3),gm,0,.004,-.5);for(const s of [-1,1])k.add(cy(.006,.26),gm,s*.016,-.02,-.52,.03).add(rb(.012,.008,.03,.002),dk,s*.016,-.024,-.39);
 k.add(rb(.05,.115,.2,.016),o,0,-.012,.2).add(rb(.054,.125,.016,.006),dk,0,-.012,.305).add(rb(.036,.1,.048,.012),py,0,-.082,.04,-.3).add(rb(.013,.005,.07,.002),dk,0,-.052,-.03).add(rb(.008,.024,.006,.002),gm,0,-.038,-.024,.25);
 k.add(rb(.012,.012,.13,.004),dk,.052,.098,-.18).add(rb(.012,.05,.012,.003),dk,.046,.08,-.235).add(rb(.012,.05,.012,.003),dk,.046,.08,-.125);
 k.add(rb(.034,.012,.03,.003),dk,0,.078,.02).add(rb(.0045,.02,.012,.001),dk,-.011,.092,.02).add(rb(.0045,.02,.012,.001),dk,.011,.092,.02).add(rb(.026,.026,.018,.003),dk,0,.06,-.62).add(rb(.0034,.028,.004,.0006),dk,0,.085,-.62);g.add(k.out());
 const m=new Mk().add(rb(.085,.12,.12,.012),o,-.012,-.075,0).add(rb(.088,.014,.124,.004),dk,-.012,-.02,0);for(let i=0;i<7;i++)m.add(cy(.0058,.052,.004),br,-.05+i*.003,-.004+i*.0095,-.0,0,0,0);g.mag=new T.Group();g.mag.add(m.out());g.mag.position.set(0,-.02,-.12);g.add(g.mag);
 g.bolt=new Mk().add(rb(.028,.014,.018,.003),dk,.042,.02,-.05).add(rb(.004,.012,.09,.001),steel_(),.0315,.02,-.08).out();g.add(g.bolt);
 arms(g,[0,-.075,.042],[-.004,-.034,-.31]);g.L.rotation.z=.9;g.mz=V(0,.036,-.81);g.ej=V(.04,.01,-.08);g.sy=.097;g.sz=-.25;return g}
function gDM(){const g=new T.Group(),k=new Mk(),q=grey_();
 k.add(rb(.05,.06,.27,.007),q,0,.036,-.07).add(rb(.045,.054,.21,.006),q,0,-.012,-.05).add(rb(.05,.052,.36,.012),q,0,.034,-.38);for(let i=0;i<7;i++)for(const s of [-1,1])k.add(rb(.004,.022,.03,.004),dk,s*.0252,.034,-.24-i*.046);
 k.add(rb(.021,.01,.6,.002),dk,0,.069,-.25).add(cy(.0112,.3),dk,0,.036,-.68).add(cy(.017,.09,.017,8),dk,0,.036,-.86);for(let i=0;i<4;i++)k.add(rb(.039,.006,.01,.001),gm,0,.036,-.83-i*.02);
 k.add(cy(.0165,.1),gm,0,.026,.1).add(rb(.036,.06,.16,.012),q,0,.03,.2).add(rb(.03,.07,.05,.01),q,0,-.03,.24).add(rb(.036,.13,.016,.006),dk,0,-.004,.285).add(rb(.034,.105,.046,.012),py,0,-.082,.03,-.28).add(rb(.012,.005,.066,.002),dk,0,-.056,-.032).add(rb(.007,.022,.006,.002),gm,0,-.042,-.028,.25);
 k.add(cy(.0165,.17),dk,0,.112,-.08).add(cy(.0165,.05,.024),dk,0,.112,-.19).add(cy(.024,.04),dk,0,.112,-.235).add(cy(.022,.055),dk,0,.112,.03).add(cy(.011,.04),gm,0,.133,-.08,PI/2);for(const z of [-.14,-.02])k.add(rb(.026,.03,.02,.004),gm,0,.087,z);g.add(k.out());
 g.mag=new T.Group();g.mag.add(new Mk().add(rb(.027,.1,.078,.005),py,0,-.045,-.002,.05).add(rb(.029,.012,.082,.003),dk,0,-.098,-.004,.05).out());g.mag.position.set(0,-.036,-.115);g.add(g.mag);
 g.bolt=new Mk().add(rb(.05,.009,.022,.002),dk,0,.066,.07).add(rb(.005,.017,.06,.001),steel_(),.0275,.04,-.08).out();g.add(g.bolt);
 arms(g,[0,-.075,.032],[-.004,-.012,-.4]);g.L.rotation.z=.9;g.mz=V(0,.036,-.91);g.ej=V(.035,.045,-.07);g.sy=.112;g.sz=-.17;return g}
function gVS(){const g=new T.Group(),k=new Mk();
 k.add(rb(.046,.064,.24,.012),py,0,.022,-.05).add(rb(.04,.04,.1,.008),py,0,-.014,-.08).add(cy(.0235,.36,.0235,24),dk,0,.03,-.36);for(let i=0;i<3;i++)k.add(cy(.0245,.006,.0245,24),gm,0,.03,-.22-i*.11);k.add(cy(.0085,.004),gm,0,.03,-.542).add(rb(.046,.03,.12,.012),py,0,.002,-.25);
 k.add(rb(.034,.095,.22,.014),wood_(),0,-.02,.18,.1).add(rb(.036,.1,.012,.004),dk,0,-.03,.293).add(rb(.032,.098,.044,.012),wood_(),0,-.074,.034,-.32).add(rb(.012,.005,.062,.002),dk,0,-.05,-.03).add(rb(.007,.022,.006,.002),gm,0,-.036,-.024,.25);
 const tz=-.05;k.add(rb(.026,.016,.05,.003),dk,0,.064,tz).add(tube(.0225,.062,28),dk,0,.096,tz);const tr_=new T.TorusGeometry(.0225,.0026,8,30);k.add(tr_.clone(),dk,0,.096,tz-.031).add(tr_,dk,0,.096,tz+.031).add(cy(.008,.014),gm,.028,.096,tz,0,PI/2);dk.side=T.DoubleSide;g.add(k.out());
 const ln=new T.Mesh(new T.CircleGeometry(.0215,28),HOLO);ln.position.set(0,.096,tz-.02);ln.renderOrder=5;g.add(ln);const d=new T.Mesh(new T.PlaneGeometry(.85,.85),new T.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false,stencilWrite:true,stencilRef:1,stencilFunc:T.EqualStencilFunc,map:tex(64,c=>{c.clearRect(0,0,64,64);const q=c.createRadialGradient(32,32,4,32,32,26);q.addColorStop(0,'#ff3a20');q.addColorStop(.45,'#ff3a20');q.addColorStop(1,'rgba(255,40,20,0)');c.fillStyle=q;c.fillRect(0,0,64,64)})}));d.position.set(0,.096,-60);d.renderOrder=6;g.add(d);g.opt=[ln,d];
 g.mag=new T.Group();const m=new Mk();for(let i=0;i<4;i++)m.add(rb(.025,.036,.056,.004),py,0,-.016-i*.03,-i*i*.0036,i*.08);g.mag.add(m.out());g.mag.position.set(0,-.028,-.105);g.add(g.mag);
 g.bolt=new Mk().add(rb(.004,.014,.06,.001),steel_(),.0235,.034,-.07).add(cy(.005,.022),steel_(),.034,.034,-.09,0,PI/2).out();g.add(g.bolt);
 arms(g,[0,-.068,.034],[-.004,-.022,-.27]);g.L.rotation.z=.9;g.mz=V(0,.03,-.55);g.ej=V(.03,.04,-.07);g.sy=.096;g.sz=-.27;return g}
function gR44(){const g=new T.Group(),k=new Mk(),s=steel_();
 k.add(rb(.022,.046,.1,.006),s,0,.012,-.03).add(rb(.02,.012,.1,.003),s,0,.041,-.03).add(cy(.0115,.17,.0115,20),s,0,.026,-.165).add(rb(.017,.02,.165,.004),s,0,.008,-.16).add(rb(.012,.006,.17,.001),s,0,.041,-.162).add(cy(.0065,.006),dk,0,.026,-.251);
 k.add(rb(.004,.016,.018,.001),am_('fr','#d8452c',.5,0),0,.05,-.236).add(rb(.0055,.009,.008,.001),dk,-.0055,.05,.012).add(rb(.0055,.009,.008,.001),dk,.0055,.05,.012);
 k.add(rb(.028,.1,.042,.013),wood_(),0,-.052,.038,-.38).add(rb(.03,.026,.05,.012),wood_(),0,-.098,.062,-.38).add(rb(.01,.005,.044,.002),s,0,-.032,-.024).add(rb(.01,.03,.005,.002),s,0,-.02,-.046).add(rb(.006,.022,.006,.002),dk,0,-.016,-.016,.3);g.add(k.out());
 const c=new Mk().add(cy(.0215,.046,.0215,24),blue_());for(let i=0;i<6;i++){const a=i*PI/3;c.add(cy(.0058,.048),br,cos(a)*.0135,sin(a)*.0135,.001).add(rb(.006,.004,.03,.001),dk,cos(a+PI/6)*.0212,sin(a+PI/6)*.0212,-.008,0,0,a+PI/6+PI/2)}g.cyl=c.out();g.mag=new T.Group();g.mag.add(g.cyl);g.mag.position.set(0,.014,-.036);g.add(g.mag);
 g.bolt=new Mk().add(rb(.007,.026,.012,.002),dk,0,.038,.03,-.5).out();g.add(g.bolt);
 arms(g,[0,-.056,.034],[-.012,-.07,.012]);g.L.rotation.set(.1,.25,.12);g.mz=V(0,.026,-.26);g.ej=V(0,-.02,-.03);g.sy=.0545;g.sz=-.42;return g}
function gC2(){const g=new T.Group(),k=new Mk(),wd=wood_();
 k.add(rb(.046,.056,.1,.008),steel_(),0,.012,-.03).add(rb(.036,.09,.05,.014),wd,0,-.05,.04,-.55).add(rb(.032,.06,.07,.016),wd,0,-.085,.085,-.75).add(rb(.012,.005,.07,.002),dk,0,-.034,-.03).add(rb(.006,.02,.005,.002),gm,0,-.02,-.016,.25).add(rb(.006,.02,.005,.002),gm,0,-.02,-.034,.25).add(rb(.014,.004,.03,.001),dk,0,.041,.0);g.add(k.out());
 const b=new Mk();for(const s of [-1,1])b.add(cy(.0135,.36,.0135,20),blue_(),s*.0135,.018,-.18).add(cy(.0098,.004),dk,s*.0135,.018,-.361).add(cy(.0095,.006),br,s*.0135,.018,.002);b.add(rb(.008,.006,.35,.001),dk,0,.033,-.18).add(new T.SphereGeometry(.0035,8,6),br,0,.039,-.352).add(rb(.046,.03,.15,.014),wd,0,-.004,-.13);
 g.mag=new T.Group();g.mag.add(b.out());g.mag.position.set(0,.01,-.075);g.add(g.mag);g.bolt=new T.Group();g.add(g.bolt);
 arms(g,[0,-.05,.05],[-.004,-.02,-.21]);g.L.rotation.z=.9;g.mz=V(0,.028,-.45);g.ej=V(0,.03,-.06);g.sy=.056;g.sz=-.36;return g}
