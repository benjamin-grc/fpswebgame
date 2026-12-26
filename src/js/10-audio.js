/* ---------- son, tout est synthétisé ---------- */
const A={c:null,last:0,n:0,
  init(){
    if(this.c){this.c.resume();return}
    try{
      const c=this.c=new (window.AudioContext||window.webkitAudioContext)();
      this.vol=c.createGain();this.vol.gain.value=cfg.vol;const lim=c.createDynamicsCompressor();lim.threshold.value=-2;lim.knee.value=2;lim.ratio.value=20;lim.attack.value=.001;lim.release.value=.09;this.vol.connect(lim);lim.connect(c.destination);
      this.gun=c.createGain();this.gun.connect(this.vol);this.master=c.createGain();this.duck=c.createGain();
      const cp=c.createDynamicsCompressor();cp.threshold.value=-14;cp.ratio.value=5;cp.attack.value=.002;cp.release.value=.14;
      this.master.connect(this.duck);this.duck.connect(cp);cp.connect(this.vol);
      const nb=this.nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=sr();
      const ir=c.createBuffer(2,c.sampleRate*1.9,c.sampleRate);
      for(let ch=0;ch<2;ch++){const q=ir.getChannelData(ch);let lp=0;for(let i=0;i<q.length;i++){const t=i/c.sampleRate;lp+=(sr()-lp)*lerp(.55,.06,min(1,t*1.4));q[i]=lp*exp(-t*3.4)*(t<.03?.25:1)+(abs(t-.17)<.012||abs(t-.31)<.016?lp*.5:0)}}
      const cv=c.createConvolver();cv.buffer=ir;this.rev=c.createGain();this.rev.gain.value=.9;this.rev.connect(cv);cv.connect(this.master);
      const sh=this.sat=c.createWaveShaper(),k=new Float32Array(1024);for(let i=0;i<1024;i++)k[i]=Math.tanh((i/512-1)*2.6);sh.curve=k;sh.connect(this.master);
      const w=c.createBufferSource();w.buffer=nb;w.loop=true;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=260;const g=c.createGain();g.gain.value=.05;w.connect(f);f.connect(g);g.connect(this.master);w.start();
    }catch(e){this.c=null}
  },
  noise(t,dur,vol,type,f0,f1,q,out){const c=this.c,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;f.type=type;f.Q.value=q||.7;f.frequency.setValueAtTime(f0,t);if(f1)f.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f);f.connect(g);g.connect(out);s.start(t,random()*1.5,dur+.02)},
  tone(t,dur,vol,f0,f1,type,out){const c=this.c,o=c.createOscillator(),g=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f0,t);if(f1)o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(out);o.start(t);o.stop(t+dur+.02)},
  at(p){ // sortie spatialisée : volume, panoramique, filtre et retard selon la distance
    const c=this.c,dx=p.x-cam.position.x,dz=p.z-cam.position.z,d=hypot(dx,dz,p.y-cam.position.y),g=c.createGain(),f=c.createBiquadFilter(),pn=c.createStereoPanner();
    const y=me.yaw;pn.pan.value=clamp((dx*cos(y)-dz*sin(y))/(d+2),-1,1)*.85;f.type='lowpass';f.frequency.value=max(500,16000*exp(-d/45));g.gain.value=1/(1+d*.055);
    g.connect(f);f.connect(pn);pn.connect(this.master);const r=c.createGain();r.gain.value=.5;pn.connect(r);r.connect(this.rev);
    setTimeout(()=>{pn.disconnect();r.disconnect()},2500);return{o:g,t:c.currentTime+d/343,d}},
  shot(w){if(!this.c)return;if(cfg.real){this.real(W.indexOf(w));return}const c=this.c,t=c.currentTime,s=w.snd,o=this.sat,j=rnd(.95,1.05);
    this.noise(t,.014,1.1,'highpass',3200*j,0,.5,o);
    this.noise(t,s.len,s.body,'lowpass',s.hi*j,s.lo,.9,o);
    this.tone(t,s.len*.95,s.th,s.f*j,38,'sine',o);
    this.tone(t,.05,.35,s.f*3.1*j,90,'triangle',o);
    this.noise(t,.1,s.rev,'lowpass',2600,500,.5,this.rev);this.tone(t,.16,s.rev*.8,120,40,'sine',this.rev);
    this.noise(t+.028,.016,.22,'bandpass',4200*j,0,5,this.master);this.noise(t+.052,.02,.17,'bandpass',2500*j,0,6,this.master)},
  far(p,big,i){if(!this.c)return;if(cfg.real){this.farReal(p,i||0);return}const n=this.c.currentTime;if(n-this.last<.02)return;this.last=n;const {o,t}=this.at(p),j=rnd(.86,1.1);this.noise(t,.1,big||.9,'lowpass',4200*j,400,.8,o);this.tone(t,.1,.8,150*j,45,'sine',o)},
  boom(p){if(!this.c)return;const {o,t}=this.at(p);o.gain.value*=2.4;this.noise(t,.9,1.4,'lowpass',2600,60,.6,o);this.tone(t,.7,1.5,95,24,'sine',o);this.noise(t+.05,1.6,.35,'bandpass',900,200,.6,o)},
  boom_(p){if(!this.c)return;const {o,t}=this.at(p);this.noise(t,.4,1.2,'lowpass',1500,120,.7,o);this.tone(t,.25,.8,110,38,'sine',o)},
  hit(h,k){if(!this.c||!k&&this.c.currentTime-(this.lh||0)<.02)return;this.lh=this.c.currentTime;const t=this.c.currentTime,o=this.master;if(h){this.tone(t,.09,.34,2350,1900,'triangle',o);this.tone(t,.16,.16,3520,0,'sine',o)}else{this.noise(t,.028,.5,'bandpass',2700,1500,3,o);this.tone(t,.035,.24,980,520,'triangle',o)}if(k){this.tone(t+.055,.15,.4,430,190,'triangle',o);this.noise(t+.055,.05,.45,'bandpass',1500,600,2,o)}},
  mat(p,m){if(!this.c)return;const {o,t,d}=this.at(p);if(d>60)return;if(m==='metal'){this.tone(t,.16,.3,rnd(1700,3100),rnd(900,1500),'triangle',o);this.noise(t,.03,.6,'highpass',3000,0,1,o)}else this.noise(t,.07,m==='dirt'?.5:.7,'lowpass',m==='dirt'?900:2800,300,.8,o)},
  crack(p){if(!this.c)return;const {o,t}=this.at(p);this.noise(t,.03,1.1,'highpass',2400,0,.8,o);this.noise(t+.01,.16,.35,'bandpass',3000,700,2,o)},
  click(f=2200,v=.4,d=.03){if(!this.c)return;const t=this.c.currentTime;this.noise(t,d,v,'bandpass',f,f*.6,4,this.master);this.tone(t,d*.8,v*.35,f*.35,f*.2,'square',this.master)},
  foot(v,p){if(!this.c)return;const o=p?this.at(p):{o:this.master,t:this.c.currentTime};this.noise(o.t,.075,v,'lowpass',rnd(500,800),150,.8,o.o);this.noise(o.t+.015,.04,v*.35,'bandpass',rnd(2200,3200),0,1.2,o.o)},
  shell(){if(!this.c)return;const t=this.c.currentTime+.42+random()*.15;for(let i=0;i<3;i++)this.tone(t+i*rnd(.05,.09),.05,.05/(i+1),rnd(3600,5200),0,'sine',this.master)}
};
