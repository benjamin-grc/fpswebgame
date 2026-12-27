/* ---------- tir réaliste : réglages par arme et état ---------- */
// rk : force du recul sur l'arme ; cam : part ressentie par la caméra ; w : poids (lenteur, inertie) ; mo : précision mécanique en degrés ; z : distance de réglage
// sp : perte de contrôle en rafale (1 = normale)
// k, d : raideur et frein du ressort (sec ou mou) ; lat : dérive latérale ; q : force des premières balles ; cr : gain accroupi
const RL=[
 {rk:.38,cam:.3,w:1,mo:.03,z:60,k:165,d:16,lat:.32,q:[1.4,1.2,1,.85,.72],cr:.78},      // MR-7 : précis, facile à tenir
 {rk:1.7,cam:1,w:1.5,mo:.012,z:100,k:110,d:13,lat:.3,q:[1],cr:.7},                    // L-90 : un coup, une bourrade
 {rk:1.05,cam:.3,w:.5,mo:.12,z:25,k:240,d:20,lat:.35,q:[1],cr:.9},                    // P-11 : nerveux, revient vite
 {rk:1.75,cam:.45,w:1.15,mo:1.35,z:25,k:115,d:13,lat:.3,q:[1],cr:.8},                 // T-12 : lourd, il pousse
 {rk:.27,cam:.24,w:.68,mo:.09,z:40,k:250,d:15,lat:.85,q:[1.1,1.1,1,.95,.9],cr:.85,sp:.75},   // K-5 : léger, il tremble de côté
 {rk:.42,cam:.36,w:1.15,mo:.06,z:60,k:118,d:12,lat:.58,q:[1.2,1.3,1.2,1.05,.95],cr:.8,sp:1.3},// KR-762 : brutal, il part en biais
 {rk:.5,cam:.34,w:2,mo:.08,z:60,k:100,d:17,lat:.3,q:[1.7,1.4,1.1,.8,.42],cr:.45,sp:.45},     // LX-8 : lente à mettre en ligne, puis stable
 {rk:1.15,cam:.8,w:1.25,mo:.018,z:100,k:175,d:18,lat:.25,q:[1,1.1,1.2,1.25,1.3],cr:.7},// DM-4 : tirs posés
 {rk:.2,cam:.18,w:.85,mo:.05,z:40,k:210,d:21,lat:.2,q:[1.1,1,.95,.9,.85],cr:.8,sp:.6},      // VS-9 : douce, feutrée
 {rk:2.7,cam:.5,w:.6,mo:.05,z:25,k:88,d:11,lat:.3,q:[1],cr:.9},                       // R-44 : se cabre, revient lentement
 {rk:3,cam:.75,w:.7,mo:2.5,z:15,k:92,d:11,lat:.5,q:[1],cr:.85}];                      // C-2 : tout ou rien
// difficulté du tir réaliste, tout se règle ici
// recul : force ; retour : vitesse de remise en ligne ; derive : part latérale ; camera : part du recul à corriger à la main
// serie, hasard : perte de contrôle à partir de la 3e balle d'une rafale (les deux premières restent précises)
// pose : ampleur du flottement au début de la visée ; calme : vitesse à laquelle il se dissipe ; souffle : balancement de base
// pas : gêne en marchant ; inertie : retard sur le regard ; fatigue : bras qui tremblent après une longue visée
// paral : décalage entre l'œil et l'arme, donc entre le cran et le guidon
// zoom : grossissement restant sur les viseurs sans lunette ; esquive : réaction des ennemis visés ; aide : aide à la visée manette
const TIRS=[
 {recul:1.1,retour:.8,derive:1.1,camera:1.1,serie:.1,hasard:.2,pose:9,calme:.9,souffle:.6,pas:1.2,inertie:1,fatigue:.4,zoom:.9,esquive:0,aide:.5,paral:.6},
 {recul:1.25,retour:.68,derive:1.2,camera:1.3,serie:.25,hasard:.48,pose:16,calme:.72,souffle:.65,pas:1.4,inertie:1.1,fatigue:.8,zoom:.65,esquive:.5,aide:.3,paral:.85},
 {recul:1.35,retour:.68,derive:1.3,camera:1.35,serie:.45,hasard:1.05,pose:26,calme:.6,souffle:.7,pas:1.6,inertie:1.25,fatigue:1.2,zoom:.4,esquive:1,aide:.12,paral:1},
 {recul:1.55,retour:.52,derive:1.45,camera:1.75,serie:.7,hasard:1.45,pose:36,calme:.48,souffle:.95,pas:2,inertie:1.45,fatigue:1.8,zoom:.2,esquive:1.3,aide:0,paral:1.3}];
