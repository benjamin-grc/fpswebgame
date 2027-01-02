// joueur simulé : retard de 0,18 s, correction proportionnelle, anticipation du mouvement, tremblement ; cible qui se déplace latéralement
export const DUEL = `async o=>{const g=__g,m=g.me,b=g.bots[0],V=THREE.Vector3,D=Math.PI/180,R=(a,c)=>a+Math.random()*(c-a);
 for(const q of g.bots)if(q!==b){q.p.set(-90,0,-90);q.hx=-90;q.hz=-90}
 const w=g.W[o.arme],res={tue:0,t:[],tirs:0,touches:0,tete:0};
 for(let k=0;k<o.n;k++){if(k%4===0){await new Promise(r=>setTimeout(r,40));window.gc&&gc()}g.inp.fire=g.inp.ads=false;m.wi=o.arme;m.sw=0;m.rel=0;m.hp=100;m.p.set(86,g.H(86,83),83);m.vel.set(0,0,0);m.pitch=0;m.yaw=R(-9,9)*D;m.tp=m.ty=m.rp=m.ry=0;m.am[o.arme]={m:w.mag,r:900};
  b.spawn(86,83-o.d);b.dummy=1;b.mv=0;b.hp=100;b.ar=o.ar||0;for(let i=0;i<50;i++)g.step(1/60);g.gun.arm=g.gun.po=g.gun.sta=m.breath=1;g.gun.ser=0;
  let vx=0,sw=0,t=0,sh0=m.shots,nx=0,ny=0,ok=0,bu=0,pz=0,seen=[],uX=0,uY=0;const h0=m.hits;g.inp.ads=true;
  while(t<o.max&&!b.dead){
   if((sw-=1/60)<0){sw=R(.5,1.4);vx=o.v*[-1,0,1][Math.random()*3|0]}b.p.x=Math.max(82,Math.min(90,b.p.x+vx/60));b.v.set(vx,0,0);
   // où pointe vraiment l'arme, comme le joueur le voit dans son viseur
   const sc=w.scope&&m.ads>.86,q=sc?g.axeLunette(new V()):new V(0,0,-1).transformDirection(w.g.matrixWorld),kk=sc?1:Math.tan(g.cam.fov*D/2)/Math.tan(26*D),d=new V(-q.x/q.z*kk,-q.y/q.z*kk,-1).normalize().transformDirection(g.cam.matrixWorld),c=g.cam.position;
   const ex=Math.atan2(-(b.p.x-c.x),-(b.p.z-c.z))-Math.atan2(-d.x,-d.z),ey=Math.atan2(b.p.y+o.y-c.y,Math.hypot(b.p.x-c.x,b.p.z-c.z))-Math.asin(d.y);
   const dir=Math.atan2(-(b.p.x-c.x),-(b.p.z-c.z));seen.push([Math.atan2(Math.sin(ex),Math.cos(ex)),ey,dir]);const iL=Math.max(0,seen.length-12),s0=seen[iL],vb=(s0[2]-seen[Math.max(0,iL-8)][2])*60/8*.85,s=[s0[0]+vb*.18,s0[1]];
   nx+=(R(-1,1)*.02-nx)*.1;ny+=(R(-1,1)*.02-ny)*.1;uX+=((s0[0]*4.6+vb+nx)-uX)*.35;uY+=((s[1]*4.6+ny)-uY)*.35;
   const z=1/(.92*(1/(1+((g.zoomR?g.zoomR(w):w.zoom)-1)*m.ads*m.ads*(3-2*m.ads)))+.08),S=.0021*g.cfg.sens/z;g.look(-uX/60/S,-uY/60/S);
   const near=Math.abs(s0[0])*o.d<o.tol&&Math.abs(s[1])*o.d<o.tol*1.4;ok=near?ok+1:0;pz-=1/60;
   if(o.pose){if(bu<=0&&pz<=0&&m.ads>.95&&ok>5&&t>o.attente)bu=w.auto&&o.d<20?2:1;g.inp.fire=bu>0;if(bu>0){g.inp.q=.05;const s1=m.shots;g.step(1/60);if(m.shots>s1){bu--;if(bu<=0){pz=.35;g.inp.fire=false}}}else g.step(1/60)}
   else{g.inp.fire=m.ads>.85&&(near||g.inp.fire);if(g.inp.fire)g.inp.q=.05;g.step(1/60)}
   t+=1/60}
  g.inp.fire=false;for(let i=0;i<14;i++)g.step(1/60);if(b.dead){res.tue++;res.t.push(t)}res.tirs+=m.shots-sh0;res.touches+=m.hits-h0}
 g.inp.ads=false;res.t.sort((a,c)=>a-c);return{tue:Math.round(100*res.tue/o.n),temps:res.t.length?+res.t[res.t.length>>1].toFixed(1):null,precision:Math.round(100*res.touches/Math.max(1,res.tirs)),tirs:+(res.tirs/o.n).toFixed(1)}}`;
