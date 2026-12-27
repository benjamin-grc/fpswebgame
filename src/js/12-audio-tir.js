/* ---------- coups de feu réalistes, calculés échantillon par échantillon ---------- */
// rec : arme réelle enregistrée (assets/sons/tir_*, echo_*, loin_*), pr : vitesse de lecture, cb : part de graves calculés ajoutée dessous
// tau : durée de l'onde de souffle ; dh dm dl : extinction des aigus, médiums, graves ; sub : fréquence du coup de poitrine
const SHOTS=[
 {tau:.00075,dr:2.3,hi:1,mid:7,lo:4,sub:1.1,f:122,dh:.012,dm:.032,dl:.05,mech:.17,mt:.034,tail:.62,g:.95,rec:'ar15',pr:1,cb:0.5},
 {tau:.0013,dr:2.7,hi:1.1,mid:8.5,lo:4.6,sub:1.3,f:88,dh:.019,dm:.042,dl:.058,mech:0,mt:0,tail:1.1,g:1.1,rec:'mosin',pr:0.88,cb:0.8},
 {tau:.0006,dr:2,hi:.95,mid:6.5,lo:3.2,sub:.95,f:150,dh:.009,dm:.024,dl:.036,mech:.2,mt:.028,tail:.45,g:.85,rec:'ppq',pr:1,cb:0.4},
 {tau:.0015,dr:2.6,hi:.9,mid:8.5,lo:5.2,sub:1.45,f:78,dh:.017,dm:.042,dl:.06,mech:0,mt:0,tail:.95,g:1.1,rec:'nova',pr:1,cb:0.8},
 {tau:.0005,dr:1.9,hi:.85,mid:6,lo:2.8,sub:.85,f:160,dh:.008,dm:.021,dl:.032,mech:.22,mt:.026,tail:.38,g:.78,rec:'m45',pr:1.07,cb:0.35},
 {tau:.00095,dr:2.6,hi:.9,mid:7.6,lo:4.6,sub:1.3,f:100,dh:.013,dm:.038,dl:.058,mech:.26,mt:.042,tail:.78,g:1.02,rec:'ak47',pr:0.97,cb:0.6},
 {tau:.00095,dr:2.5,hi:.85,mid:7.4,lo:4.8,sub:1.3,f:94,dh:.013,dm:.036,dl:.06,mech:.32,mt:.03,tail:.74,g:.98,rec:'sks',pr:0.92,cb:0.65},
 {tau:.001,dr:2.5,hi:1.15,mid:8,lo:4,sub:1.15,f:104,dh:.016,dm:.036,dl:.052,mech:.16,mt:.045,tail:.95,g:1.05,rec:'tikka',pr:0.96,cb:0.65},
 {tau:.0003,dr:1.1,hi:.12,mid:2.6,lo:2.4,sub:.4,f:140,dh:.006,dm:.03,dl:.036,mech:.5,mt:.018,tail:.07,g:.6},
 {tau:.0012,dr:2.7,hi:1.1,mid:8.2,lo:4.6,sub:1.35,f:96,dh:.015,dm:.036,dl:.056,mech:0,mt:0,tail:.95,g:1.08,rec:'sw642',pr:0.84,cb:0.7},
 {tau:.0016,dr:2.9,hi:.9,mid:8.8,lo:5.8,sub:1.6,f:68,dh:.017,dm:.044,dl:.066,mech:0,mt:0,tail:1.15,g:1.15,rec:'model12',pr:0.86,cb:0.95}];
function synthShot(sr,c){const n=floor(sr*.4),o=new Float32Array(n),k=f=>1-exp(-2*PI*f/sr);let a=0,b=0,l=0,l2=0,ph=0,b0=0;const ka=k(5200),kb=k(2300*rnd(.92,1.08)),kc=k(480),kl=k(330*rnd(.9,1.1));let m1=0;
 for(let i=0;i<n;i++){const t=i/sr,w=random()*2-1;a+=(w-a)*ka;b0+=(w-b0)*kb;b+=(b0-b)*kb;m1+=(b-m1)*kc;l+=(w-l)*kl;l2+=(l-l2)*kl;const at=min(1,t/.00025),f=c.f*(.42+.58*exp(-t/.03));ph+=2*PI*f/sr;
  const bl=t<c.tau*7?(1-t/c.tau)*exp(-t/c.tau):0;
  o[i]=Math.tanh(c.dr*(bl*1.9+at*((w-a)*exp(-t/c.dh)*c.hi*.55+(b-m1)*exp(-t/c.dm)*c.mid*.75+l2*exp(-t/c.dl)*c.lo*1.5)+sin(ph)*exp(-t/(c.dl*.85))*c.sub*.42*min(1,t/.0015)))}
 let y1=0,y2=0;const ky=k(6500);for(let i=0;i<n;i++){y1+=(o[i]-y1)*ky;y2+=(y1-y2)*ky;o[i]=y2*1.15+(o[i]-y2)*.22}
 // rebond du son sur le sol, puis culasse
 const d=floor(sr*rnd(.0048,.0062));let r=0;for(let i=n-1;i>=d;i--)o[i]+=o[i-d]*.34;
 if(c.mech)for(const [dt,g] of [[0,1],[.031,.75]]){const s=floor((c.mt+dt)*sr);for(const f of [1850,2930,4310,6200]){const q=f*rnd(.97,1.03),dc=rnd(.007,.014);for(let i=s;i<min(n,s+sr*.07);i++){const t=(i-s)/sr;o[i]+=sin(2*PI*q*t)*exp(-t/dc)*c.mech*g*.4+(random()*2-1)*exp(-t/.004)*c.mech*g*.12}}}
 for(let i=0;i<n;i++)o[i]*=min(1,(n-i)/(sr*.05))*.8;return o}