let TIR=TIRS[clamp(cfg.dif|0,0,3)];
// un viseur sans lunette ne grossit presque pas
const zoomR=w=>cfg.real&&!w.scope&&!w.fixe?1+(w.zoom-1)*TIR.zoom:w.zoom;
// poids de l'arme en main, valable dans les deux modes de tir
const heft=()=>(RL[me.wi]||{w:.4}).w;
const gun={po:1,ser:0,arm:1,x:new Sp(150,14.5),y:new Sp(130,13),lx:new Sp(95,11.5),ly:new Sp(95,11.5),col:0,hd:0,heat:0,ws:0,sta:1,mc:0,ic:0,sx:0,sy:0,br:1};
const real=()=>cfg.real&&!w_().melee;
// ce que l'œil ressent du départ grandit avec le grossissement : ×1 sans lunette, ×1,4 à ×3,6, ×1,75 à ×6
const loupe=w=>1+(w.scope||w.fixe?.15:.3)*(w.zoom-1)*ss(me.ads);
// appui : un bipied posé, accroupi ou allongé
const appui=(w,a,b)=>w.mo.bip&&me.cr?me.co?a:b:1;
function kick(w){const r=RL[me.wi],gr=smooth(1,4.2,gun.ser)*(r.sp||1)*(me.co?.4:me.cr?.7:1);gun.ser=min(9,gun.ser+1);gun.po=min(1,gun.po+.05+.16*gr);
 // passé deux balles, l'épaule ne suit plus : écarts trop rapides pour être corrigés
 const ap=appui(w,.42,.66),fv=w.mo.v*ap,fl=w.mo.l*ap;gun.x.v+=sr()*TIR.hasard*gr*.75*fv;gun.y.v+=sr()*TIR.hasard*gr*fl;if(w.scope){me.tp+=rnd(.4,1)*TIR.hasard*gr*.055;me.ty+=sr()*TIR.hasard*gr*.05}
 const q=(1+TIR.serie*gr)*TIR.recul*r.q[min(me.n,r.q.length-1)]*(me.co?r.cr*.7:me.cr?r.cr:1)*(me.ads<.5?1.2:1)*(1-.12*me.rar[me.wi])*(1+(1-gun.sta)*.25);
 // dérive latérale : elle change de côté sans prévenir, impossible à apprendre par cœur
 gun.hd=clamp(gun.hd*.8+sr()*.75,-1,1);gun.x.v+=r.rk*q*rnd(.88,1.12)*fv;gun.y.v+=r.rk*q*r.lat*TIR.derive*gun.hd*fl;
 const lz=loupe(w),c=w.rec(me.n)[0]*r.cam*deg*q*TIR.camera/TIR.recul*lz*fv;me.tp+=c;me.ty+=c*.35*gun.hd;me.pitch=min(1.5,me.pitch+c*.42);me.yaw-=c*.2*gun.hd; // cette part ne revient pas toute seule
 sp.z.v+=w.kz*34*rnd(.9,1.1);sp.rz.v+=(gun.hd*.8+sr()*.5)*w.kr*20;sp.cz.v+=gun.hd*w.shk*1.7*lz;if(w.scope&&me.ads>.8)sp.cz.v+=(random()<.5?-1:1)*w.shk*1.1*lz;me.trauma=min(1,max(me.trauma,(w.shk*.8+.05)*lerp(1,lz,.75)));gun.heat=min(1.6,gun.heat+(w.auto?.13:.3))}
