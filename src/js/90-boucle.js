/* ---------- boucle ---------- */
function size(){const w=innerWidth,h=innerHeight;ren.setSize(w,h,false);cam.aspect=vc.aspect=w/h;cam.updateProjectionMatrix();vc.updateProjectionMatrix();for(const p of [smoke,fire])p.m.material.uniforms.h.value=h*ren.getPixelRatio()*.75}addEventListener('resize',size);size();
let last=performance.now(),smT=0,slow=0,fr=0;
function step(dt){tm+=dt;gU.value=tm;sky.material.uniforms.t.value=tm;
 if(state==='menu'||state==='end'){const a=tm*.035+2.5;cam.fov=58;const cy2=cur===MB;cam.position.set(4+cos(a)*(cy2?52:34),cy2?27:11,-4+sin(a)*(cy2?52:34));cam.up.set(0,1,0);cam.lookAt(4+cos(a+1.9)*(cy2?12:7),cy2?2:3,-4+sin(a+1.9)*(cy2?12:7));cam.updateProjectionMatrix();rig.visible=false}
 if(state==='play'){upMe(dt);if(state!=='play')return;upBullets(dt);upNades(dt)}
 for(const b of bots)if(!b.off)b.up_(dt);
 if(state==='play'&&mode==='loot')upLoot(dt);else if(state==='play')upFlags(dt);else for(const f of flags){const p=f.cl.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=f.b0[i*3]+1.2;p.setXYZ(i,x+.05,f.b0[i*3+1]-x*x*.03,sin(x*2.6-tm*5.5)*.13*x)}p.needsUpdate=true}
 if((smT-=dt)<0){smT=.16;for(const s of smokes){smoke.add(s,1+sr()*.4,rnd(1.6,2.6),sr()*.4,rnd(5,7.5),.8,rnd(4,6.5),[.17,.16,.155],.5,-.12,.05);if(random()<.5)fire.add(s,sr()*.4,rnd(1,2),sr()*.4,.5,.7,.2,[1,.45,.12],.8,0,1)}}
 smoke.up(dt);fire.up(dt);rubble.up(dt);casings.up(dt);upProps(dt);upPlates(dt);boomL.intensity*=exp(-9*dt);
 if(navDirty){navDirty+=dt;if(navDirty>2){navDirty=0;nav()}}
 if(hmT>0){hmT-=dt;hmS=damp(hmS,1,18,dt)}$('hit').style.opacity=hmT>0?min(1,hmT*9):0;$('hit').style.transform=`scale(${hmS})`;
 for(const i of [...$('dirs').children]){i.t-=dt;if(i.t<=0||me.dead){i.remove();continue}const a=atan2(i.w[0]-me.p.x,-(i.w[1]-me.p.z))+me.yaw;i.style.opacity=min(1,i.t*1.4);i.style.transform=`rotate(${a}rad) translateY(-${min(innerHeight,innerWidth)*.27}px)`}
 if(state==='play'&&(mT-=dt)<0){mT=.05;drawMap()}}
function draw(){const c=cam.position,fx=-sin(cam.rotation.y)*22,fz=-cos(cam.rotation.y)*22,s=104/2048*4,x=Math.round((c.x+(state==='play'?fx:0))/s)*s,z=Math.round((c.z+(state==='play'?fz:0))/s)*s;if(state==='menu')sun.target.position.set(4,0,-4);else sun.target.position.set(x,0,z);sun.position.copy(sun.target.position).addScaledVector(SUN,130);sky.position.copy(c);ren.clear();ren.render(scene,cam);if(state==='play'||state==='pause'){ren.clearDepth();ren.render(vs,vc)}}
function loop(t){requestAnimationFrame(loop);const raw=(t-last)/1000;last=t;let dt=clamp(raw,.001,.05);pads(dt);if(slo.t>0&&state==='play'){slo.t-=dt;dt*=slo.k}if(state!=='pause')step(dt);draw();
 // baisse la résolution si la machine peine
 if(state==='play'&&++fr>60&&raw<.5){slow=damp(slow,raw>.024?1:0,1.2,dt);if(slow>.9&&ren.getPixelRatio()>.7){ren.setPixelRatio(max(.7,ren.getPixelRatio()*.8));size();slow=0;fr=0;if(ren.getPixelRatio()<1){sun.shadow.mapSize.set(1024,1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}}}}
bots.forEach((b,i)=>{const s=SITES[1];b.spawn(s.x+cos(i*1.7)*(5+i%3*3),s.z+sin(i*1.7)*(5+i%3*3));b.think=()=>{};});
for(const b of bots)b.mk0=b.mk.material;
$('play').disabled=false;$('play').textContent='Dernier debout';
const go=m=>{for(const b of bots)delete b.think;start(m)};$('play').onclick=()=>go('loot');$('conq').onclick=()=>go('conquest');$('range').onclick=()=>go('range');$('res').onclick=()=>{A.init();resume()};
window.__g={lean,castWorld,hitR,bullet,useMap,MA,MB,get blds(){return blds},H,blk,swap,plates,props,slo,gun,cfg,A,synthShot,synthTail,SHOTS,pad,pads,items,zone,grab,heal,addW,me,bots,flags,inp,key,cam,W,press,look,step,draw,go,explode,bul,tk,get state(){return state},set state(v){state=v},get soft(){return soft},set soft(v){soft=v}};
useMap(MB);nav();flags.forEach(f=>f.g.visible=false);
requestAnimationFrame(loop);
