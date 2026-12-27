/* ---------- accessoires : viseurs, poignées, lasers, bouches, chargeurs ---------- */
// s : emplacement ; r : rareté 0 à 2 ; w, h : cases dans le sac ; t : nom court ; d : ce que ça change
// viseurs : zoom, scope (image de lunette), cy : hauteur de l'œil au-dessus du rail, lz : place de la vitre ou de l'oculaire
const EMPL={vis:'Viseur',poi:'Poignée',las:'Laser',bou:'Canon',cha:'Chargeur'};
const PIECES={
 rouge:{s:'vis',r:0,w:1,h:1,n:'Point rouge',t:'×1',d:'Un point net, épaulé très vite',zoom:1.2,ads:.86,cy:.036,lz:-.018},
 holo:{s:'vis',r:0,w:1,h:1,n:'Viseur holographique',t:'×1',d:'Large vitre et cercle, facile à garder sur la cible',zoom:1.3,ads:.93,cy:.037,lz:-.02,par:.6},
 x2:{s:'vis',r:1,w:1,h:1,n:'Viseur à prisme ×2',t:'×2',d:'Grossit deux fois et garde la vue autour',zoom:2,fixe:1,ads:1.02,cy:.037,lz:-.03},
 x3:{s:'vis',r:1,w:2,h:1,n:'Lunette ×3',t:'×3',d:'Moyenne distance ; plus lente à épauler',zoom:3,scope:1,ads:1.2,cy:.0385,lz:.118},
 x6:{s:'vis',r:2,w:2,h:1,n:'Lunette ×6',t:'×6',d:'Longue distance ; recul très visible',zoom:6,scope:1,ads:1.38,cy:.0415,lz:.178},
 vari:{s:'vis',r:2,w:2,h:1,n:'Lunette variable ×2 à ×5',t:'×2-5',d:'La touche B change le grossissement',zoom:2.2,zooms:[2.2,5],scope:1,ads:1.28,cy:.040,lz:.15},
 vert:{s:'poi',r:0,w:1,h:1,n:'Poignée verticale',t:'vert.',d:'Le canon monte moins : recul −24 %',v:.76,ads:1.03,main:[0,-.048,.002,0]},
 incl:{s:'poi',r:0,w:1,h:1,n:'Poignée inclinée',t:'incl.',d:'On épaule 22 % plus vite',ads:.78,l:.92,main:[0,-.03,.012,.55]},
 courte:{s:'poi',r:0,w:1,h:1,n:'Poignée courte',t:'courte',d:'Moins de balancement en marchant et au jugé',v:.92,m:.6,j:.82,main:[0,-.034,.002,.12]},
 bipied:{s:'poi',r:1,w:2,h:1,n:'Bipied',t:'bipied',d:'Accroupi ou allongé, l\'arme ne bouge presque plus',bip:1,ads:1.12},
 lrouge:{s:'las',r:0,w:1,h:1,n:'Laser rouge',t:'rouge',d:'Montre où part la balle au jugé ; les ennemis le voient',j:.62,col:'#ff2a1c',vu:1.25},
 lvert:{s:'las',r:1,w:1,h:1,n:'Laser vert',t:'vert',d:'Très visible et très stable au jugé ; se repère de loin',j:.45,col:'#38ff4e',vu:1.5},
 linfra:{s:'las',r:1,w:1,h:1,n:'Laser infrarouge',t:'infra',d:'Toi seul le vois ; un peu moins stable',j:.74,col:'#c98bff',vu:1},
 sil:{s:'bou',r:2,w:2,h:1,n:'Silencieux',t:'silence',d:'Les ennemis n\'entendent presque rien, pas de flamme',sil:1,vel:.94,v:.94,ads:1.05,long:.17},
 comp:{s:'bou',r:1,w:1,h:1,n:'Compensateur',t:'comp.',d:'L\'arme part moins de côté : dérive −40 %',l:.6,v:.92,long:.05},
 grand:{s:'cha',r:1,w:1,h:2,n:'Grand chargeur',t:'+50 %',d:'Moitié plus de balles, recharge un peu plus lente',mag:1.5,rt:1.12},
 rapide:{s:'cha',r:0,w:1,h:1,n:'Chargeur à tirette',t:'rapide',d:'Recharge 28 % plus vite',rt:.72}};