function gunTick(dt,w,v,ad,ix,iy){const r=RL[me.wi]||RL[2];
 const sp_=me.spr>.5&&v>3;gun.sta=clamp(gun.sta+(sp_?-.11:.16)*dt,0,1);
 if(me.since>.11)gun.ser=max(0,gun.ser-dt*3.4);
 // viser fatigue les bras, baisser l'arme les repose
 gun.arm=clamp(gun.arm+(ad>.6&&!me.co?-dt*(.07+.045*r.w)*(me.cr?.5:1)*(abs(lean.x)>.12?.6:1):dt*.34),0,1);const fa=1+TIR.fatigue*2.4*(1-gun.arm)**2.2;
 const hold=ad>.6&&key.ShiftLeft&&me.breath>0&&!w.scope;if(!w.scope)me.breath=clamp(me.breath+(hold?-.25:.2)*dt,0,1);gun.br=damp(gun.br,hold?.18:1,5,dt);
 // l'arme flotte après l'épaulé, un pas, un coup de souris ou un tir, puis se pose
 const lk=hypot(ix,iy)>22;if(ad<.95||v>.6)gun.po=min(1,gun.po+dt*3);else if(lk&&gun.po<.5)gun.po=min(.5,gun.po+dt*2);else gun.po=max(0,gun.po-dt*TIR.calme*(me.co?2.6:me.cr?1.6:1)*(key.ShiftLeft&&me.breath>0?1.5:1)/(.45+.55*r.w));
 // très ample au début, puis de plus en plus fin
 const fl=TIR.pose*gun.po**1.6*lerp(.15,1,ad);
 const a=(1+fl)*fa*TIR.souffle*(.0025+.0085*(1-gun.sta)+me.sup*.005+(100-me.hp)*.00004)*gun.br*(me.co?.3:me.cr?.6:1)*appui(w,.3,.5)*lerp(2.3*w.mo.j,1,ad)*(.7+.3*r.w)+min(v,5)*.0014*TIR.pas*w.mo.m*lerp(w.mo.j,1,ad);gun.ws+=dt*(1+(1-gun.sta)*1.2+gun.po*lerp(.2,1.1,ad));const t=gun.ws;
 gun.sx=(sin(t*1.13)+.45*sin(t*2.7+1)+.2*sin(t*5.3))*a;gun.sy=(sin(t*1.71+.6)+.4*sin(t*3.3)+.15*sin(t*6.1+2))*a*.85+sin(me.bob*2)*.0026*TIR.pas*min(1,v/3)*lerp(1,.8,ad);gun.sx+=sin(me.bob)*.0042*TIR.pas*min(1,v/3)*lerp(1,.75,ad);
 // inertie : l'arme arrive après le regard et le dépasse un peu
 gun.lx.up(dt,-ix*.0028*TIR.inertie*r.w*lerp(1,.62,ad));gun.ly.up(dt,-iy*.0024*TIR.inertie*r.w*lerp(1,.62,ad));{const k=TIR.retour,d=sqrt(k);gun.x.k=r.k*k;gun.x.d=r.d*d;gun.y.k=r.k*.87*k;gun.y.d=r.d*.9*d}gun.x.up(dt);gun.y.up(dt);
 // canon contre un mur
 const L=.38-w.g.mz.z*.85,d=_v.set(0,0,-1).transformDirection(cam.matrixWorld),h=castWorld(cam.position,d,L)?clamp((L-hitR.t)/(L*.55),0,1):0;gun.col=damp(gun.col,h,h>gun.col?16:9,dt);
 // plafond au-dessus ? le son change
 
 // fumée qui s'échappe du canon après une rafale
 gun.heat=max(0,gun.heat-dt*.42);if(gun.heat>.25&&me.since>.09&&me.since<1.8&&!$('scope').hidden===false&&random()<gun.heat*dt*34){const p=vm2w(w.g.mz.clone().applyMatrix4(w.g.matrixWorld));smoke.add(p,sr()*.12,rnd(.25,.5),sr()*.12,rnd(.7,1.3),.018,rnd(.1,.2),[.86,.85,.83],.2*min(1,gun.heat),-.15,1.2)}
 gun.mc=max(0,gun.mc-dt)}
// parallaxe : l'œil n'est jamais exactement derrière l'arme. Le cran, tout près, se décale plus que le guidon, et le guidon plus que la cible.
// Ce n'est qu'un glissement : la direction du canon ne change pas, la balle part toujours où il pointe et le point rouge reste juste.
const oeil={x:new Sp(95,11),y:new Sp(95,11.5)};
function parallaxe(dt,w,v,ad,ix,iy,rl){const r=RL[me.wi]||RL[2],q=TIR.paral*w.mo.par*(rl?1:.55)*(w.pis?1.5:1),po=rl?gun.po**1.4:0,br=(rl?gun.br:1)*(me.co?.35:me.cr?.6:1)*(w.scope&&key.ShiftLeft&&me.breath>0?.25:1),a=(.0011+.0076*po+me.sup*.0015)*br,p=min(1,v/3),W_=.75+.25*r.w;
 oeil.x.up(dt,clamp(((sin(tm*.83+1.3)+.5*sin(tm*1.97+.4))*a-ix*.00046*W_+sin(me.bob+.6)*.0036*p)*q,-.0125,.0125));
 oeil.y.up(dt,clamp(((sin(tm*1.09+2.2)+.5*sin(tm*2.31))*a*.8+iy*.0004*W_-abs(cos(me.bob+.4))*.003*p-sp.dip.x*.03)*q,-.0095,.0095));if(ad<.05)oeil.x.x=oeil.y.x=oeil.x.v=oeil.y.v=0}
// le départ du coup chasse l'arme de l'axe de l'œil
function parKick(w){const r=RL[me.wi]||RL[2],q=TIR.paral*(cfg.real?1:.5)*min(1.6,.35+r.rk*.5);oeil.y.v+=rnd(.07,.11)*q;oeil.x.v+=sr()*.075*q}
function magCheck(){if(!real()||me.rel||me.sw||me.dead||gun.mc>0)return;gun.mc=2.1;A.click(1100,.3,.05)}
function magText(){const w=w_(),a=me.am[me.wi],q=a.m/w.mag,m=mode==='range'?'':a.r?`, ${Math.ceil(a.r/w.mag)} en réserve`:', plus de réserve';return `Chargeur ${q>=.97?'plein':q>.7?'presque plein':q>.5?'à plus de la moitié':q>.25?'à moins de la moitié':a.m?'presque vide':'vide'}${m}`}
