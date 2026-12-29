// Grenades, roue de choix et armes à cadence particulière.
import assert from 'node:assert/strict';
const dodo = ms => new Promise(r => setTimeout(r, ms));
export async function grenades({pg, ev, run, go, snap}) {
  // chaque arme a sa fiche partout, et les mains nues ferment la liste
  const f = await ev(`({n:__g.W.length-1,son:__g.SHOTS.length,mont:__g.MONT.length,der:__g.W[__g.W.length-1].melee})`);
  assert.deepEqual(f, {n: f.n, son: f.n, mont: f.n, der: 1}, 'une arme n’est pas décrite partout');
  // rafale de trois : un appui, trois balles ; en coup par coup, une seule
  await go('range');
  const raf = await ev(
    `(()=>{const g=__g,m=g.me,i=g.W.findIndex(w=>w.raf),o=[];m.wi=i;const tir=()=>{const a=m.am[i].m;g.inp.q=.14;g.inp.fire=true;for(let k=0;k<4;k++)g.step(1/60);g.inp.fire=false;for(let k=0;k<50;k++)g.step(1/60);return a-m.am[i].m};for(let k=0;k<40;k++)g.step(1/60);o.push(tir());g.press('mode');o.push(tir());g.press('mode');m.am[i].m=2;o.push(tir());return o})()`
  );
  assert.deepEqual(raf, [3, 1, 2], 'rafale limitée');
  // roue au clavier : appui bref, on lance ; appui long, on choisit à la souris sans bouger le regard ni lancer
  await go('range');
  await run(20);
  await pg.keyboard.press('KeyG');
  await run(20);
  assert.equal(await ev('__g.nades.length+__g.me.gs'), '1gren', 'un appui bref ne lance pas');
  assert.equal(await ev("__g.stock('gren')"), 3, 'au stand, les grenades ne s’épuisent pas');
  await run(200);
  await pg.mouse.move(500, 300);
  await pg.keyboard.down('KeyG');
  await dodo(260);
  await run(2);
  assert.ok(await ev("__g.roue.o&&!document.getElementById('roue').hidden"), 'la roue ne s’ouvre pas');
  const y0 = await ev('__g.me.yaw');
  await pg.mouse.move(440, 330, {steps: 4});
  await run(1);
  await snap('28-roue');
  assert.equal(await ev('__g.me.gs'), 'fumi', 'souris à gauche');
  await pg.mouse.move(560, 330, {steps: 6});
  assert.equal(await ev('__g.me.gs'), 'flash', 'souris à droite');
  await pg.mouse.move(500, 400, {steps: 8});
  assert.equal(await ev('__g.me.gs'), 'fusee', 'souris en bas');
  await pg.keyboard.press('Digit2');
  assert.equal(await ev('__g.me.gs+__g.me.yaw'), 'fumi' + y0, 'chiffre, ou regard qui bouge');
  await pg.keyboard.up('KeyG');
  await run(20);
  assert.equal(await ev("__g.nades.length+__g.me.gs+document.getElementById('roue').hidden"), '0fumitrue', 'relâcher lance ou change');
  // à la manette : R1 tenu, stick droit
  await ev(
    `(()=>{const B=Array.from({length:18},()=>({pressed:false,value:0}));window.P={connected:true,mapping:'standard',id:'DualSense (054c 0ce6)',axes:[0,0,0,0],buttons:B};navigator.getGamepads=()=>[P];window.R1=v=>{P.buttons[5]={pressed:!!v,value:v};__g.pads(1/60);__g.step(1/60)}})()`
  );
  await ev('__g.pads(1/60);R1(1)');
  await dodo(260);
  const pm = await ev(
    `(()=>{const g=__g,y=g.me.yaw;R1(1);const o=g.roue.o;P.axes[2]=0;P.axes[3]=-1;R1(1);P.axes[3]=0;R1(1);const s=g.me.gs;R1(0);const n=g.nades.length;R1(1);R1(0);for(let i=0;i<16;i++)g.step(1/60);return [o,s,g.me.yaw===y,n,g.roue.o,g.nades.length]})()`
  );
  assert.deepEqual(pm, [true, 'gren', true, 0, false, 1], 'roue à la manette');
  await ev('navigator.getGamepads=()=>[];__g.pads(1/60)');
  // la pause referme la roue
  await go('range');
  await ev('__g.grenBas()');
  await dodo(260);
  await run(1);
  await pg.keyboard.press('Escape');
  assert.equal(await ev("__g.roue.o+__g.state+document.getElementById('roue').hidden"), 'falsepausetrue', 'roue ouverte en pause');
  // au butin : on ramasse, le sac compte, la sorte choisie suit ce qu'on a
  await go('loot');
  const bu = await ev(
    `(()=>{const g=__g,m=g.me,o={};for(const b of g.bots){b.off=1;b.g.visible=false}for(const i of g.items)i.x+=400;m.p.set(0,g.H(0,30),30);const pas=n=>{for(let i=0;i<n;i++){m.hp=100;g.zone.r=500;g.step(1/60)}};pas(5);
 g.press('grenade');g.grenHaut();pas(20);o.vide=[g.nades.length,document.getElementById('pts').textContent];
 for(const k of ['f','f','l'])g.addI(k,m.p.x,m.p.z);pas(3);o.pris=[g.stock('gren'),g.stock('fumi'),g.stock('flash'),m.gs,m.sac.map(q=>q.id).join()];
 for(let i=0;i<2;i++){g.grenBas();g.grenHaut();pas(40)}o.apres=[g.stock('fumi'),g.nades.length+g.nuees.length,m.gs];
 pas(200);o.nues=g.nuees.length;g.go('loot');g.soft=true;o.net=[g.nuees.length,g.nades.length,g.stock('flash')];return o})()`
  );
  console.log('grenades au butin', JSON.stringify(bu));
  assert.ok(bu.vide[0] === 0 && /Aucune grenade/.test(bu.vide[1]), 'grenade lancée sans en avoir');
  assert.deepEqual(bu.pris, [0, 2, 1, 'fumi', 'fumi,fumi,flash']);
  assert.deepEqual([bu.apres, bu.nues, bu.net], [[0, 2, 'flash'], 2, [0, 0, 0]]);
  // fumigène : l'ennemi me voyait, il me perd, puis me retrouve quand le nuage est parti ; flash : aveuglé, puis remis
  const vue = await ev(
    `(()=>{const g=__g,m=g.me,V3=THREE.Vector3,o={},b=g.bots[0];for(const q of g.bots){q.off=1;q.g.visible=false;q.p.set(-100,0,-100)}
 const X=-46,Z=60;let L=null;for(let a=0;a<6.3&&!L;a+=.2)for(const [x,z] of [[X,Z],[0,-80],[60,60],[-70,-40],[20,70]]){const p=new V3(x,g.H(x,z)+1.5,z),q=new V3(x+Math.sin(a)*18,0,z+Math.cos(a)*18);q.y=g.H(q.x,q.z)+1.5;const d=q.clone().sub(p),l=d.length();if(!g.castWorld(p.clone(),d.normalize(),l)&&g.MC.ble(x,z)<.5&&g.MC.ble(q.x,q.z)<.5&&g.MC.lac(x,z)>1.2&&g.MC.lac(q.x,q.z)>1.2){L=[p,q];break}}
 const [p,q]=L;m.p.set(p.x,p.y-1.5,p.z);b.off=0;b.g.visible=true;b.spawn(q.x,q.z);b.arm(0);
 const pas=n=>{for(let i=0;i<n;i++){m.hp=100;m.dead=false;g.zone.r=500;m.p.set(p.x,p.y-1.5,p.z);m.vel.set(0,0,0);if(!(b.av>0)){b.p.x=q.x;b.p.z=q.z;b.yaw=Math.atan2(-(p.x-q.x),-(p.z-q.z))}b.fc=9;b.hp=100;g.step(1/60)}};
 pas(60);o.avant=b.tg===m;const mi=p.clone().lerp(q,.5);g.throwN(m,mi,new V3(),'fumi');pas(260);o.voile=g.voile(p,q);o.dedans=b.tg;pas(60*21);o.apres=b.tg===m;o.reste=g.nuees.length;
 m.yaw=Math.atan2(-(q.x-p.x),-(q.z-p.z));m.pitch=0;const fl=()=>{m.av=0;b.av=0;g.throwN(m,p.clone().lerp(q,.45),new V3(0,3,0),'flash');let a=0;for(let i=0;i<100;i++){pas(1);a=Math.max(a,m.av)}return +a.toFixed(1)};
 o.face=fl();o.bot=+b.av.toFixed(1);o.perdu=b.tg;g.draw();m.yaw+=Math.PI;o.dos=fl();b.av=0;
 pas(330);o.remis=!(b.av>0)&&b.tg===m;o.blanc=document.getElementById('eclat').hidden;return o})()`
  );
  console.log('fumigène et flash', JSON.stringify(vue));
  assert.ok(vue.avant && vue.voile > 2.6 && vue.dedans === null, 'l’ennemi voit à travers la fumée');
  assert.ok(vue.apres && vue.reste === 0, 'la fumée ne se dissipe pas');
  assert.ok(vue.face > 1.5 && vue.dos < vue.face * 0.5 && vue.bot > 1.5 && vue.perdu === null, 'flash sans effet');
  assert.ok(vue.remis && vue.blanc, 'le flash ne s’efface pas');
  // fusée éclairante : elle montre ceux qui sont dessous, même dans une maison ; pas ceux d'à côté, ni sous terre, ni dans un fumigène
  const fus = await ev(
    `(()=>{const g=__g,m=g.me,V3=THREE.Vector3,o={};const P=[[0,2],[-9,11],[0,-40],[-23,0],[6,20]];
 for(const q of g.bots){q.off=1;q.g.visible=false}
 const pas=n=>{for(let i=0;i<n;i++){m.hp=100;m.dead=false;g.zone.r=500;m.p.set(0,g.H(0,30),30);m.vel.set(0,0,0);g.step(1/60);P.forEach(([x,z],k)=>{const b=g.bots[k];b.p.set(x,k===3?-3:g.H(x,z)+.1,z);if(b.rep)vus.add(k)})}},vus=new Set();
 P.forEach((_,k)=>{const b=g.bots[k];b.off=0;b.dead=false;b.g.visible=true;b.think=()=>{};b.hp=100});
 m.fus=1;g.choisir('fusee');o.stock=g.stock('fusee');g.throwN(m,new V3(6,1,20),new V3(),'fumi');pas(200);
 m.yaw=0;m.pitch=.5;g.grenBas();g.grenHaut();let haut=0;for(let i=0;i<125;i++){pas(1);if(g.nades.length)haut=1}o.part=haut;o.reste=g.stock('fusee');
 g.viderFusees();vus.clear();g.throwN(m,new V3(-6,12,6),new V3(),'fusee');pas(90);o.ouverte=g.fusees.length;pas(120);o.vus=[...vus].sort().join();g.draw();pas(60*12);o.fin=[g.fusees.length,g.bots.some(b=>b.rep)];
 // celle d'un autre : c'est moi qu'on voit
 const R=document.getElementById('repere');g.throwN(g.bots[0],new V3(0,12,28),new V3(),'fusee');pas(120);o.moi=!R.hidden;g.viderFusees();pas(1);o.plus=R.hidden;for(const b of g.bots)delete b.think;return o})()`
  );
  console.log('fusée éclairante', JSON.stringify(fus));
  assert.deepEqual(fus, {stock: 1, part: 1, reste: 0, ouverte: 1, vus: '0,1', fin: [0, false], moi: true, plus: true}, 'fusée éclairante');
}