function synthTail(sr,inside){const n=floor(sr*(inside?.75:2.6)),r=[];for(let ch=0;ch<2;ch++){const o=new Float32Array(n);let a=0,b=0;const ec=inside?[]:[[.13,.55],[.24,.42],[.41,.34],[.68,.2],[1.05,.1]].map(([t,g])=>[t+sr_()*.02+ch*.011,g]);
  for(let i=0;i<n;i++){const t=i/sr,f=inside?lerp(4800,700,min(1,t*2.4)):lerp(2300,190,min(1,sqrt(t)*.95)),k=1-exp(-2*PI*f/sr);a+=(random()*2-1-a)*k;b+=(a-b)*k;let e=inside?(1-exp(-t/.003))*exp(-t/.13):(1-exp(-t/.03))*exp(-t/.3)*.6;for(const [q,g] of ec){const u=(t-q);if(u>-.03)e+=g*exp(-(u*u)/(u<0?.0002:.006))}o[i]=b*e*(inside?1.9:3.4)*min(1,(n-i)/(sr*.1))}r.push(o)}return r}
const sr_=()=>random()*2-1;
// vrai coup de feu, relu à la vitesse voulue, posé sur les graves calculés
function mixShot(b,sr,g){const n=floor(sr*.34),r=g.pr*b.sampleRate/sr,s0=(b.t0||0)*b.sampleRate,body=synthShot(sr,g),k=1-exp(-2*PI*330/sr),m=floor(sr*.08),rms=o=>{let q=0;for(let i=0;i<m;i++)q+=o[i]*o[i];return sqrt(q/m)},but=rms(body)*.9,out=[];let l=0,l2=0;for(let i=0;i<n;i++){l+=((body[i]||0)-l)*k;l2+=(l-l2)*k;body[i]=l2}
 let p=0;for(let ch=0;ch<2;ch++){const x=b.getChannelData(min(ch,b.numberOfChannels-1)),o=new Float32Array(n);for(let i=0;i<n;i++){const u=s0+i*r,q=u|0,v=q+1<x.length?x[q]+(x[q+1]-x[q])*(u-q):0;o[i]=(v+body[i]*g.cb*1.5)*min(1,(n-i)/(sr*.08));p=max(p,abs(o[i]))}out.push(o)}
 // on resserre juste assez pour que chaque calibre garde sa place dans le mixage
 let d=1;for(;d<4.5;d*=1.12){let q=0;for(let i=0;i<m;i++){const y=Math.tanh(out[0][i]/p*d)/Math.tanh(d)*.95;q+=y*y}if(sqrt(q/m)>=but)break}
 for(const o of out)for(let i=0;i<n;i++)o[i]=Math.tanh(o[i]/p*d)/Math.tanh(d)*.95;return out}
