/* ---------- mise à jour du joueur ---------- */
function look(dx,dy){const z=lerp(1,1/lerp(1,zoomR(w_()),ss(me.ads)),.92),s=.0021*cfg.sens*z;const x=-dx*s;let y=-dy*s;me.yaw+=x;
 // compenser le recul à la souris annule le retour automatique
 if(y<0&&me.tp>0){const u=min(me.tp,-y);me.tp-=u;me.rp-=u;me.pitch-=(-y-u);me.pitch+=0}else me.pitch+=y;
 me.pitch=clamp(me.pitch,-1.5,1.5);inp.mx+=dx*z;inp.my+=dy*z}
function upMe(dt){const w=w_(),g=w.g,rl=real();
 if(me.dead){me.dt-=dt;me.dy=min(1,me.dy+dt*2.2);$('dtx').textContent=mode==='loot'?me.by:`${me.by}. Retour dans ${max(1,Math.ceil(me.dt))} s`;cam.position.set(me.p.x,me.p.y+lerp(1.6,.3,ss(me.dy)),me.p.z);cam.rotation.set(me.pitch*.5,me.yaw,ss(me.dy)*.9);rig.visible=false;if(me.dt<=0)mode==='loot'?endLoot(false):spawnMe();return}
 rig.visible=true;me.lastHit+=dt;if(mode!=='loot'&&me.lastHit>5&&me.hp<100)me.hp=min(100,me.hp+22*dt);me.sup=max(0,me.sup-dt*.55);
 let fx=(key.KeyD||key.ArrowRight?1:0)-(key.KeyA||key.ArrowLeft?1:0)+(inp.jx||0),fz=(key.KeyW||key.ArrowUp?1:0)-(key.KeyS||key.ArrowDown?1:0)+(inp.jy||0);const l=hypot(fx,fz);if(l>1){fx/=l;fz/=l}
 const wantF=inp.fire||inp.q>0,sprint=(key.ShiftLeft||isT&&inp.jy>.92)&&fz>.5&&!inp.ads&&!wantF&&!me.cr&&me.ads<.2;me.spr=damp(me.spr||0,sprint&&!me.rel?1:0,sprint?9:16,dt);
 if(me.sl>0)me.sl-=dt;const mv=(me.sl>0?8*max(.3,me.sl/.7):me.co?(inp.ads?.6:1.25):me.cr?2.3:sprint?7:inp.ads?2.9:4.8)*(1.13-.13*heft())*(cur===MC?(me.p.y<WATER-.35&&MC.lac(me.p.x,me.p.z)<1?.5:MC.ble(me.p.x,me.p.z)>.5&&me.p.y<9?.86:1):1);
 const cy_=cos(me.yaw),sy=sin(me.yaw),tx=(cy_*fx-sy*fz)*mv,tz=(-sy*fx-cy_*fz)*mv,ac=me.sl>0?2:me.ground?(l>0?12:14):2.2;me.vel.x=damp(me.vel.x,tx,ac,dt);me.vel.z=damp(me.vel.z,tz,ac,dt);
 me.p.x+=me.vel.x*dt;me.p.z+=me.vel.z*dt;if(me.ground&&key.jump){me.vy=5.6;me.ground=false;key.jump=0;me.cr=false;sp.dip.v+=.5;A.foot(.2)}key.jump=0;
 me.vy-=15.5*dt;me.p.y+=me.vy*dt;const gd=move(me,.34,me.h+.12);
 if(me.p.y<=gd+(me.ground&&me.vy<=0?.28:0)){if(!me.ground){const f=-me.vy;sp.dip.v-=min(2.6,f*.24);sp.cz.v+=sr()*f*.06;A.foot(min(.8,f*.08));if(f>13)hurt(me,(f-13)*11,me,me.p)}me.p.y=gd>me.p.y?damp(me.p.y,gd,26,dt):gd;if(gd-me.p.y>.6)me.p.y=gd;me.vy=0;me.ground=true}else me.ground=false;
 me.h=damp(me.h,me.co?.4:me.sl>0?.85:me.cr?1.12:1.68,me.co||me.cT>0?7.5:11,dt);const v=hypot(me.vel.x,me.vel.z);
 const ob=me.bob;if(me.ground&&!(me.sl>0))me.bob+=v*dt*(me.co?3.2:sprint?1.42:1.65);if(floor(ob/PI)!==floor(me.bob/PI)&&v>1&&me.ground){me.co?(A.foot(.05),frotte(.13)):A.foot(sprint?.34:me.cr?.09:.2);};
 const mvk=me.ground&&!(me.sl>0)?me.co?min(.6,v/1.9):min(1,v/6):0;rampe(dt,v,wantF);
 /* visée */
 const canA=inp.ads&&!(rl&&(gun.col>.45||gun.mc>.9))&&!w.melee&&!(me.heal>0)&&!me.rel&&!me.sw&&!(me.cT>0)&&!(me.gt>0)&&!(w.bolt&&!w.pump&&me.bc>.12&&me.bc<.95);me.ads=clamp(me.ads+(canA?1:-1)*dt/(w.ads*(rl?1.25+.35*RL[me.wi].w:1)),0,1);const ad=ss(me.ads);
 /* tir */
 me.cd-=dt;me.since+=dt;inp.q-=dt;me.gt=max(0,(me.gt||0)-dt);const au=w.auto&&!me.semi;if((au?inp.fire:inp.q>0)&&!me.rel&&!me.sw&&!me.gt&&!(me.cT>0)&&me.cw<.3&&!(rl&&(gun.col>.6||gun.mc>.9))&&!(me.heal>0)&&me.spr<.35){if(me.cd<-.03)me.cd=0;let n=0;while(me.cd<=0&&n++<3){inp.q=0;if(me.am[me.wi].m<=0){if(me.cd<=0)shoot();break}shoot();if(!au)break}}else if(me.cd<0)me.cd=max(me.cd,-.1);
 if(me.since>.16)me.n=0;me.bloom=max(0,me.bloom-dt*4.5);
 if(me.since>(w.bolt?.12:.085)){const k=exp(-w.ret*dt);me.tp*=k;me.ty*=k}me.rp=damp(me.rp,me.tp,38,dt);me.ry=damp(me.ry,me.ty,38,dt);
 /* culasse manuelle */
 if(w.bolt&&me.cd>0&&me.since<1.25){const o=me.bc||0;me.bc=clamp(w.pump?(me.since-.14)/.52:(me.since-.28)/.8,0,1);if(o<.2&&me.bc>=.2){A.click(1700,.5,.05);eject(w)}if(o<.68&&me.bc>=.68)A.click(1200,.55,.05)}else me.bc=0;
 /* rechargement */
 let rP=0;if(me.rel){me.rel+=dt;rP=me.rel/me.rD;const E=[[.2,()=>{A.meca('sort',heft());if(w.rev||w.brk)for(let i=0,n=w.mag-me.am[me.wi].m;i<n;i++)eject(w)}],[.58,()=>{A.meca('entre',heft());sp.rx.v+=.9;sp.z.v+=.25}],[me.rE?.84:.72,()=>{if(me.rE){A.meca('culasse',heft());sp.z.v-=.5}else A.click(1500,.25,.03)}]];while(me.ev<3&&rP>E[me.ev][0])E[me.ev++][1]();if(rP>(me.rE?.86:.62)&&!me.dn){const a=me.am[me.wi],n=min(w.mag+(rl&&a.m>0&&!w.nc?1:0)-a.m,a.r);a.m+=n;if(mode!=='range')a.r-=n;me.dn=1;hud()}if(rP>=1){me.rel=0;me.dn=0;rP=0}}else me.dn=0;
 if(me.sw){const o=me.sw;me.sw=max(0,me.sw-dt*(me.swT||1));if(o>.21&&me.sw<=.21){me.wi=me.sn;me.cd=0;me.n=0;me.bc=0;A.click(1600,.3,.04);hud()}}
 /* caméra */
 const zz=lerp(1,zoomR(w),ad),bf=2*Math.atan(tan((cfg.fov+me.spr*5)*deg/2)/ (w.scope?lerp(1,w.zoom,ad**3):zz))/deg;me.punch=damp(me.punch||0,0,16,dt);cam.fov=bf*(1-me.punch*.012-slo.a*slo.i*.09);cam.updateProjectionMatrix();vc.fov=52;vc.updateProjectionMatrix();
 me.trauma=max(0,me.trauma-dt*2.1);const tq=me.trauma**2,nz=s=>(vn(tm*26+s,s*3.7)-.5)*2,sk=tq/zz**.28;
 let sx=0,sy2=0;if(w.scope&&ad>.5){const hb=key.ShiftLeft&&me.breath>0;me.breath=clamp(me.breath+(hb?-.28:.2)*dt,0,1);me.br=damp(me.br??1,hb?.08:1,6,dt);const q=(me.co?.25:me.cr?.55:1)*me.br*(1+v*.8)*(1+me.sup)*(rl?(1+TIR.pose*.36*gun.po**1.6)*(1+TIR.fatigue*2.4*(1-gun.arm)**2.2):1);sx=sin(tm*.9)*.0042*q+sin(tm*2.1)*.0013*q;sy2=sin(tm*1.7)*.0034*q}
 const bA=mvk*lerp(1,.18,ad),bx_=sin(me.bob)*.028*bA*(1+me.spr*.5),by=-abs(cos(me.bob))*.04*bA*(1+me.spr*.4);sp.dip.up(dt);sp.cz.up(dt);sp.lean.up(dt,-fx*.012*(1-ad*.6)+(me.sl>0?.07:0));
 leanTick(dt,v);const lx_=bx_+lean.x;cam.position.set(me.p.x+cy_*lx_,me.p.y+me.h+by+sp.dip.x+lean.y-abs(lean.x)*.13,me.p.z-sy*lx_);
 cam.rotation.set(me.pitch+me.rp+nz(1)*.035*sk+sy2,me.yaw+me.ry+nz(7)*.035*sk+sx,nz(13)*.05*sk+sp.cz.x*.09-lean.x*.24+sp.lean.x+sin(me.bob)*(me.co?.03:.004)*bA);cam.updateMatrixWorld(true);
 /* arme à l'écran */
 for(const q of W)q.g.visible=q===w&&!(w.scope&&ad>.86);$('scope').hidden=!(w.scope&&ad>.86);if(w.bip)w.bip.rotation.x=damp(w.bip.rotation.x,w.mo.bip&&me.cr&&ad>.2?-1.45:0,9,dt);
 const rd=dt/slo.f*60+.01,ix=clamp(inp.mx/rd,-40,40),iy=clamp(inp.my/rd,-40,40);inp.mx=inp.my=0;sp.sx.up(dt,rl?0:-ix*.0032*lerp(1,.22,ad));sp.sy.up(dt,rl?0:iy*.0028*lerp(1,.22,ad));sp.z.up(dt);sp.rx.up(dt);sp.ry.up(dt);sp.rz.up(dt);
 const S1=ss(me.spr),sw=me.sw?sin(clamp(1-me.sw/.42,0,1)*PI):0,gt=me.gt>0?sin((1-me.gt/.55)*PI):0,hl=me.hv=damp(me.hv,me.heal>0?1:me.cT>0?.55:0,10,dt);
 let rr=[0,0,0,0,0,0],ml=[0,0,0,0],lh=[0,0,0],bo=0;
 if(rP){const pi=w.pis,e=me.rE;rr=tr(rP,pi?[[0,0,0,0,0,0,0],[.16,-.01,.02,.02,.35,.25,.3],[.5,-.01,.03,.03,.42,.2,.35],[.66,0,.02,.0,.3,.1,.1],[1,0,0,0,0,0,0]]:[[0,0,0,0,0,0,0],[.14,-.02,.012,.02,.2,.12,-.32],[.34,-.024,.02,.03,.26,.16,-.42],[.56,-.02,.025,.02,.24,.12,-.36],[.62,-.02,.04,.01,.28,.1,-.3],[.78,-.01,.0,.03,.1,-.08,.3],[.88,-.005,0,.03,.06,-.05,.2],[1,0,0,0,0,0,0]]);
  ml=tr(rP,[[.18,0,0,0,0],[.3,0,-.26,.03,.3],[.44,-.08,-.34,.1,.5],[.575,0,0,0,0]]);const dm=w.M0.clone().sub(w.L0);const hk=w.scope?.02:0;
  lh=tr(rP,e&&!pi?[[0,0,0,0],[.15,dm.x,dm.y-.09,dm.z],[.3,dm.x,dm.y-.35,dm.z+.05],[.44,dm.x-.08,dm.y-.42,dm.z+.1],[.575,dm.x,dm.y-.09,dm.z],[.64,dm.x,dm.y-.1,dm.z],[.78,-.02,.08,.38],[.86,-.02,.075,.45],[1,0,0,0]]:[[0,0,0,0],[.15,dm.x,dm.y-(pi?.05:.09),dm.z],[.3,dm.x,dm.y-.35,dm.z+.05],[.44,dm.x-.08,dm.y-.42,dm.z+.1],[.575,dm.x,dm.y-(pi?.05:.09),dm.z],[.66,dm.x,dm.y-(pi?.06:.1),dm.z],[.86,0,0,0]]);if(e)bo=tr(rP,pi?[[0,.034],[.8,.034],[.84,0]]:[[.77,0],[.84,.055],[.87,0]])[0]}
 let hg=0;if(rP&&w.rev){rr=tr(rP,[[0,0,0,0,0,0,0],[.12,-.03,.03,.05,.75,.2,.35],[.3,-.03,.04,.06,.95,.2,.5],[.42,-.03,.03,.06,-.35,.25,.75],[.8,-.03,.03,.06,-.3,.25,.7],[.9,-.01,.02,.03,.1,.1,.1],[1,0,0,0,0,0,0]]);ml=tr(rP,[[.1,0,0,0,0],[.17,-.034,-.006,0,0],[.82,-.034,-.006,0,0],[.88,0,0,0,0]]);lh=tr(rP,[[0,0,0,0],[.15,-.02,.05,-.05],[.34,-.02,.05,-.06],[.44,-.08,-.3,.1],[.6,-.03,.07,.05],[.74,-.03,.07,.0],[.86,-.03,.05,-.03],[1,0,0,0]]);bo=0}
 if(rP&&w.brk){rr=tr(rP,[[0,0,0,0,0,0,0],[.14,-.03,.03,.04,.35,.2,.1],[.3,-.03,.02,.05,.45,.25,.15],[.78,-.03,.02,.05,.4,.25,.15],[.86,-.01,.04,.02,.1,.1,0],[1,0,0,0,0,0,0]]);hg=tr(rP,[[.06,0],[.18,1],[.78,1],[.86,0]])[0];ml=[0,0,0,0];lh=tr(rP,[[0,0,0,0],[.2,0,-.03,.02],[.32,-.08,-.3,.15],[.5,.0,.09,.16],[.66,.0,.08,.14],[.78,0,-.05,.02],[1,0,0,0]]);bo=0}
 if(rP){}else if(!w.rev&&me.am[me.wi].m===0&&(w.pis||rl&&w.auto&&!w.nh))bo=w.pis?.034:.05;
 if(rl){gunTick(dt,w,v,ad,ix,iy);if(gun.mc>.8){const q=tr(clamp((2.1-gun.mc)/1.3,0,1),[[0,0,0,0],[.3,.42,.34,-.75],[.7,.42,.34,-.75],[1,0,0,0]]);rr=[-.03*q[0],.05*q[0],.04*q[0],q[0]*.6,q[1],q[2]]}}
 parallaxe(dt,w,v,ad,ix,iy,rl);if(w.scope&&ad>.86){const k=innerHeight*7.4,z=clamp(sp.z.x/.07,0,1),X=oeil.x.x*k,Y=-oeil.y.x*k;$('omb').style.transform=`translate(${X}px,${Y}px) scale(${1-z*.34})`;$('tub').style.transform=`translate(${X*.3}px,${Y*.3}px)`}
 me.bt=max(0,me.bt-dt*(w.auto?22:15));bo=max(bo,sin(min(1,me.bt)*PI*.5+0)*(w.pis?.038:.05));let br_=0;if(w.bolt&&me.bc>0){const b=me.bc;br_=w.pump?0:tr(b,[[0,0],[.18,-.9],[.72,-.9],[.92,0]])[0];bo=tr(b,[[.18,0],[.42,.085],[.5,.085],[.72,0]])[0];rr=tr(b,[[0,0,0,0,0,0,0],[.3,.0,-.012,.03,.06,-.05,.2],[.6,0,-.012,.02,.05,-.05,.16],[1,0,0,0,0,0,0]]);if(w.pump){rr=rr.map(v=>v*.45);lh=[0,0,bo]}}
 if(w.rev)bo*=.22;g.bolt.position.z=bo;if(w.bolt){g.bolt.rotation.z=br_*-.9;g.bolt.position.y=.036*(1-cos(br_*.9));g.bolt.position.x=-.036*sin(br_*-.9)*-1*.0}
 g.mag.position.set(w.M0.x+ml[0],w.M0.y+ml[1],w.M0.z+ml[2]);g.mag.rotation.z=ml[3]*.6;g.mag.rotation.x=-hg*.62;if(w.rev)g.cyl.rotation.z=damp(g.cyl.rotation.z,me.shots*PI/3,22,dt);g.L.position.set(w.L0.x+lh[0],w.L0.y+lh[1]-gt*.3,w.L0.z+lh[2]);
 const br1=sin(tm*1.5)*.0022*(1-ad*.85),bw=mvk*lerp(1,.07,ad),h=w.hip;
 const px=lerp(h[0],0,ad)+sin(me.bob)*.011*bw+sp.sx.x*.16+oeil.x.x*ad+rr[0]*1-.045*S1,pyy=lerp(h[1],-g.sy,ad)-abs(cos(me.bob))*.014*bw+br1+sp.sy.x*.14+oeil.y.x*ad+rr[1]-.055*S1-sw*.3-hl*.3-gt*.05+sp.dip.x*.12*(1-ad)-(me.vy*.0035*(1-ad))*(me.ground?0:1)-me.cw*(.035+abs(sin(me.bob))*.014),pz=lerp(h[2],g.sz,ad)+sp.z.x+rr[2]+.03*S1;
 const co=rl?gun.col:0,rX=rl?gun.x.x+gun.sy+gun.ly.x:0,rY=rl?gun.y.x+gun.sx+gun.lx.x:0;
 // l'arme pivote autour de l'épaule, 28 cm derrière la poignée
 g.position.set(px-.28*rY-.02*co,pyy+.28*rX-.05*co,pz+.1*co);const rx=rX+.75*co+sp.rx.x+rr[3]+sp.sy.x*.9*(1-ad*.7)-.2*S1-sw*.7-hl*.7+cos(me.bob*2)*.006*bw,ry=rY+.25*co+sp.ry.x+rr[4]+sp.sx.x*1.1*(1-ad*.7)+.62*S1+sin(me.bob)*.03*S1+me.cw*.42,rz=sp.rz.x*lerp(1,.45,ad)+rr[5]+sp.sx.x*.7*(1-ad*.6)+(1-ad)*-.03+.12*S1+gt*.2+sp.lean.x*3+me.cw*(.3+sin(me.bob)*.07);
 g.rotation.set(rx,ry,rz,'YXZ');
 // garder l'axe de visée au centre : pivot sur l'épaule
 if(ad>0){g.position.y+=-rx*.0*ad}
 if(me.fT>0){me.fT-=dt;if(me.fT<=0)w.fl.visible=false}flashL.intensity*=exp(-38*dt);vflash.intensity*=exp(-38*dt);
 vsun.position.copy(SUN).applyQuaternion(cam.quaternion.clone().invert()).multiplyScalar(5);
 laser(w,ad);
 /* affichage */
 const sp2=(w.spr[0]*(1+v*.16+(me.ground?0:1.2))*(me.co?.55:me.cr?.75:1)+me.bloom)*deg,gap=tan(sp2)/tan(cam.fov*deg/2)*innerHeight/2+3,cr=$('cross'),i=cr.children;cr.style.opacity=rl?0:(1-ad*1.6)*(1-S1)*(me.rel?0:1);i[0].style.top=-gap-9+'px';i[1].style.top=gap+'px';i[2].style.left=-gap-9+'px';i[3].style.left=gap+'px';
 $('hurt').style.opacity=clamp((100-me.hp)/110,0,.9)+max(0,.35-me.lastHit)*.8;$('vig').style.opacity=.55+me.sup*.45+ad*.25;$('hpb').firstChild.style.width=me.hp+'%';$('hpb').className=me.hp<35?'bas':'';{const p=posture();if(me.pI!==p)$('pos').className.baseVal='p'+(me.pI=p)}
 const a=me.am[me.wi];$('tip').textContent=mode==='loot'&&lootTip()||(rl&&gun.mc>0&&gun.mc<1.7?magText():me.rel||w.melee?'':rl&&gun.arm<.35&&ad>.9?'Bras fatigués, baissez l’arme un instant':rl&&!w.scope?'':!rl&&a.m===0&&a.r===0?'Chargeur et réserve vides':!rl&&a.m<=w.mag*.2&&a.r>0?K('R','Carré')+' pour recharger':w.scope&&ad>.86?(me.breath<=.02?'À bout de souffle':K('Maj','L3')+' pour retenir le souffle'):'')}