const TV=['rouge','holo','x2','x3','x6','vari'],TP=['vert','incl','courte','bipied'],TL=['lrouge','lvert','linfra'],TB=['sil','comp'],TC=['grand','rapide'];
// points de fixation dans le repère de chaque arme ; po : pièce mobile qui porte l'accessoire
const MONT=[
 {vis:[.079,-.05],poi:[.005,-.33],las:[.031,.036,-.42],bou:[.036,-.69],ok:{vis:TV,poi:TP,las:TL,bou:TB,cha:TC}},
 {vis:[.0565,-.07],poi:[-.034,-.29],las:[.028,.0,-.27],bou:[.036,-.912],ok:{vis:TV,poi:['incl','bipied'],las:TL,bou:TB,cha:TC}},
 {vis:[.0415,.006],las:[0,-.022,-.105],bou:[.026,-.165],po:{vis:'bolt'},ok:{vis:['rouge'],las:TL,bou:TB,cha:TC}},
 {vis:[.051,-.05],poi:[-.02,-.33],las:[.022,.022,-.5],bou:[.036,-.682],po:{poi:'bolt'},ok:{vis:['rouge','holo','x2'],poi:['vert','courte','incl'],las:TL,bou:TB}},
 {vis:[.0665,-.075],poi:[.002,-.285],las:[.027,.028,-.27],bou:[.034,-.438],ok:{vis:['rouge','holo','x2'],poi:['vert','incl','courte'],las:TL,bou:TB,cha:TC}},
 {vis:[.0575,-.03],poi:[-.01,-.3],las:[.03,.014,-.31],bou:[.02,-.692],ok:{vis:TV,poi:TP,las:TL,bou:TB,cha:TC}},
 {vis:[.075,-.09],poi:[-.03,-.33],las:[.034,.008,-.33],bou:[.036,-.803],ok:{vis:['rouge','holo','x2','x3'],poi:TP,las:TL,bou:TB}},
 {vis:[.0745,-.06],poi:[.007,-.4],las:[.03,.034,-.45],bou:[.036,-.907],ok:{vis:TV,poi:TP,las:TL,bou:TB,cha:TC}},
 {vis:[.0545,-.04],poi:[-.014,-.25],las:[.028,.004,-.25],ok:{vis:['rouge','holo','x2','x3'],poi:['vert','incl','courte'],las:TL,cha:TC}},
 {vis:[.0475,-.05],las:[0,-.014,-.19],ok:{vis:['rouge','x2'],las:TL}},
 {vis:[.0415,-.03],las:[0,-.03,-.16],ok:{vis:['rouge'],las:TL}}];
const va=(i,id)=>{const m=MONT[i],p=PIECES[id];return !!(m&&p&&m.ok[p.s]&&m.ok[p.s].includes(id))};
// hors du butin, les armes gardent une optique d'origine
const ORIG=W.map((w,i)=>({0:{vis:'holo'},1:{vis:'x6'},7:{vis:'x3'},8:{vis:'rouge'}})[i]||{});
/* modèles, l'origine au point de fixation */
TEINTES[11]=['#5f6670','#2f333b','#3c424a','#676a4e'];
const reti=(dess,t)=>new T.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false,stencilWrite:true,stencilRef:1,stencilFunc:T.EqualStencilFunc,map:tex(128,g=>{g.clearRect(0,0,128,128);g.strokeStyle=g.fillStyle=t;dess(g)})});
const ptM=reti(g=>{const q=g.createRadialGradient(64,64,8,64,64,54);q.addColorStop(0,'#ff4a2c');q.addColorStop(.42,'#ff3a20');q.addColorStop(1,'rgba(255,40,20,0)');g.fillStyle=q;g.fillRect(0,0,128,128)},'#ff3a20'),
 chM=reti(g=>{g.lineWidth=11;g.lineJoin='round';g.beginPath();g.moveTo(34,96);g.lineTo(64,62);g.lineTo(94,96);g.stroke();g.lineWidth=5;g.beginPath();g.moveTo(64,100);g.lineTo(64,124);g.moveTo(4,64);g.lineTo(24,64);g.moveTo(104,64);g.lineTo(124,64);g.stroke()},'#ff4a26');