Object.assign(A,{
 bake(){if(this.sb||!this.c)return;const c=this.c,ok=n=>(this.s[n]||[]).filter(Boolean),mk=a=>{const b=c.createBuffer(a.length,a[0].length,c.sampleRate);a.forEach((d,i)=>b.copyToChannel(d,i));return b};
  // sb : coup stéréo (mon arme), sm : le même en mono (placé dans l'espace), te : écho du lieu, lo : détonation entendue de loin
  this.sb=[];this.sm=[];this.te=[];this.lo=[];SHOTS.forEach((g,w)=>{const R_=g.rec?ok('tir_'+g.rec):[],v=[0,1,2,3].slice(0,R_.length||4).map(i=>R_.length?mixShot(R_[i],c.sampleRate,g):[synthShot(c.sampleRate,g)]);this.sb[w]=v.map(mk);this.sm[w]=v.map(a=>mk([a[0]]));this.te[w]=(g.rec&&ok('echo_'+g.rec)[0])||null;const l=g.rec?ok('loin_'+g.rec):[];this.lo[w]=l.length?l:null});
  this.tb=[0,1].map(i=>[0,1,2].map(()=>mk(synthTail(c.sampleRate,!!i))));this.vi=0},
 play(b,g,out,t,rate){const c=this.c,s=c.createBufferSource(),q=c.createGain();s.buffer=b;s.playbackRate.value=(rate||1)*this.vit;q.gain.value=g;s.connect(q);q.connect(out);s.start(t||c.currentTime,b.t0||0);q.v=g;q.s=s;return q},
 // une prise au hasard, jamais la même deux fois de suite
 prise(l){if(l.length<2)return l[0];this.vi=(this.vi+1+floor(random()*(l.length-1)))%l.length;return l[this.vi]},
 real(i,et){if(!this.c)return;this.bake();if(et&&i!==8)return this.etouffe(i);const c=this.c,t=c.currentTime,g=SHOTS[i],b=this.prise(this.sb[i]),j=rnd(.98,1.02),In=me.indoor||0,E=this.env,loud=g.g>.7?1:.15;this.tir=9*loud;
  this.play(b,g.g*(1+In*.12),this.gun,t,j);this.sub(t,g.sub*.42*loud,g.f*.55,.13);
  // en rafale, l'écho du coup précédent passe en retrait pour garder chaque détonation nette
  if(this.lt)this.lt.forEach(q=>q.gain.setTargetAtTime(q.v*.4,t+.06,.07));const tb=k=>this.tb[k][floor(random()*3)],te=this.te[i];
  this.lt=[te?this.play(te,g.tail*1.2*(1-In*.8),this.queue,t+.1,g.pr*j):this.play(tb(0),g.tail*(1-In*.8),this.queue,t+.004,j)];if(E.piece>.05)this.lt.push(this.play(tb(1),g.tail*1.15*E.piece,this.queue,t+.002,j));
  // le lieu répond : réverbération du lieu, puis renvoi par les façades autour de nous
  this.play(b,g.g*loud*(.1+E.tunnel*.5+E.piece*.2),this.rev,t,j);
  if(loud===1&&E.tunnel<.4&&t-(this.le||0)>.07){this.le=t;const mu=E.murs||[],a=[];for(const m of mu)if(m.d>6&&a.length<3&&a.every(b=>abs(b.d-m.d)>4))a.push(m);for(const m of a){const {o,t:u}=this.at(m.p,{oc:0,rev:.5,air:26,k:.05,g:.34*(1-E.piece*.7),life:1800});this.play(this.prise(this.sm[i]),g.g,o,u+m.d/343,j*.97)}}
  // l'oreille se referme un instant : le reste du monde baisse
  const d=this.duck.gain;d.cancelScheduledValues(t);d.setValueAtTime(max(.12,d.value),t);d.linearRampToValueAtTime(In>.5?.14:.28,t+.012);d.setTargetAtTime(1,t+.09,In>.5?.5:.28)},
 // silencieux vissé : la détonation perd ses aigus et son écho, il reste le souffle et la culasse
 etouffe(i){const c=this.c,t=c.currentTime,g=SHOTS[i],j=rnd(.97,1.03),In=me.indoor||0;if(!this.fs||this.fsG!==this.gun){this.fsG=this.gun;const a=c.createBiquadFilter(),b=c.createBiquadFilter();a.type='lowpass';a.frequency.value=1250;a.Q.value=.6;b.type='peaking';b.frequency.value=320;b.gain.value=5;a.connect(b);b.connect(this.gun);this.fs=a}
  this.tir=1.4;this.play(this.prise(this.sb[i]),g.g*.17,this.fs,t,j*.94);this.play(this.prise(this.sb[8]),.4,this.gun,t+.001,j);this.sub(t,.05,g.f*.6,.08);this.play(this.tb[In>.5?1:0][floor(random()*3)],.05,this.queue,t+.004,j)},
 farReal(p,i){if(!this.c)return;const n=this.c.currentTime;if(n-this.last<.015)return;this.last=n;this.bake();const g=SHOTS[i]||SHOTS[0],loud=g.g>.7,lo=this.lo[i],j=rnd(.96,1.03),{o,t,d,oc}=this.at(p,{k:loud?.042:.12,air:loud?75:40,rev:loud?(lo?.75:1.2):.4});if(loud)this.tir=max(this.tir,d<120?6:3);
  // de près la prise proche et son écho, de loin la prise à distance : on passe de l'une à l'autre
  if(lo){const q=smooth(14,55,d)*PI/2,a=cos(q),b=sin(q);if(a>.05){this.play(this.prise(this.sm[i]),1.1*g.g*a,o,t,j);this.play(this.te[i]||lo[0],g.tail*.6*a,o,t+.1,g.pr*j)}if(b>.05)this.play(lo[floor(random()*lo.length)],1.2*g.g*b,o,t,g.pr*j)}
  else{this.play(this.prise(this.sm[i]),1.3*g.g,o,t,j);this.play(this.tb[0][floor(random()*3)],g.tail*min(1.7,.35+d*.02),o,t+.01,rnd(.85,1))}
  if(loud&&d<45&&oc<.7)this.sub(t,.32*(1-d/45),60,.14)},
 flesh(p,h){if(!this.c)return;const {o,t}=this.at(p);this.smp('choc_corps',o,t,h?1:.9,h?1.35:rnd(.9,1.1),.3);this.noise(t,.05,h?1:.6,'lowpass',h?2600:1100,200,1.2,o);this.tone(t,.045,.4,h?420:170,70,'triangle',o)}});