const LASM={};
const FAB={
 rouge:k=>{k.add(rb(.028,.016,.05,.003),dk,0,.008,0).add(tube(.0215,.056,24),dk,0,.036,0);for(const z of [-.028,.028]){const t=new T.TorusGeometry(.0215,.0028,8,26);k.add(t,dk,0,.036,z)}k.add(cy(.0075,.012),gm,.027,.036,0,0,PI/2)},
 holo:k=>k.add(rb(.044,.016,.085,.004),dk,0,.008,0).add(rb(.0045,.046,.055,.002),dk,-.025,.036,-.005).add(rb(.0045,.046,.055,.002),dk,.025,.036,-.005).add(rb(.0545,.0045,.055,.002),dk,0,.06,-.005).add(cy(.007,.01),gm,.031,.021,.02,0,PI/2),
 x2:k=>{k.add(rb(.032,.018,.07,.003),tn,0,.009,0).add(tube(.0225,.085,24),dk,0,.037,-.005);for(const z of [-.047,-.02,.038]){const t=new T.TorusGeometry(.0228,.0034,8,26);k.add(t,z===-.02?gm:dk,0,.037,z)}k.add(rb(.012,.012,.022,.002),gm,0,.064,.004).add(cy(.008,.014),gm,.028,.037,.006,0,PI/2)},
 x3:k=>{k.add(cy(.0165,.17),dk,0,.0385,-.02).add(cy(.0165,.05,.024),dk,0,.0385,-.13).add(cy(.024,.04),dk,0,.0385,-.175).add(cy(.022,.055),dk,0,.0385,.09).add(cy(.011,.04),gm,0,.0595,-.02,PI/2).add(cy(.011,.034),gm,.02,.0385,-.02,0,PI/2);for(const z of [-.075,.04])k.add(rb(.028,.034,.02,.004),gm,0,.014,z)},
 x6:k=>{k.add(cy(.0165,.24),dk,0,.0415,-.02).add(cy(.0165,.07,.028),dk,0,.0415,-.17).add(cy(.028,.05),dk,0,.0415,-.23).add(cy(.024,.075),dk,0,.0415,.13).add(cy(.012,.05),gm,0,.0635,-.01,PI/2).add(cy(.012,.05),gm,.02,.0415,-.01,0,PI/2);for(const z of [-.09,.06])k.add(rb(.028,.037,.022,.004),gm,0,.0155,z)},
 vari:k=>{k.add(cy(.018,.18),dk,0,.04,-.02).add(cy(.018,.04,.0235),dk,0,.04,-.13).add(cy(.0235,.03),dk,0,.04,-.165).add(cy(.0235,.06),dk,0,.04,.115).add(cy(.0255,.018),tn,0,.04,.07).add(rb(.006,.03,.008,.002),tn,.018,.066,.07,0,0,-.5).add(cy(.012,.04),gm,0,.062,-.02,PI/2).add(rb(.03,.036,.11,.005),gm,0,.0145,-.025)},
 vert:k=>k.add(rb(.026,.012,.052,.003),gm,0,-.005,0).add(rb(.029,.078,.032,.009),py,0,-.048,0).add(rb(.031,.01,.034,.003),dk,0,-.088,0),
 incl:k=>k.add(rb(.026,.01,.11,.003),gm,0,-.004,0).add(rb(.028,.03,.1,.009),py,0,-.022,-.004,.3).add(rb(.028,.034,.03,.008),py,0,-.026,.036),
 courte:k=>k.add(rb(.026,.012,.046,.003),gm,0,-.005,0).add(rb(.03,.044,.036,.01),py,0,-.03,0).add(rb(.032,.008,.038,.003),tn,0,-.054,0),
 bipied:k=>k.add(rb(.036,.018,.036,.003),gm,0,-.008,0),
 lrouge:(k,id)=>k.add(rb(.024,.024,.062,.004),py,0,0,0).add(rb(.026,.008,.026,.002),dk,0,.013,.008).add(cy(.0075,.012),dk,0,0,-.034).add(new T.SphereGeometry(.0052,10,8),LASM[id]||(LASM[id]=new T.MeshBasicMaterial({color:C(PIECES[id].col),toneMapped:false})),0,0,-.04).add(rb(.008,.006,.014,.001),LASM[id],0,.0155,.02),
 sil:k=>{k.add(cy(.0205,.165),dk,0,0,-.0835).add(cy(.0165,.014),gm,0,0,-.004);for(let i=0;i<3;i++)k.add(cy(.0215,.006),gm,0,0,-.05-i*.045)},
 comp:k=>{k.add(cy(.0185,.05),gm,0,0,-.026);for(let i=0;i<3;i++)k.add(rb(.042,.007,.008,.001),dk,0,.004,-.014-i*.013);k.add(rb(.012,.012,.034,.002),dk,0,.016,-.026)},
 grand:k=>{for(let i=0;i<6;i++)k.add(rb(.026,.04,.062,.004),i===5?dk:py,0,.09-i*.034,-i*i*.0018,i*.045);k.add(cy(.0045,.03),br,0,.114,0)},
 rapide:k=>{for(let i=0;i<4;i++)k.add(rb(.026,.04,.062,.004),py,0,.055-i*.034,-i*i*.0022,i*.05);k.add(rb(.03,.012,.05,.003),tn,0,-.075,-.022,.2).add(rb(.008,.03,.034,.003),tn,0,-.094,-.026,.2).add(cy(.0045,.03),br,0,.079,0)}};
FAB.lvert=FAB.linfra=FAB.lrouge;
const PROTO={};
// fabrique une fois chaque modèle, dans les trois styles, puis on n'en fait que des copies
function proto(id){if(PROTO[id])return PROTO[id];const p=PIECES[id],make=()=>{const k=new Mk();FAB[id](k,id);const g=k.out();return g},g=make();versions(g,make,11);
 if(id==='bipied'){const l=()=>{const k=new Mk();for(const s of [-1,1])k.add(cy(.0062,.18),dk,s*.013,0,-.09,0,s*.05).add(rb(.016,.012,.016,.003),py,s*.0175,0,-.182);return k.out()},j=l();versions(j,l,11);j.position.set(0,-.014,-.004);j.userData.bip=1;g.add(j)}
 encrer(g,1);
 if(p.s==='vis'&&!p.scope){const lr=id==='holo'?new T.PlaneGeometry(.046,.044):new T.CircleGeometry(id==='x2'?.0218:.0208,26),ln=new T.Mesh(lr,HOLO),q=id==='holo'?[dotM,2.5]:id==='x2'?[chM,3.4]:[ptM,.95],dt=new T.Mesh(new T.PlaneGeometry(q[1],q[1]),q[0]);ln.position.set(0,p.cy,p.lz);ln.renderOrder=5;dt.position.set(0,p.cy,-60);dt.renderOrder=6;ln.userData.nu=dt.userData.nu=1;g.add(ln,dt)}
 return PROTO[id]=g}
// copie à jour du style ; verre : garder la vitre et le réticule (seulement pour l'arme en main)
function piece(id,verre){const g=proto(id).clone(),x=[];g.traverse(o=>{const q=SG[o.userData.sg];if(q){o.geometry=q.g[STY];o.material=q.m[STY]}if(o.userData.ct)o.visible=STY===0;if((o.userData.nu||o.userData.ct)&&!verre)x.push(o);if(!verre&&o.isMesh)o.castShadow=true});for(const o of x)o.parent.remove(o);return g}
// pose les accessoires d'une arme sur un modèle (arme en main, au sol ou en vignette)
function garnir(g,i,at,verre,fab=piece){const m=MONT[i],l=[];for(const s in at){const id=at[s];if(!id||!m||s==='cha'||!m[s])continue;const p=fab(id,verre),v=m[s],par=verre&&m.po&&m.po[s]?g[m.po[s]]:g;p.position.set(v.length>2?v[0]:0,v.length>2?v[1]:v[0],v[v.length-1]);if(i===2&&s==='vis')p.scale.setScalar(.8);if(i===9&&s==='vis')p.scale.setScalar(.85);par.add(p);l.push(p)}return l}
/* effets : l'arme repart de ses valeurs d'origine, puis chaque accessoire compte */
const BASEW=W.map(w=>({zoom:w.zoom,ads:w.ads,mag:w.mag,rt:w.rt,vel:w.vel,sil:w.sil||0,sy:w.g.sy,sz:w.g.sz,mz:w.g.mz&&w.g.mz.clone(),L0:w.L0.clone(),rL:w.g.L.rotation.clone()}));
const NEUTRE={v:1,l:1,j:1,m:1,bip:0,par:1,vu:1,las:null};
for(const w of W)w.mo={...NEUTRE};
function monter(i,at){const w=W[i],B=BASEW[i],g=w.g,m=MONT[i];if(w.melee||!m)return;at=at||{};w.at=at;Object.assign(w,{zoom:B.zoom,scope:0,fixe:0,zooms:null,ads:B.ads,mag:B.mag,rt:B.rt,vel:B.vel,sil:B.sil});const mo=w.mo={...NEUTRE};
 for(const o of w.pos||[])o.parent&&o.parent.remove(o);w.pos=garnir(g,i,at,1);g.sy=B.sy;g.sz=B.sz;g.mz.copy(B.mz);w.L0.copy(B.L0);g.L.rotation.copy(B.rL);g.mag.scale.y=1;if(g.fer)g.fer.visible=!at.vis;w.bip=null;
 for(const s in at){const p=PIECES[at[s]];if(!p)continue;for(const k of ['v','l','j','m','par'])if(p[k])mo[k]*=p[k];if(p.ads)w.ads*=p.ads;if(p.vel)w.vel*=p.vel;if(p.rt)w.rt=w.rt.map(t=>t*p.rt);if(p.mag)w.mag=Math.round(B.mag*p.mag);if(p.sil)w.sil=1;if(p.bip)mo.bip=1;if(p.long)g.mz.z-=p.long;
  if(s==='vis'){w.zoom=p.zoom;w.scope=p.scope||0;w.fixe=p.fixe||0;if(p.zooms){w.zooms=p.zooms;w.zoom=p.zooms[w.zi||0]}const q=i===2?.8:i===9?.85:1,z=m.vis[1];g.sy=m.vis[0]+p.cy*q;g.sz=p.scope?-.0625-(z+p.lz):w.pis?B.sz:-.36-(z+p.lz)}
  if(s==='las'){mo.las=at[s];mo.vu=p.vu}
  if(s==='cha'&&p.mag)g.mag.scale.y=1.32;
  if(s==='poi'&&p.main){const [a,b,c,r]=p.main,v=m.poi;w.L0.set(B.L0.x+a,v[0]+b,v[1]+c);g.L.rotation.set(0,0,r)}}
 g.traverse(o=>{if(o.userData.bip)w.bip=o});w.fl.position.copy(g.mz);const a=typeof me!=='undefined'&&me.am&&me.am[i];if(a&&a.m>w.mag){a.r+=a.m-w.mag;a.m=w.mag}}
const signe=at=>{let s='';for(const k in EMPL)if(at&&at[k])s+=k+at[k];return s};
// tirage au sort : les pièces communes sortent plus souvent
function tirer(ok){const l=Object.keys(PIECES).filter(id=>!ok||ok(id)),p=id=>[1,.5,.24][PIECES[id].r];let t=l.reduce((a,id)=>a+p(id),0)*random();for(const id of l)if((t-=p(id))<0)return id;return l[0]}
// accessoires déjà posés sur une arme trouvée, selon sa rareté
function habiller(i,n){const at={};for(let k=0;k<n;k++){const id=tirer(q=>va(i,q)&&!at[PIECES[q].s]);if(id&&va(i,id))at[PIECES[id].s]=id}return at}
