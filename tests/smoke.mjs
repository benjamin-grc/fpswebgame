// Joue des parties simulées sans carte graphique et vérifie les règles principales.
import {chromium} from 'playwright';
import {readFileSync, mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {DUEL} from './duel.mjs';
import {plans} from './plans.mjs';
import {grenades} from './grenades.mjs';
import {touches} from './touches.mjs';
import {marchand} from './marchand.mjs';
import {ville} from './ville.mjs';
import {station} from './station.mjs';
import {skins} from './skins.mjs';
import {couteau} from './couteau.mjs';
import {equipe} from './equipe.mjs';
const root = new URL('..', import.meta.url),
  rd = p => readFileSync(new URL(p, root), 'utf8');
const html = rd('dist/index.html');
const out = new URL('tests/captures/', root);
mkdirSync(out, {recursive: true});
const b = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc']
});
const pg = await b.newPage({viewport: {width: 1120, height: 630}}),
  errs = [];
pg.on('pageerror', e => errs.push(e.stack.slice(0, 500)));
pg.on('console', m => m.type() === 'error' && !/Failed to load/.test(m.text()) && errs.push(m.text().slice(0, 400)));
pg.setDefaultTimeout(180000); // les machines de GitHub n'ont pas de carte graphique
const servir = r => {
  const u = r.request().url();
  if (u.startsWith('http://jeu.test/lib/')) return r.fulfill({body: rd('dist' + new URL(u).pathname), contentType: 'text/javascript'});
  if (u.startsWith('http://jeu.test/img/')) return r.fulfill({body: readFileSync(new URL('dist' + new URL(u).pathname, root))});
  if (u === 'http://jeu.test/') return r.fulfill({body: html, contentType: 'text/html'});
  return r.abort();
};
pg.servir = servir;
await pg.route('**/*', servir);
await pg.addInitScript('window.requestAnimationFrame=()=>1'); // on avance le temps à la main
// sans écran, certains navigateurs capturent la souris puis la ramènent à zéro entre deux gestes : on s'en passe
await pg.addInitScript('Element.prototype.requestPointerLock=()=>{}');
await pg.goto('http://jeu.test/', {waitUntil: 'domcontentloaded'});
const t0 = Date.now();
await pg.waitForFunction('window.__g');
console.log('chargement (ms, processeur seul) :', await pg.evaluate('Math.round(performance.now())'));
await pg.waitForFunction('window.__g.SV');
const run = (n, js = '') =>
  pg.evaluate(
    ([n, js]) => {
      const g = window.__g,
        f = new Function('g', js);
      f(g);
      for (let i = 0; i < n; i++) g.step(1 / 60);
      g.draw();
    },
    [n, js]
  );
const snap = n => pg.screenshot({path: new URL(n + '.png', out).pathname, timeout: 90000});
// Sans carte graphique, chaque image affichée laisse des restes, et l'on simule des minutes de jeu d'un bloc :
// le navigateur n'a jamais l'occasion de faire son ménage et finit par manquer de mémoire. On le lui demande souvent.
const outil = await pg.context().newCDPSession(pg);
let occupe = false;
const menage = async () => {
  if (occupe) return;
  occupe = true;
  await outil.send('HeapProfiler.collectGarbage').catch(() => {});
  occupe = false;
};
setInterval(menage, 2000).unref();
const ev = async js => {
    const o = await pg.evaluate(js);
    if ((await outil.send('Runtime.getHeapUsage')).embedderHeapUsedSize > 2e8) await menage();
    return o;
  },
  go = async m => {
    await menage();
    await ev(`(()=>{__g.soft=true;__g.go('${m}');__g.soft=true})()`);
  };

const visibles = () => ev(`[...document.querySelectorAll('[hidden]')].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.id).join()`);
assert.equal(await visibles(), '', 'éléments cachés qui restent à l’écran');
assert.equal(await ev('document.compatMode'), 'CSS1Compat');
await run(30);
await snap('01-menu');
// stand de tir : toutes les armes tirent et rechargent
await go('range');
const NA = await ev('__g.W.length-1');
for (let i = 0; i < NA; i++) {
  await run(90, `g.swap(${i})`);
  const a = await ev('__g.me.am[__g.me.wi].m');
  await snap(`02-arme${i + 1}`);
  await run(5, 'g.inp.fire=true;g.inp.q=.14');
  await run(20, 'g.inp.fire=false');
  assert.ok((await ev('__g.me.am[__g.me.wi].m')) < a, `arme ${i + 1} ne tire pas`);
  {
    await run(75, 'g.inp.ads=true');
    await snap(`03-visee${i + 1}`);
    await run(30, 'g.inp.ads=false');
  }
  await run(60, "g.press('recharge')");
  await snap(`04-recharge${i + 1}`);
  await run(360);
  assert.equal(
    await ev('__g.me.am[__g.me.wi].m'),
    await ev('__g.W[__g.me.wi].mag+(__g.W[__g.me.wi].nc?0:1)'),
    `arme ${i + 1} ne recharge pas`
  );
}
// gestes fluides : entre deux images, ni l'arme ni une main ne saute, quels que soient l'arme et le geste
const sauts = [];
for (let i = 0; i < NA; i++) {
  await menage();
  sauts.push(
    ...(await ev(`(()=>{const g=__g,m=g.me,o=[],i=${i};
 for(const v of ['vide','entamé','chargeur']){m.wi=i;m.rel=m.sw=g.gun.mc=0;m.am[i].m=v==='vide'?0:g.W[i].mag-1;m.am[i].r=99;for(let k=0;k<100;k++)g.step(1/120);
  const L=[g.MAIN.D,g.MAIN.G,g.W[i].g],pose=()=>L.map(q=>[q.position.clone(),q.quaternion.clone()]);let a=pose(),d=0,r=0,n=0,fin=0;
  if(v==='chargeur')g.gun.mc=2.1;else g.press('recharge');
  while(n++<900&&fin<40){g.step(1/120);if(!m.rel&&g.gun.mc<=0)fin++;const c=pose();c.forEach((q,j)=>{d=Math.max(d,q[0].distanceTo(a[j][0]));r=Math.max(r,q[1].angleTo(a[j][1]))});a=c}
  if(d>.035||r>.2||fin<40)o.push(g.W[i].name+', '+v+' : '+(d*100).toFixed(1)+' cm, '+(r*57.3).toFixed(0)+'°')}
 return o})()`))
  );
}
assert.deepEqual(sauts, [], 'geste saccadé');
// signature de chaque arme : montée, dérive, temps de retour, délai de visée
const sig = [];
for (let i = 0; i < NA; i++) {
  await go('range');
  await run(100, `g.swap(${i})`);
  sig.push(
    await ev(
      `(()=>{const g=__g,w=g.W[g.me.wi];let v=0,m=0,l=0,r=0;g.inp.ads=true;while(g.me.ads<1&&v<200){g.step(1/60);v++}for(let i=0;i<60;i++){if(i<(w.auto?45:1)){g.inp.fire=true;if(!i)g.inp.q=.14}else g.inp.fire=false;g.step(1/60);m=Math.max(m,g.gun.x.x);l=Math.max(l,Math.abs(g.gun.y.x))}while((Math.abs(g.gun.x.x)>.0035)&&r<200){g.step(1/60);r++}g.inp.ads=false;return {arme:w.name,'montée °':+(m*57.3).toFixed(1),'dérive °':+(l*57.3).toFixed(1),'visée ms':Math.round(v/.06)}})()`
    )
  );
}
console.table(sig);
assert.equal(new Set(sig.map(s => s['montée °'] + '/' + s['visée ms'])).size, NA, 'deux armes se ressemblent');
// tir réaliste : la rafale monte puis revient, le point visé tombe juste à la distance de réglage
await go('range');
await run(50);
await run(60, 'g.inp.ads=true');
await snap('09-visee-reel');
const rise = await ev(
  `(()=>{const g=__g;g.inp.fire=true;let m=0;const l=[];for(let i=0;i<60;i++){g.step(1/60);l.push(+(g.gun.x.x*57.3).toFixed(2));m=Math.max(m,g.gun.x.x)}g.draw();return {m:m*57.3,l:l.filter((_,i)=>i%6===0),p:g.me.pitch*57.3}})()`
);
console.log('recul en degrés', JSON.stringify(rise));
await snap('10-rafale');
assert.ok(rise.m > 0.8 && rise.m < 9, 'recul hors plage');
await run(60, 'g.inp.fire=false');
assert.ok(await ev('Math.abs(__g.gun.x.x)<.006'), 'arme pas revenue');
await run(80, "g.inp.ads=false;g.press('chargeur')");
await snap('11-chargeur');
await run(40, 'const b=g.blds[0];g.me.p.set(b.x,0,b.z);g.me.yaw=0;g.me.pitch=0');
await run(25, 'g.me.p.z-=2.2');
console.log('mur', await ev('__g.gun.col.toFixed(2)'), 'toit', await ev('__g.me.indoor.toFixed(2)'));
await snap('12-mur');
await go('range');
await run(50, 'g.me.p.z=83');
await run(70, "g.press('arme1');g.inp.ads=true");
const just = await ev(
  `(()=>{const g=__g,m=g.me,b=g.bots[3];let n=0;for(let i=0;i<16;i++){b.hp=1e4;g.gun.arm=1;const c=g.cam.position;m.yaw=Math.atan2(-(b.p.x-c.x),-(b.p.z-c.z));m.pitch=Math.atan2(b.p.y+1.2-c.y,Math.hypot(b.p.x-c.x,b.p.z-c.z));const h=b.hp;g.step(1/60);g.inp.fire=true;g.step(1/60);g.inp.fire=false;for(let k=0;k<50;k++)g.step(1/60);if(b.hp<h)n++}return n})()`
);
// parallaxe : un coup de souris sépare le cran du guidon, ça se recale tout seul, et le canon pointe toujours au même endroit
// (moyenne de six essais : le balancement de base dépend de l'instant)
const para = await ev(
  `(()=>{const g=__g,m=g.me,w=g.W[m.wi].g,P=new THREE.Vector3(),f=z=>{P.set(0,w.sy,z).applyMatrix4(w.matrixWorld);return P.x/-P.z},d=()=>{w.updateMatrixWorld(true);return Math.abs(f(0)-f(-.6))*738},N=6,o={pose:0,bouge:0,apres:0,loin:0};
 for(let k=0;k<N;k++){const c=k%2?-24:24;g.gun.po=0;for(let i=0;i<150;i++){g.gun.arm=1;g.step(1/60)}o.pose+=d()/N;for(let i=0;i<8;i++){g.look(c,0);g.step(1/60)}o.bouge+=d()/N;const x=g.oeil.x.x;w.updateMatrixWorld(true);const a=f(-60);w.position.x-=x;w.updateMatrixWorld(true);o.loin=Math.max(o.loin,Math.abs(a-f(-60))*738);w.position.x+=x;for(let i=0;i<150;i++){g.gun.arm=1;g.step(1/60)}o.apres+=d()/N}
 for(const k in o)o[k]=+o[k].toFixed(2);return o})()`
);
console.log('parallaxe (pixels)', JSON.stringify(para));
// un peu, mais pas plus : au-delà, elle agace
assert.ok(para.bouge > para.pose + 0.8 && para.bouge < 3.2 && para.apres < 2 && para.loin < 0.3, 'parallaxe fausse');
console.log('justesse à 47 m :', just, '/ 16');
assert.ok(just >= 10, 'la visée ne tombe pas juste');
// impacts : l'acier sonne, l'ennemi encaisse puis tombe, le mur cède
const aim = `const at=(x,y,z)=>{g.gun.po=0;g.gun.arm=1;const c=g.cam.position;m.yaw=Math.atan2(-(x-c.x),-(z-c.z));m.pitch=Math.atan2(y-c.y,Math.hypot(x-c.x,z-c.z))};const shot=n=>{g.step(1/60);g.inp.fire=true;g.step(1/60);g.inp.fire=false;for(let i=0;i<n;i++)g.step(1/60)}`;
await go('range');
await run(60, 'g.inp.ads=true');
await run(30);
assert.ok(
  await ev(`(()=>{const g=__g,m=g.me;${aim};const p=g.plates[2];at(p.x,p.y,p.z);shot(12);g.draw();return p.f>0||Math.abs(p.s.x)>.01})()`),
  'acier muet'
);
await snap('13-acier');
for (const [n, dy, nm] of [
  [0, 1.2, 'corps'],
  [0, 1.66, 'tete']
]) {
  await ev(
    `(()=>{const g=__g,m=g.me;${aim};const b=g.bots[${n}];g.runT=b;b.hp=30;b.b.rotation.set(0,0,0);at(b.p.x,b.p.y+${dy},b.p.z);shot(6);g.draw()})()`
  );
  await snap('14-' + nm + '-a');
  assert.ok(await ev('__g.runT.dead'), 'cible ' + nm + ' encore debout');
  await run(9);
  await snap('14-' + nm + '-b');
  await run(26);
  await snap('14-' + nm + '-c');
  await run(140);
}
// loot : départ sans arme, ramassage, soin, blindage
await go('loot');
await run(2);
assert.equal(await ev('__g.W[__g.me.wi].melee'), 1);
const st = await ev('({w:__g.items.filter(i=>i.k==="w").length,all:__g.items.length,b:__g.bots.filter(b=>!b.dead).length})');
console.log('butin', st);
assert.ok(st.w > 25);
assert.equal(st.b, 14);
// le halo de chaque arme au sol : un seul par objet visible, refait à chaque image, là où est l'objet
await run(260);
{
  const h =
    await ev(`(()=>{const g=__g,L=g.items.filter(i=>i.g.visible&&i.rar!==undefined&&(i.k==='w'||i.k==='x')),M=new THREE.Matrix4(),p=new THREE.Vector3();let n=0,loin=0;
g.scene.traverse(o=>{if(!o.isInstancedMesh||o.geometry.type!=='PlaneGeometry'||o.instanceMatrix.count!==200)return;for(let k=0;k<o.count;k++){n++;o.getMatrixAt(k,M);p.setFromMatrixPosition(M);if(!L.some(i=>Math.hypot(i.g.position.x-p.x,i.g.position.z-p.z)<.01))loin++}});return{n,objets:L.length,loin}})()`);
  console.log('halos', h);
  assert.equal(h.n, h.objets);
  assert.equal(h.loin, 0);
}
await run(
  3,
  'const m=g.me;g.safe=g.bots.map(b=>b.off);const ok=i=>{const o=new THREE.Vector3(i.x,i.y+1.6,i.z+1.6),d=new THREE.Vector3(0,-1.1,-1.6).normalize();return i.k==="w"&&!i.roof&&!g.blk[Math.floor(i.z+116.6)*230+Math.floor(i.x+115)]&&!g.castWorld(o,d,1.9)&&!g.items.some(q=>q!==i&&(q.k==="w"||q.k==="x")&&Math.hypot(q.x-i.x,q.z-i.z-1.6)<2.8)},i=g.items.find(i=>ok(i)&&i.i===0)||g.items.find(ok);m.p.set(i.x,i.y,i.z+1.6);m.yaw=0;m.pitch=-.35'
);
await run(1, 'g.me.hp=100');
await snap('04-butin');
await run(60, 'g.grab()');
assert.ok(await ev('__g.me.inv[0]>=0&&__g.me.wi===__g.me.inv[0]'), 'arme non prise');
await run(140, 'g.me.hp=40;g.me.med=1;g.heal()');
await snap('05-equipe');
assert.ok(await ev('__g.me.hp>=60||__g.me.lastHit<3'), 'soin sans effet');
// accessoires : au butin tout est nu, on ramasse, on monte, on range, on jette
{
  // tout de suite : on peut naître à côté d'un objet, qui se ramasse au premier pas
  const sac0 = await ev(`(()=>{const g=__g;g.soft=true;g.go('loot');g.soft=true;for(const b of g.bots)b.off=1;return g.me.sac.length})()`);
  await run(2);
  const nu = await ev(
    `(()=>{const g=__g,m=g.me;return{att:m.att.every(a=>!Object.keys(a).length),vis:g.W.every(w=>w.melee||!w.scope&&w.g.fer.visible),x:g.items.filter(i=>i.k==='x').length,eq:g.items.filter(i=>i.k==='w'&&Object.keys(i.att).length).length}})()`
  );
  console.log('butin', JSON.stringify(nu));
  assert.ok(nu.att && nu.vis && sac0 === 0 && nu.x > 25 && nu.eq > 2, 'armes pas nues');
  await run(
    40,
    `const m=g.me;for(const i of [...g.items]){i.x+=400}m.p.set(0,0,30);m.sac=[];m.inv=[0,-1];m.wi=0;m.am[0]={m:30,r:60};window.pose_=(id,o)=>g.addX(id,m.p.x-Math.sin(m.yaw)*.9,m.p.z-Math.cos(m.yaw)*.9,o)`
  );
  for (const id of ['x3', 'vert', 'lrouge', 'x6', 'sil', 'grand', 'bipied']) {
    await run(3, `pose_('${id}',{y:g.me.p.y})`);
    await run(3, "g.press('agit')");
  }
  const pris = await ev('JSON.stringify([__g.me.att[0],__g.me.sac.map(o=>o.id),__g.W[0].mag,__g.W[0].scope,__g.W[0].g.fer.visible])');
  console.log('ramassé', pris);
  assert.equal(pris, JSON.stringify([{vis: 'x3', poi: 'vert', las: 'lrouge', bou: 'sil', cha: 'grand'}, ['x6', 'bipied'], 45, 1, false]));
  // inventaire : Tab l'ouvre sans mettre en pause ; glisser, cliquer, jeter
  await pg.keyboard.press('Tab');
  await run(5);
  assert.equal(await ev('__g.sacO+__g.state'), 'trueplay', 'sac fermé');
  await snap('26-inventaire');
  const au = s =>
    pg.evaluate(s => {
      const r = document.querySelector(s).getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height / 2];
    }, s);
  const glisse = async (a, b) => {
    const p = await au(a),
      q = await au(b);
    await pg.mouse.move(...p);
    await pg.mouse.down();
    await pg.mouse.move(p[0] + 12, p[1] + 8);
    await pg.mouse.move(...q, {steps: 4});
    await pg.mouse.up();
  };
  const etat = () => ev('JSON.stringify([__g.me.att[0],__g.me.sac.map(o=>o.id+o.x+o.y).sort()])');
  await glisse('#sGrille [aria-label="Lunette ×6"]', '.em[data-i="0"][data-s="vis"]');
  assert.equal(
    await etat(),
    JSON.stringify([{vis: 'x6', poi: 'vert', las: 'lrouge', bou: 'sil', cha: 'grand'}, ['bipied20', 'x300']]),
    'échange de viseur'
  );
  await glisse('#sGrille [aria-label="Lunette ×3"]', '#sGrille .ca:nth-of-type(21)');
  console.log('rangé', await etat());
  await glisse('.em[data-s="las"] .obj', '#sSol');
  assert.ok(await ev("!__g.me.att[0].las&&__g.items.some(i=>i.k==='x'&&i.id==='lrouge')"), 'laser pas jeté');
  await run(30);
  const p = await au('#sSol [aria-label="Laser rouge"]');
  await pg.mouse.click(...p);
  assert.equal(await ev('__g.me.att[0].las'), 'lrouge', 'un clic monte');
  await pg.mouse.click(...(await au('.em[data-s="poi"] .obj')));
  assert.ok(await ev("!__g.me.att[0].poi&&__g.me.sac.some(o=>o.id==='vert')"), 'un clic démonte');
  await pg.keyboard.press('Tab');
  assert.equal(await ev('__g.sacO+__g.state'), 'falseplay');
  assert.equal(await visibles(), '', 'le sac reste à l’écran');
  // arme posée puis reprise : ses accessoires la suivent
  await pg.keyboard.press('Tab');
  await pg.mouse.click(...(await au('[data-poser="0"]')));
  await run(5);
  assert.ok(await ev("__g.me.inv[0]===-1&&__g.W[0].mag===30&&__g.items.some(i=>i.k==='w'&&i.i===0&&i.att.vis==='x6')"), 'arme pas posée');
  await pg.keyboard.press('Escape');
  await run(40, "const m=g.me,i=g.items.find(i=>i.k==='w'&&i.att.vis==='x6');m.yaw=Math.atan2(-(i.x-m.p.x),-(i.z-m.p.z))");
  await run(60, "g.press('agit')");
  assert.equal(await ev('__g.me.att[0].vis+__g.me.wi+__g.me.am[0].m'), 'x6030', 'arme reprise sans ses accessoires');
}
// sac ouvert et refermé coup sur coup : la souris rendue pour le sac ne met pas la partie en pause
{
  await ev("__g.go('loot')");
  for (let i = 0; i < 40 && !(await ev('!!document.pointerLockElement')); i++) {
    await pg.mouse.click(300, 200);
    await pg.waitForTimeout(150);
  }
  const prise = await ev('!!document.pointerLockElement');
  await ev(
    `(()=>{const t=()=>{for(const y of ['keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(y,{code:'Tab',key:'Tab',bubbles:true}))};t();t()})()`
  );
  await pg.waitForTimeout(600);
  console.log('sac coup sur coup : souris prise', prise, await ev('__g.state'));
  assert.equal(await ev('__g.sacO+__g.state'), 'falseplay', 'fausse pause en refermant le sac');
}
// effets : laser au jugé, poignée contre le recul, visée rapide, silencieux
{
  await go('range');
  const m =
    await ev(`(()=>{const g=__g,m=g.me,o={};const mes=at=>{g.monter(0,at);m.att[0]=at;m.wi=0;m.am[0]={m:30,r:90};g.inp.ads=false;const r={};for(let k=0;k<120;k++){m.sw=0;g.step(1/60)}
 const l=[];for(let k=0;k<600;k++){g.step(1/60);g.W[0].g.updateMatrixWorld(true);const d=g.ligne(g.W[0],0).d;l.push([Math.atan2(d.x,-d.z)+m.yaw,d.y-m.pitch])}const moy=j=>l.reduce((a,q)=>a+q[j],0)/l.length,a=moy(0),b=moy(1);r.juge=+(Math.sqrt(l.reduce((s,q)=>s+(q[0]-a)**2+(q[1]-b)**2,0)/l.length)*57.3).toFixed(2);
 let v=0;g.inp.ads=true;while(m.ads<1&&v<200){g.step(1/60);v++}r.vise=v;for(let k=0;k<60;k++)g.step(1/60);let h=0;for(let t=0;t<12;t++){m.am[0].m=30;m.tp=m.ty=m.pitch=0;let q=0;const z=g.gun.x.x;g.inp.fire=true;g.step(1/60);g.inp.fire=false;for(let k=0;k<70;k++){g.step(1/60);q=Math.max(q,g.gun.x.x-z)}h+=q/12}r.recul=+(h*57.3).toFixed(2);return r};
 o.nu=mes({});o.laser=mes({las:'lvert'});o.vert=mes({poi:'vert'});o.incl=mes({poi:'incl'});o.x6=mes({vis:'x6'});return o})()`);
  console.table(m);
  assert.ok(
    m.laser.juge < m.nu.juge * 0.65 && m.vert.recul < m.nu.recul * 0.9 && m.incl.vise < m.nu.vise && m.x6.vise > m.nu.vise,
    'effets des accessoires'
  );
}
// manette et stand de tir : la réserve donne tout
{
  await go('range');
  await run(20);
  await pg.keyboard.press('KeyI');
  assert.ok(await ev("document.querySelectorAll('#sSol .obj').length===Object.keys(__g.PIECES).length"), 'réserve incomplète');
  await snap('27-reserve');
  await pg.click('#sSol [aria-label="Lunette variable ×2 à ×5"]');
  assert.equal(await ev('__g.me.att[__g.me.wi].vis+__g.W[__g.me.wi].zoom'), 'vari2.2');
  await pg.keyboard.press('Escape');
  await run(2, "g.press('zoom')");
  assert.equal(await ev('__g.W[__g.me.wi].zoom'), 5);
  assert.equal(await ev('__g.state'), 'play');
}

// le sac à la manette : pavé tactile, croix, Croix pour monter, Rond pour refermer
{
  await ev(
    `(()=>{const B=Array.from({length:18},()=>({pressed:false,value:0}));window.P={connected:true,mapping:'standard',id:'DualSense Wireless Controller (054c 0ce6)',axes:[0,0,0,0],buttons:B};navigator.getGamepads=()=>[P];window.ap=(i,n=2)=>{P.buttons[i]={pressed:true,value:1};__g.pads(1/60);__g.step(1/60);P.buttons[i]={pressed:false,value:0};for(let k=0;k<n;k++){__g.pads(1/60);__g.step(1/60)}}})()`
  );
  await go('range');
  await run(5);
  await ev('ap(17)');
  assert.ok(await ev('__g.sacO'), 'pavé tactile');
  const f0 = await ev("document.activeElement.getAttribute('aria-label')");
  await ev('ap(15);ap(15);ap(13)');
  const f1 = await ev("document.activeElement.getAttribute('aria-label')");
  console.log('manette dans le sac :', f0, '→', f1);
  assert.notEqual(f0, f1);
  await ev(`document.querySelector('#sSol [aria-label="Poignée inclinée"]').focus();ap(0)`);
  assert.equal(await ev('__g.me.att[__g.me.wi].poi'), 'incl', 'Croix ne monte pas');
  await ev('ap(1)');
  assert.equal(await ev('__g.sacO+__g.state'), 'falseplay', 'Rond ne referme pas');
  await ev('navigator.getGamepads=()=>[];__g.pads(1/60)');
}
// manette simulée : menu, sticks, gâchettes, vibrations, aide à la visée
await ev(
  `(()=>{const B=Array.from({length:18},()=>({pressed:false,value:0}));window.P={connected:true,mapping:'standard',id:'DualSense Wireless Controller (054c 0ce6)',axes:[0,0,0,0],buttons:B,vibrationActuator:{n:0,playEffect(){this.n++;return Promise.resolve()}}};navigator.getGamepads=()=>[P];window.bt=(i,v)=>{P.buttons[i]={pressed:v>0,value:v}};window.pr=(n)=>{for(let i=0;i<n;i++){__g.pads(1/60);if(__g.state==='play')__g.step(1/60)}__g.draw()}})()`
);
await go('range');
await ev('pr(2)');
assert.ok(await ev("!document.getElementById('pads').hidden"));
const yaw = await ev('__g.me.yaw');
await ev('P.axes[2]=1;pr(30);P.axes[2]=0');
assert.ok((await ev('__g.me.yaw')) < yaw - 0.8, 'stick droit sans effet');
const z0 = await ev('__g.me.yaw=0,__g.me.p.z');
await ev('P.axes[1]=-1;bt(10,1);pr(2);bt(10,0);pr(40)');
assert.ok((await ev('__g.me.spr')) > 0.8, 'sprint L3 sans effet');
await ev('P.axes[1]=0;__g.me.p.z=83;__g.me.vel.set(0,0,0);__g.me.yaw=0;pr(40);bt(6,1);pr(40);bt(7,1);pr(20);bt(7,0);pr(5)');
assert.ok((await ev('__g.me.ads')) === 1);
assert.ok((await ev('__g.me.am[0].m')) < 30, 'R2 ne tire pas');
assert.ok((await ev('P.vibrationActuator.n')) > 2, 'pas de vibration');
await ev('bt(6,0);bt(2,1);pr(3);bt(2,0);pr(200)');
assert.equal(await ev('__g.me.am[0].m'), 31);
// ralentissement près d'une cible
const slowT = await ev(
  `(()=>{const m=__g.me,b=__g.bots[0];const f=a=>{m.vel.set(0,0,0);m.yaw=Math.atan2(-(b.p.x-m.p.x),-(b.p.z-m.p.z))+a;m.pitch=-.03;const y=m.yaw;pr(1);P.axes[2]=.5;const y1=m.yaw;__g.pads(1/60);P.axes[2]=0;return Math.abs(m.yaw-y1)};return [f(0),f(.6)]})()`
);
assert.ok(slowT[0] < slowT[1] * 0.9, 'aide à la visée sans effet ' + slowT);
// L3 retient le souffle en visée, même sans lunette
const br = await ev(
  `(()=>{const m=__g.me;m.wi=0;m.breath=1;m.rel=0;m.sw=0;m.vel.set(0,0,0);bt(6,1);pr(50);bt(10,1);pr(70);const a=m.breath,b=__g.gun.br;bt(10,0);bt(6,0);pr(40);return [a,b].map(v=>+v.toFixed(2))})()`
);
assert.ok(br[0] < 0.85 && br[1] < 0.4, 'L3 ne retient pas le souffle ' + br);
await ev('bt(9,1);pr(2);bt(9,0);pr(2)');
assert.equal(await ev('__g.state'), 'pause');
await snap('08-manette');
await ev('bt(0,1);pr(2);bt(0,0);pr(2)');
assert.equal(await ev('__g.state'), 'play', 'Croix ne reprend pas');
await ev('navigator.getGamepads=()=>[];pr(1)');
assert.equal(await ev('__g.state'), 'pause', 'débranchement sans pause');
// DualSense livrée dans l'ordre d'usine : Firefox en USB (croix en 6), en Bluetooth (croix en 4), autre ordre des axes (croix en 9)
for (const [croix, ry] of [
  [6, 3],
  [4, 3],
  [9, 5]
]) {
  await ev(
    `(()=>{const ax=Array(10).fill(0);ax[${croix}]=9/7;window.P={connected:true,index:0,mapping:'',id:'054c-0ce6-DualSense Wireless Controller',axes:ax,buttons:Array.from({length:14},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[P]})()`
  );
  await go('range');
  await ev('pr(2)');
  const attend = await ev("document.getElementById('padn').textContent");
  assert.match(attend, /appuyez sur un bouton/);
  assert.equal(await ev('__g.state'), 'play');
  await ev(`__g.me.yaw=0;__g.me.pitch=0;P.axes[2]=1;pr(10);P.axes[2]=0;P.axes[${ry}]=-1;pr(10);P.axes[${ry}]=0;pr(1)`);
  assert.ok((await ev('__g.me.yaw')) < -0.1 && (await ev('__g.me.pitch')) > 0.1, 'stick droit mal rangé, croix en ' + croix);
  await ev('bt(7,1);pr(20);bt(7,0);pr(5)');
  assert.ok((await ev('__g.me.am[__g.me.wi].m')) < 30, 'R2 ne tire pas, ordre d’usine');
  const mode = await ev('__g.me.wi');
  await ev('bt(3,1);pr(2);bt(3,0);pr(60)');
  assert.notEqual(await ev('__g.me.wi'), mode, 'Triangle ne change pas d’arme, ordre d’usine');
  await ev(`P.axes[${croix}]=1/7;pr(1);P.axes[${croix}]=9/7;pr(1)`);
  assert.match(await ev("document.getElementById('padn').textContent"), /prête. Dernier bouton : Bas/);
  await ev('navigator.getGamepads=()=>[];pr(1)');
}
await go('loot');
await run(30);
// tir : groupement à 47 m, tir posé contre rafale contre tir en marchant (écart moyen en cm)
await go('range');
await run(80);
const grp =
  await ev(`(()=>{const g=__g,m=g.me,o={};const dir=()=>{const v=new THREE.Vector3(),b=g.bul[g.bul.length-1];return b?b.v.clone().normalize():null};
 const serie=(n,wait,move)=>{const P=[];g.inp.ads=true;m.p.set(86,g.H(86,83),83);m.am[0]={m:30,r:900};m.yaw=0;m.pitch=0;for(let i=0;i<170;i++)g.step(1/60);for(let k=0;k<n;k++){g.gun.arm=1;if(wait||move){m.yaw=0;m.pitch=0;m.p.x=86}if(move)g.key.gauche=1;const N=wait||(move?40:0);for(let i=0;i<N;i++)g.step(1/60);const a=m.am[0].m;let c=0;g.inp.fire=true;while(m.am[0].m===a&&c++<30)g.step(1/60);if(wait||move)g.inp.fire=false;const d=dir();if(d)P.push([Math.atan2(d.x,-d.z)*4700,Math.asin(d.y)*4700])}g.inp.fire=false;g.key.gauche=0;const X=P.reduce((a,p)=>a+p[0],0)/P.length,Y=P.reduce((a,p)=>a+p[1],0)/P.length;for(let i=0;i<80;i++)g.step(1/60);return Math.round(P.reduce((a,p)=>a+Math.hypot(p[0]-X,p[1]-Y),0)/P.length)};
 o.pose=serie(12,130,0);o.rafale=serie(14,0,0);o.marche=serie(12,0,1);g.inp.ads=false;return o})()`);
console.log('groupement à 47 m, en cm', JSON.stringify(grp));
assert.ok(grp.pose < 32 && grp.rafale > grp.pose * 2 && grp.marche > grp.pose * 1.5);
// balancement du viseur juste après l'épaulé, puis une fois posé (amplitude en degrés)
const bal = await ev(
  `(()=>{const g=__g,m=g.me,o=[0,0];g.key.gauche=0;m.am[0]={m:30,r:90};for(let k=0;k<12;k++){g.inp.ads=false;for(let i=0;i<70;i++)g.step(1/60);g.inp.ads=true;let a=0;while(m.ads<1&&a++<90)g.step(1/60);for(let i=0;i<150;i++){g.step(1/60);const h=Math.hypot(g.gun.sx,g.gun.sy)*57.3;if(i<15)o[0]+=h/180;if(i>129)o[1]+=h/240}}g.inp.ads=false;return o.map(v=>+v.toFixed(2))})()`
);
console.log('balancement en degrés, au début puis posé', bal);
assert.ok(bal[1] < 0.16 && bal[0] > bal[1] * 5);
// stabilisation : le viseur part très instable et se pose en deux secondes environ
await go('range');
await run(80);
const stab = await ev(
  `(()=>{const g=__g,m=g.me,M=[0,0,0,0,0,0];for(let e=0;e<24;e++){g.inp.ads=false;for(let i=0;i<40+e*7;i++)g.step(1/60);g.gun.arm=1;g.inp.ads=true;while(m.ads<1)g.step(1/60);for(let i=0;i<180;i++){g.step(1/60);M[i/30|0]+=Math.hypot(g.gun.sx,g.gun.sy)*4700/30/24}}g.inp.ads=false;return M.map(v=>Math.round(v))})()`
);
console.log('écart du viseur à 47 m, en cm, par demi-seconde', JSON.stringify(stab));
assert.ok(stab[0] > stab[4] * 4 && stab[4] < 25);
// duels simulés : viser doit rapporter plus que vider le chargeur, sauf à bout portant
// (sur 300 duels : posé 69 % à 40 % de balles au but, rafale 57 % à 9 %)
await go('range');
await run(30);
const duel = o => ev(`(${DUEL})(${JSON.stringify({arme: 0, n: 40, v: 2.7, y: 1.18, tol: 0.22, max: 6, attente: 0.5, ...o})})`);
const du = {pres: await duel({d: 7, pose: 0}), pose20: await duel({d: 20, pose: 1, n: 80}), rafale20: await duel({d: 20, pose: 0, n: 80})};
console.log('duels MR-7', JSON.stringify(du));
assert.ok(
  du.pres.tue >= 60 &&
    du.pose20.tue >= 40 &&
    du.rafale20.tue < du.pose20.tue + 12 &&
    du.rafale20.tue <= 75 &&
    du.pose20.precision > du.rafale20.precision * 3
);
// viser trop longtemps fatigue les bras
// moyenne de cinq essais : le balancement dépend de l'instant où l'on regarde
const fat = await ev(
  `(()=>{const g=__g,m=g.me,o=[0,0,0];m.wi=0;m.vel.set(0,0,0);const M=n=>{let a=0;for(let i=0;i<n;i++){g.step(1/60);a+=Math.hypot(g.gun.sx,g.gun.sy)*57.3/n}return a};for(let k=0;k<5;k++){g.gun.arm=1;g.inp.ads=true;M(130);o[0]+=M(60)/5;M(330);o[1]+=M(60)/5;g.inp.ads=false;for(let i=0;i<200+k*23;i++)g.step(1/60);o[2]+=g.gun.arm/5}return o.map(v=>+v.toFixed(2))})()`
);
console.log('balancement reposé, fatigué, bras après repos', fat);
assert.ok(fat[1] > fat[0] * 1.5 && fat[2] > 0.9);
// tomber en visant : ni la lunette ni son grossissement ne restent à l'écran, et on revient l'arme basse
await go('range');
const tombe = JSON.parse(
  await ev(`(()=>{const g=__g,m=g.me,l=[],f=(n)=>{for(let k=0;k<n;k++)g.step(1/60)},
    vu=()=>[g.lun.al>.5,Math.round(g.cam.fov),!document.getElementById('cross').hidden];
    const lunettes=g.W.map((w,i)=>i).filter(i=>g.W[i].scope);
    for(const i of [0,lunettes[0]]){m.wi=i;m.sw=0;m.rel=0;m.dead=false;m.hp=100;g.inp.ads=true;f(90);const a=vu();
      g.hurt(m,5000,m,m.p,false,'',null,0);f(20);const b=vu();f(300);l.push([a,b,m.dead,m.ads,vu()])}
    return JSON.stringify([g.cfg.fov,l])})()`)
);
console.log('tomber en visant', JSON.stringify(tombe));
for (const [avant, apres, mort, ads, retour] of tombe[1]) {
  assert.ok(avant[1] < tombe[0] - 5, 'il ne visait pas : ' + avant);
  assert.ok(!apres[0] && !apres[2] && apres[1] >= tombe[0] - 2, 'mort, on reste l’œil au viseur : ' + apres);
  assert.deepEqual([mort, ads, retour[0]], [false, 0, false]);
}
assert.ok(tombe[1][1][0][0], 'la lunette ne s’affichait pas');
// la lunette : seul son verre grossit, et la balle part au milieu de son image
await go('range');
const verre = JSON.parse(
  await ev(`(()=>{const g=__g,m=g.me,i=1,w=g.W[i];g.monter(i,{vis:'x6'});m.wi=i;m.sw=0;m.rel=0;m.yaw=0;m.pitch=0;g.inp.ads=true;
    for(let k=0;k<160;k++)g.step(1/60);g.draw();
    const q=new THREE.Vector3().copy(w.ocu).applyMatrix4(w.g.matrixWorld).project(g.vc),n=g.bul.length,c=g.cam.rotation;
    const avant=[c.x,c.y,c.z,g.cam.aspect];g.draw();const apres=[c.x,c.y,c.z,g.cam.aspect],a=g.axeLunette(new THREE.Vector3()).transformDirection(g.cam.matrixWorld);
    g.inp.q=.1;g.step(1/240);const b=g.bul[g.bul.length-1],o=g.cam.position,but=o.clone().addScaledVector(a,100),d=(b.v||b.d).clone().normalize(),p=b.p.clone().addScaledVector(d,but.clone().sub(b.p).dot(d));
    return JSON.stringify({fov:Math.round(g.cam.fov),zoom:g.lun.zoom,verre:[q.x,q.y].map(v=>+v.toFixed(2)),pareil:avant.every((v,k)=>Math.abs(v-apres[k])<1e-6),ecart:+p.distanceTo(but).toFixed(2),image:g.lun.im.width})})()`)
);
console.log('lunette', JSON.stringify(verre));
assert.ok(verre.fov > 65 && verre.zoom === 6 && verre.pareil && verre.image >= 192, 'la vue autour doit rester large');
assert.ok(Math.abs(verre.verre[0]) < 0.2 && Math.abs(verre.verre[1]) < 0.2, 'le verre n’est pas devant l’œil');
assert.ok(verre.ecart < 0.6, 'la balle ne part pas où l’on vise dans le verre');

// ralenti au kill : le temps chute puis revient, sans toucher à la visée ni rester bloqué
await go('loot');
await run(20);
const ral = await ev(`(()=>{const g=__g,m=g.me,out={};for(const w of g.bots){w.off=1}
 const essai=(nom,dx,dz,tete,seul)=>{const vivants=g.bots.filter(b=>!b.dead),b=vivants[0];if(seul)for(const q of vivants)if(q!==b)q.dead=true;b.off=0;b.think=()=>{};m.hp=100;m.p.set(0,g.H(0,30),30);m.yaw=0;m.vel.set(0,0,0);for(let i=0;i<200;i++){m.hp=100;g.zone.r=400;g.slowTick(1/60);g.step(1/60)}
  b.p.set(dx,g.H(dx,30+dz),30+dz);const f0=g.cam.fov;m.shots++;g.hurt(b,999,m,m.p.clone(),tete,'MR-7',new THREE.Vector3(0,0,-4),15);let reel=0,jeu=0,bas=1,fov=f0,n=0;const v0=m.yaw;while(n<60*6){const q=g.slowTick(1/60);n++;bas=Math.min(bas,g.slo.f);m.hp=100;if(g.state!=='play')break;g.step(q);fov=Math.min(fov,g.cam.fov);if(!g.slo.T)break;reel+=1/60;jeu+=q}
  delete b.think;out[nom]={reel:+reel.toFixed(2),jeu:+jeu.toFixed(2),bas:+bas.toFixed(2),zoom:+(fov/f0).toFixed(2),fin:[g.slo.a,g.slo.f,g.A.vit].join()}};
 essai('corps',0,-15,false,false);essai('tete',0,-15,true,false);essai('dos',0,14,false,false);essai('dernier',0,-15,false,true);return out})()`);
console.log('ralenti', JSON.stringify(ral));
assert.ok(
  ral.corps.reel > 1.1 &&
    ral.corps.reel < 1.4 &&
    ral.corps.bas < 0.35 &&
    ral.tete.jeu > 0.35 &&
    ral.corps.zoom < 0.93 &&
    ral.tete.reel > ral.corps.reel &&
    ral.dernier.reel > 2.6 &&
    ral.dos.reel < 0.5
);
for (const k in ral) assert.equal(ral[k].fin, '0,1,1', 'ralenti bloqué : ' + k);
// soldats : un corps entier, à la bonne taille
const taille = await ev(
  `(()=>{const o=[];__g.bots[0].mdl.traverse(q=>{if(q.isSkinnedMesh)o.push(q)});const g=o[0].geometry;g.computeBoundingBox();const b=g.boundingBox;return[o.length,...['x','y','z'].map(k=>+(b.max[k]-b.min[k]).toFixed(2))]})()`
);
console.log('soldat : maillages, largeur, épaisseur, hauteur', taille);
assert.ok(taille[0] === 1 && taille.slice(1).every(v => v > 0.2 && v < 2.2) && Math.max(...taille) > 1.5, 'corps de soldat abîmé');
// budget : une image ne doit jamais demander trop de travail à la carte graphique
const budget = await pg.evaluate(() => {
  const g = __g,
    R = g.ren,
    o = {};
  g.go('loot');
  g.soft = true;
  R.info.autoReset = false;
  for (const [nom, x, z, y] of [
    ['place', 3, 17, 0.35],
    ['champ', -44, 52, 1.25],
    ['lac', -30, 84, 2.2],
    ['ferme', 40, -40, -0.9]
  ]) {
    g.me.p.set(x, g.H(x, z), z);
    g.me.yaw = y;
    for (let i = 0; i < 4; i++) {
      g.me.hp = 100;
      g.step(1 / 60);
    }
    R.info.reset();
    for (let i = 0; i < 2; i++) g.draw();
    o[nom] = [Math.round(R.info.render.calls / 2), Math.round(R.info.render.triangles / 2000)];
  }
  R.info.autoReset = true;
  return o;
});
console.log('objets et milliers de triangles par image', JSON.stringify(budget));
for (const k in budget) assert.ok(budget[k][0] < 700 && budget[k][1] < 1500, 'image trop lourde : ' + k);
// la nuit : même village, plus sombre, avec ses lampes ; le lendemain, tout redevient comme avant
const nuit = await pg.evaluate(() => {
  const g = __g,
    R = g.ren,
    gl = R.getContext(),
    P = new Uint8Array(4 * 64 * 64),
    o = {},
    // couleur moyenne du bas de l'image, puis nombre d'objets
    voir = (x, z, y) => {
      g.me.p.set(x, g.H(x, z), z);
      g.me.vel.set(0, 0, 0);
      g.me.yaw = y;
      g.me.pitch = 0;
      for (let i = 0; i < 4; i++) {
        g.me.hp = 100;
        g.step(1 / 60);
      }
      g.draw();
      R.info.autoReset = false;
      R.info.reset();
      g.draw();
      const n = R.info.render.calls;
      R.info.autoReset = true;
      gl.readPixels(
        Math.floor(gl.drawingBufferWidth * 0.2),
        Math.floor(gl.drawingBufferHeight * 0.42),
        64,
        64,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        P
      );
      const c = [0, 0, 0];
      for (let i = 0; i < P.length; i++) if (i % 4 < 3) c[i % 4] += P[i] / 4096;
      return [...c.map(Math.round), n];
    },
    partie = n => {
      g.cfg.nuit = n;
      g.go('loot');
      g.soft = true;
      for (const b of g.bots) b.off = 1;
    };
  partie(0);
  o.jour = voir(3, -8, 0.7);
  partie(1);
  o.nuit = voir(3, -8, 0.7);
  o.on = g.nuit_.on;
  o.lampes = g.FEUX.length;
  // sous un réverbère, au milieu du blé
  const p = (x, z) => g.clarte({x, y: g.H(x, z), z});
  o.clarte = [p(4.6, 9.8), p(-50, 40)];
  g.go('range');
  g.soft = true;
  o.stand = g.nuit_.on;
  partie(0);
  o.apres = voir(3, -8, 0.7);
  return o;
});
console.log('la nuit', JSON.stringify(nuit));
{
  const l = c => c[0] + c[1] + c[2];
  assert.ok(nuit.on && !nuit.stand && nuit.lampes > 80, 'la nuit ne tombe pas au village');
  assert.ok(l(nuit.nuit) < l(nuit.jour) * 0.7 && l(nuit.nuit) > 40, 'nuit trop claire, ou noire');
  assert.ok(nuit.clarte[0] > 0.5 && nuit.clarte[1] < 0.05, 'lampes mal placées');
  assert.ok(nuit.nuit[3] < 700, 'image de nuit trop lourde');
  assert.ok(Math.abs(l(nuit.apres) - l(nuit.jour)) < 12, 'le jour ne revient pas comme avant');
}
// la carte est la même à chaque chargement : indispensable pour jouer un jour à plusieurs
const empreinte = p =>
  p.evaluate(() => {
    let s = 0;
    for (const m of [__g.MA, __g.MC])
      for (const b of m.bx)
        // les portes bougent pendant la partie
        if (!b.porte) for (const v of [b.x, b.y, b.z, b.hx, b.hy, b.hz, b.yaw]) s = (s * 31 + Math.round(v * 100)) % 1000000007;
    return s;
  });
{
  const p2 = await b.newPage();
  p2.setDefaultTimeout(180000);
  await p2.route('**/*', servir);
  await p2.addInitScript('window.requestAnimationFrame=()=>1');
  // au passage : de vieux réglages abîmés ne doivent pas gêner le démarrage
  await p2.addInitScript(`try{localStorage.setItem('ldr','{"sty":2,"q":"haut","fov":9000,"sens":null}')}catch(e){}`);
  await p2.goto('http://jeu.test/', {waitUntil: 'domcontentloaded'});
  await p2.waitForFunction('window.__g&&window.__g.SV');
  assert.equal(await empreinte(p2), await empreinte(pg), 'la carte change d’un chargement à l’autre');
  assert.deepEqual(await p2.evaluate(() => [__g.cfg.q, __g.cfg.fov, __g.cfg.sens, 'sty' in __g.cfg]), [1, 78, 1, false]);
  await p2.close();
}
// image du village : ni noire, ni brûlée
await go('loot');
await run(10, 'const m=g.me;m.p.set(2,g.H(2,17),17);m.yaw=.35;m.pitch=0');
const clair = await pg.evaluate(() => {
  const c = document.createElement('canvas'),
    x = c.getContext('2d', {willReadFrequently: true});
  c.width = 64;
  c.height = 36;
  __g.draw();
  x.drawImage(__g.ren.domElement, 0, 0, 64, 36);
  const d = x.getImageData(0, 0, 64, 36).data;
  let v = 0;
  for (let i = 0; i < d.length; i += 4) v += (d[i] + d[i + 1] + d[i + 2]) / 3;
  return Math.round(v / (d.length / 4));
});
console.log('luminosité moyenne', clair);
assert.ok(clair > 60 && clair < 215, 'image trop sombre ou trop claire');
// se pencher : à droite, à gauche, par-dessus un muret, et rien en terrain dégagé
await go('loot');
const pen =
  await ev(`(()=>{const g=__g,m=g.me,L=g.lean,V3=THREE.Vector3,out={d:0,g:0,ko:[],n:0};for(const w of g.bots){w.dead=true;w.off=1}g.bots[0].dead=false;m.inv[0]=0;m.wi=0;m.am[0]={m:30,r:90};
 const st=n=>{for(let i=0;i<n;i++){m.hp=100;g.zone.r=400;m.vel.set(0,0,0);g.step(1/60)}};
 // au coin d'une maison, face au mur : on se penche du côté dégagé
 for(const t of g.MC.blds)for(const [F,G] of [[new V3(0,0,1),new V3(1,0,0)],[new V3(1,0,0),new V3(0,0,1)]])for(const e of [1,-1])for(const c of [1,-1]){
    const a=Math.abs(G.x)?t.nx:t.nz,l=Math.abs(F.x)?t.nx:t.nz,f=F.clone().multiplyScalar(-e),lat=G.clone().multiplyScalar(c),p=new V3(t.x,0,t.z).addScaledVector(F,e*(l+1)).addScaledVector(G,c*(a-.3));p.y=g.H(p.x,p.z);
    const o=p.clone();o.y+=1.68;if(g.MC.dep(p.x,p.z)||!g.castWorld(o,f,1.9)||g.castWorld(o,lat,1.2)||g.castWorld(o.clone().addScaledVector(lat,.45),f,4)||!g.castWorld(o.clone().addScaledVector(lat,-.8),f,1.9))continue;
    g.inp.ads=false;m.cr=false;m.p.copy(p);m.yaw=Math.atan2(-f.x,-f.z);m.pitch=0;st(20);if(Math.hypot(m.p.x-p.x,m.p.z-p.z)>.1)continue;if(Math.abs(L.x)>.02)out.ko.push('penché sans viser');
    // droite du joueur : (cos yaw, -sin yaw)
    const s=Math.sign(lat.x*Math.cos(m.yaw)-lat.z*Math.sin(m.yaw));g.inp.ads=true;st(60);out.n++;const k=g.cam.position,ok=L.x*s>.15&&!g.castWorld(k.clone(),f,3)&&m.ads>.9;if(!ok)out.ko.push([p.x|0,p.z|0,s,L.x.toFixed(2),m.ads.toFixed(2)]);else{out[s>0?'d':'g']++;out.v=[p.clone(),f.clone(),m.yaw]}}
 g.inp.ads=false;st(30);if(Math.abs(L.x)>.03)out.ko.push('ne revient pas');m.p.set(0,g.H(0,30),30);m.yaw=0;g.inp.ads=true;st(40);if(Math.abs(L.x)+L.y>.03)out.ko.push('penché en terrain dégagé');
 // accroupi derrière un muret un peu haut pour soi (on en rehausse un de 40 cm) : on se redresse juste assez
 for(const k of g.MC.bx){const h=k.y+k.hy-g.H(k.x,k.z)+.4;const lg=k.hx>k.hz,ep=(lg?k.hz:k.hx)+.7;if(!k.on||k.ghost||k.bld||Math.max(k.hx,k.hz)<.8||h<1.2||h>1.65||k.y-k.hy>g.H(k.x,k.z)+.5)continue;const nx=lg?k.s:k.c,nz=lg?k.c:-k.s,X=k.x+nx*ep,Z=k.z+nz*ep;k.y+=.2;k.hy+=.2;m.p.set(X,g.H(X,Z),Z);m.yaw=Math.atan2(nx,nz);m.pitch=0;m.cr=true;g.inp.ads=true;st(70);const bon=Math.hypot(m.p.x-X,m.p.z-Z)<.1&&L.y>.12;if(bon)out.muret=+L.y.toFixed(2);k.y-=.2;k.hy-=.2;if(bon)break}
 // penché, on peut être touché à la tête
 const [p,f,y]=out.v;m.cr=false;m.p.copy(p);m.yaw=y;st(70);const c=g.cam.position,b=g.bots[0],o=c.clone().addScaledVector(f,2);m.ar=0;b.dead=false;g.bullet(b,new V3(o.x,c.y-.05,o.z),f.clone().negate(),560,20,o,null);for(let i=0;i<6;i++)g.step(1/60);out.touche=m.hp<100;m.hp=100;b.off=1;st(50);g.draw();delete out.v;return out})()`);
console.log('pencher', JSON.stringify(pen));
await snap('15-penche');
await ev('__g.inp.ads=false;__g.me.cr=false');
assert.ok(pen.d > 2 && pen.g > 2 && !pen.ko.length && pen.muret > 0.15 && pen.touche);
// un ennemi pris pour cible se décale au lieu de rester sonné (moyenne de dix essais : le hasard choisit le côté et la durée)
await go('loot');
await run(5);
const esq = await ev(
  `(()=>{const g=__g,m=g.me,b=g.bots[4],o=[0,0];for(const q of g.bots)if(q!==b){q.dead=true;q.off=1}g.bots[0].dead=false;b.arm(0);for(let k=0;k<10;k++){m.p.set(0,0,30);b.p.set(0,0,16);b.v.set(0,0,0);b.ev=0;b.yaw=Math.PI;b.hp=1e4;for(let i=0;i<40;i++){m.hp=100;g.step(1/60)}const x=b.p.x;g.hurt(b,30,m,m.p,false,'x',new THREE.Vector3(0,0,-4),14);let v=0,e=0;for(let i=0;i<60;i++){m.hp=100;g.step(1/60);v=Math.max(v,Math.hypot(b.v.x,b.v.z));e=Math.max(e,Math.abs(b.p.x-x))}o[0]+=v/10;o[1]+=e/10}return o.map(v=>+v.toFixed(1))})()`
);
console.log('esquive : vitesse, écart', esq);
assert.ok(esq[0] > 2.6 && esq[1] > 0.6);
// village : portes, étages, tours, souterrain, lac
await go('loot');
const vil =
  await ev(`(()=>{const g=__g,m=g.me,B=g.MC,N=230,b=g.blk,seen=new Uint8Array(N*N),q=[(-5+115)*N+115],bad=[];seen[q[0]]=1;while(q.length){const c=q.pop();for(const d of [1,-1,N,-N]){const e=c+d;if(e>=0&&e<N*N&&!b[e]&&!seen[e]){seen[e]=1;q.push(e)}}}
 for(const t of B.blds){let n=0,r=0;for(let x=t.x-t.nx+1;x<t.x+t.nx-1;x++)for(let z=t.z-t.nz+1;z<t.z+t.nz-1;z++){const c=(z+115|0)*N+(x+115|0);if(!b[c]){n++;r+=seen[c]}}if(r<n*.75)bad.push(['porte',t.x|0,t.z|0,n,r])}
 let fr=0,ok=0;for(let j=8;j<222;j++)for(let i=8;i<222;i++)if(!b[j*N+i]){fr++;ok+=seen[j*N+i]}if(ok<fr*.97)bad.push(['zones isolées',fr,ok]);
 for(const w of g.bots){w.dead=true;w.off=1}g.bots[0].dead=false;
 const go=(x,z,n=420)=>{for(let i=0;i<n;i++){const dx=x-m.p.x,dz=z-m.p.z;if(Math.hypot(dx,dz)<.25)return true;m.yaw=Math.atan2(-dx,-dz);g.key.avance=1;m.hp=100;g.zone.r=400;g.step(1/60)}return false},at=()=>m.p.toArray().map(v=>v.toFixed(1)).join();
 for(const p of g.portes)g.actionner(p,true);for(let i=0;i<40;i++)g.step(1/60);
 for(const t of B.blds){if(!t.esc)continue;const [p0]=t.esc[0];m.p.set(p0[0],.1,p0[1]);m.vel.set(0,0,0);for(const [f,e] of t.esc.entries()){if(!go(...e[1])||Math.abs(m.p.y-3.2-f*3)>.3||f<t.esc.length-1&&!(go(...e[2])&&go(...e[3])&&go(...e[0]))){bad.push(['escalier',t.x|0,t.z|0,f,at()]);break}}}
 for(const t of B.tours){const [d]=t.pts,l=[...t.pts.slice(1),...[...t.pts].reverse().slice(1)];m.p.set(t.x+d[0],t.y+d[1]+.1,t.z+d[2]);m.vel.set(0,0,0);for(const [k,e] of l.entries())if(!go(t.x+e[0],t.z+e[2],240)||Math.abs(m.p.y-t.y-e[1])>.42){bad.push(['tour',t.x,k,l.length,at(),e.map(v=>v.toFixed(1)).join()]);break}}
 m.p.set(-14.75,.1,-13.6);m.vel.set(0,0,0);const pts=[[-23,-14],[-23,9],[-23,17.5],[-29.5,17.5],[-29.5,38],[-29.5,50]];for(const [i,p] of pts.entries()){if(!go(...p)){bad.push(['souterrain',i,at()]);break}if(i===1&&m.p.y>-2.7)bad.push(['pas sous terre',at()])}if(Math.abs(m.p.y)>.4)bad.push(['sortie souterrain',at()]);
 m.p.set(-23,.3,3);m.vel.set(0,0,0);g.key.avance=0;for(let i=0;i<40;i++)g.step(1/60);if(m.p.y<-.4)bad.push(['le sol du dessus cède',at()]);
 g.key.avance=0;return bad})()`);
console.log('village, problèmes :', JSON.stringify(vil));
assert.equal(vil.length, 0);
// escaliers des maisons : montés et descendus en courant, on garde les pieds au sol et le regard ne saute pas
{
  const r =
    await ev(`(()=>{const g=__g,m=g.me,b=g.blds.find(b=>b.nom==='gendarmerie'),o={t:0,air:0,saut:0};let ly=null,lv=0;m.p.set(b.esc[0][0][0],.1,b.esc[0][0][1]);m.vel.set(0,0,0);
 const go=([x,z])=>{for(let i=0;i<400;i++){const dx=x-m.p.x,dz=z-m.p.z;if(Math.hypot(dx,dz)<.3)return true;m.yaw=Math.atan2(-dx,-dz);m.pitch=0;g.key.avance=g.key.sprint=1;m.hp=100;g.zone.r=400;g.step(1/60);o.t++;o.air+=!m.ground;const y=g.cam.position.y;if(ly!==null){o.saut=Math.max(o.saut,Math.abs(y-ly-lv));lv=y-ly}ly=y}return false};
 const E=b.esc;o.haut=[E[0][1],E[0][2],E[0][3],E[1][0],E[1][1]].every(go);o.y=m.p.y;o.bas=[E[1][0],E[0][3],E[0][2],E[0][1],E[0][0]].every(go);g.key.avance=g.key.sprint=0;return o})()`);
  console.log('escaliers de la gendarmerie', JSON.stringify(r));
  assert.ok(r.haut && r.bas && r.y > 6 && r.air / r.t < 0.08 && r.saut < 0.1, 'escaliers pénibles');
}
// maisons : entrées, fenêtres et escaliers dégagés, meubles bien rangés
{
  const l = await pg.evaluate(plans);
  console.log('plans des maisons, problèmes :', l.length, process.env.TOUT ? l.join('\n') : l.slice(0, 8));
  assert.equal(l.length, 0);
}
// à pied, par chaque porte d'entrée : on entre d'une traite, sans rien accrocher
{
  const l = await ev(`(()=>{const g=__g,m=g.me,ko=[];for(const p of g.portes)g.actionner(p,true);for(let i=0;i<40;i++)g.step(1/60);
 for(const p of g.portes){if(p.v.length<2)continue;const X=p.x+p.nx*1.5,Z=p.z+p.nz*1.5;m.p.set(p.x-p.nx*1.5,.15,p.z-p.nz*1.5);m.vel.set(0,0,0);m.vy=0;let i=0;for(;i<75;i++){const dx=X-m.p.x,dz=Z-m.p.z;if(Math.hypot(dx,dz)<.3)break;m.yaw=Math.atan2(-dx,-dz);g.key.avance=1;m.hp=100;m.dead=false;g.zone.r=400;g.step(1/60)}if(i>74)ko.push([p.b.nom||'?',p.x.toFixed(1),p.z.toFixed(1)].join(' '))}
 g.key.avance=0;return ko})()`);
  assert.deepEqual(l, [], 'entrées où l’on accroche');
}
// souterrain : du sol partout, et rien qui oblige la carte graphique à refaire ses programmes en descendant (le jeu se figeait)
{
  const r =
    await ev(`(()=>{const g=__g,m=g.me,o={vide:[]},R=new THREE.Raycaster(),l=[];g.MC.g.traverse(e=>{if(e.isMesh&&!e.isInstancedMesh)l.push(e)});
 for(const [x,z] of [[-23,-14],[-24,-11],[-23,-3],[-22,2],[-26,9],[-21,9],[-23,15],[-26,17.5],[-30.5,18],[-29.5,24],[-28.5,33],[-29.5,41]]){R.set(new THREE.Vector3(x,-1.5,z),new THREE.Vector3(0,-1,0));const h=R.intersectObjects(l,false)[0];R.set(new THREE.Vector3(x,-1.5,z),new THREE.Vector3(0,1,0));const k=R.intersectObjects(l,false)[0];if(!h||Math.abs(h.distance-1.5)>.05||!k||k.distance>1.3)o.vide.push([x,z])}
 const vue=(x,z,a)=>{m.p.set(x,g.H(x,z),z);m.vel.set(0,0,0);for(let i=0;i<4;i++){m.yaw=a;m.pitch=0;m.hp=100;m.dead=false;g.zone.r=400;g.step(1/60)}g.draw();return g.ren.info.programs.length};
 vue(-12,-12.5,1.6);o.avant=vue(-15,-14,1.57);o.apres=[[-19,-14,1.57],[-23,-8,3.14],[-23,9,3.14],[-29.5,24,3.14],[-29.5,44,3.14]].map(p=>vue(...p));return o})()`);
  console.log('souterrain', JSON.stringify(r));
  assert.deepEqual(r.vide, [], 'on voit à travers le sol ou le plafond');
  assert.ok(Math.max(...r.apres) - r.avant < 8, 'le souterrain fait refaire ses programmes à la carte graphique');
}
// portes : fermée, elle arrête le joueur et le regard ; on l'ouvre, on passe, on la referme ; on ne ferme pas sur quelqu'un ;
// les bots les ouvrent, une explosion les emporte, et tout revient en place à la partie suivante
{
  const r =
    await ev(`(()=>{const g=__g,m=g.me,V3=THREE.Vector3,o={};g.go('loot');g.soft=true;for(const b of g.bots)b.off=1;for(const i of g.items)i.y=-50;
 const b=g.blds.find(b=>b.nom==='bourg'),[X,Z]=b.monde(2,4),p=g.portes.reduce((a,q)=>Math.hypot(q.x-X,q.z-Z)<Math.hypot(a.x-X,a.z-Z)?q:a);
 const pas=(n,f)=>{for(let i=0;i<n;i++){m.hp=100;m.dead=false;f&&f();g.step(1/60)}},v=()=>{const [x0,z0]=b.monde(0,0),[x1,z1]=b.monde(0,1);return (m.p.x-x0)*(x1-x0)+(m.p.z-z0)*(z1-z0)};
 const place=(u,w,cu,cv)=>{const [x,z]=b.monde(u,w),[a,c]=b.monde(cu,cv);m.p.set(x,.1,z);m.vel.set(0,0,0);m.yaw=Math.atan2(-(a-x),-(c-z));m.pitch=0};
 const vue=()=>{const [x,z]=b.monde(2,6),[a,c]=b.monde(2,1),d=new V3(a-x,0,c-z),l=d.length();return !g.castWorld(new V3(x,1.5,z),d.normalize(),l)};
 g.actionner(p,false);pas(40);o.vueFermee=vue();place(2,5.8,2,0);pas(60,()=>g.key.avance=1);g.key.avance=0;o.dehors=+v().toFixed(1);pas(2);o.dit=document.getElementById('tip').textContent;
 g.press('agit');pas(40);o.vueOuverte=vue();pas(50,()=>g.key.avance=1);g.key.avance=0;o.dedans=+v().toFixed(1);
 place(2,3.8,2,0);pas(2);o.dansCadre=g.actionner(p,false);place(2,2.4,2,6);pas(3);g.press('agit');pas(40);o.fermee=p.o;
 {const [x,z]=b.monde(2,7),[a,c]=b.monde(2,0),s=new V3(x,1.2,z),n=()=>g.traces[0].own.filter(e=>p.v.includes(e)).length;
  g.bullet(m,s,new V3(a-x,0,c-z).normalize(),700,1,s.clone(),g.W[0]);pas(20);o.trous=[n()];g.actionner(p,true);pas(3);o.trous.push(n());pas(40);g.actionner(p,false);pas(40)}
 const q=g.bots[0];q.off=0;q.dead=false;{const [x,z]=b.monde(2,5);q.p.set(x,.1,z);const [a,c]=b.monde(2,0);q.dir.set(a-x,0,c-z).normalize();q.up_=()=>{}}pas(30);o.bot=p.o;delete q.up_;q.off=1;
 g.explode(new V3(p.x,1,p.z),null);pas(5);o.cassee=p.v.every(e=>!e.on);o.dit2=(g.viserPorte(),g.porte_===p);
 g.go('loot');g.soft=true;o.remise=p.v.every(e=>e.on)&&p.o===p.o0;o.propre=!g.traces.some(t=>t.own.some(Boolean));
 let n=0;const av=g.portes.map(p=>p.but);for(let i=0;i<60*40;i++){m.hp=100;m.dead=false;m.p.set(0,g.H(0,100),100);g.zone.r=400;g.step(1/60)}g.portes.forEach((p,i)=>n+=p.but!==av[i]);o.parBots=n;o.total=g.portes.length;return o})()`);
  console.log('portes', JSON.stringify(r));
  assert.ok(!r.vueFermee && r.vueOuverte && r.dehors > 3.7 && r.dedans < 3 && /ouvrir la porte/.test(r.dit), 'porte : passage');
  assert.ok(!r.dansCadre && r.fermee === 0 && r.bot === 1, 'porte : fermeture ou bots');
  assert.deepEqual(r.trous, [1, 0], 'le trou d’une balle reste en l’air quand la porte s’ouvre');
  assert.ok(r.propre, 'les traces de la partie d’avant sont encore là');
  assert.ok(r.cassee && !r.dit2 && r.remise && r.parBots > 5, 'porte : casse, remise en place ou bots');
}
// un meuble détruit disparaît avec sa boîte, une maison écroulée emporte son décor, et la partie suivante remet tout en place
const casse =
  await ev(`(()=>{const g=__g,m=g.me;g.go('loot');g.soft=true;const b=g.blds.find(b=>b.esc),G=b.inter.geometry.attributes.position.array,v0=G.slice();
 const somme=()=>{let n=0;for(let i=0;i<G.length;i++)n+=G[i]!==v0[i];return n};const V3=THREE.Vector3;
 g.explode(new V3(b.x+2,.8,b.z+1),null);const un=somme(),lies=b.all.filter(e=>!e.on&&e.mg).length;
 for(let i=0;i<9;i++)for(const s of [-1,1])g.explode(new V3(b.x+(i%3-1)*b.nx,1.5+3*(i>4),b.z+s*b.nz),null);for(let i=0;i<90;i++){m.hp=100;m.dead=false;g.step(1/60)}
 const bas=[b.down,b.inter.visible];g.go('loot');g.step(1/60);return {un,lies,bas,apres:somme(),debout:!b.down}})()`);
console.log('casse', JSON.stringify(casse));
assert.ok(casse.un > 0 && casse.lies > 0, 'le meuble reste après l’explosion');
assert.deepEqual(casse.bas, [1, false], 'décor encore là dans une maison écroulée');
assert.ok(casse.apres === 0 && casse.debout, 'maison mal remise en place');
await grenades({pg, ev, run, go, snap});
await touches({pg, ev, run, go, snap});
await marchand({pg, ev, run, go, snap});
await skins({pg, ev, run, go, snap});
await couteau({pg, ev, run, go, snap});
await equipe({pg, ev, run, go, snap});
await ville({pg, ev, go, snap});
await station({pg, ev, go, snap});
await go('loot');
// compteur de kills
// et le journal : les deux noms, l'arme entre les deux
{
  const nom = await ev(
    "(b=>{__g.hurt(b,999,__g.me,__g.me.p,true,'Fusil MR-7',new THREE.Vector3(0,0,-4),14);return b.name})(__g.bots.find(b=>!b.dead))"
  );
  assert.equal(await ev("document.getElementById('kn').textContent+'/'+__g.me.k"), '1/1');
  assert.equal(await ev('__g.lireJournal()'), `Vous, Fusil MR-7, tête, ${nom}`);
  assert.deepEqual(await ev("[...document.querySelector('#feed div').children].map(e=>e.className||e.tagName)"), ['a', 'ki', 'ki te', 'f']);
}
// plus la lunette grossit, plus le coup se sent à l'œil
{
  await go('range');
  const rc = await ev(
    `(()=>{const g=__g,m=g.me,o={};for(const i of [0,7,1]){let s=0;for(let t=0;t<3;t++){m.wi=i;m.am[i]={m:30,r:90};g.inp.ads=true;for(let k=0;k<170;k++){m.sw=0;m.tp=m.ty=0;g.gun.po=0;g.gun.arm=1;g.step(1/60)}m.pitch=0;g.step(1/60);const p=g.cam.rotation.x;let x=0;g.inp.fire=true;g.inp.q=1;for(let k=0;k<26;k++){g.step(1/60);g.inp.fire=false;x=Math.max(x,g.cam.rotation.x-p)}s+=x*57.3/3}o[g.W[i].zoom]=+s.toFixed(2)}g.inp.ads=false;return o})()`
  );
  console.log('recul ressenti par grossissement (degrés)', JSON.stringify(rc));
  assert.ok(rc['3'] > rc['1.3'] * 2 && rc['6'] > rc['3'] * 1.5, 'recul de lunette trop faible');
}
// s'allonger : plus bas, plus lent, plus stable ; une balle à hauteur de torse passe au-dessus ; impossible de se relever sous une table
{
  await ev(`(()=>{__g.go('loot');__g.soft=true})()`);
  const al = await ev(
    `(()=>{const g=__g,m=g.me,e=g.bots[0],r={};for(const b of g.bots){b.off=1;b.g.visible=false}const pas=(n,f)=>{for(let i=0;i<n;i++){m.dead=false;f&&f();g.step(1/60)}};
const place=()=>{m.p.set(-1,g.H(-1,30),30);m.vel.set(0,0,0);m.yaw=.1;m.pitch=0;m.wi=0;m.am[0]={m:30,r:90};m.inv=[0,-1]};
const cible=(h,l=0)=>{m.hp=100;m.ar=0;g.bul.length=0;const bx=Math.sin(m.yaw),bz=Math.cos(m.yaw),d=new THREE.Vector3(-bz,0,bx),p=new THREE.Vector3(m.p.x+bx*l,m.p.y+h,m.p.z+bz*l).addScaledVector(d,-3);g.bullet(e,p,d.clone(),500,20,p.clone(),null);pas(2);const t=m.hp<100;m.hp=100;return t};
const recul=()=>{g.inp.ads=true;pas(120,()=>{m.sw=0;g.gun.po=0});m.n=0;g.gun.ser=0;let x=0;for(let i=0;i<30;i++){g.inp.fire=true;if(!i)g.inp.q=.1;m.hp=100;g.step(1/60);x=Math.max(x,g.gun.x.x+m.tp)}g.inp.fire=g.inp.ads=false;pas(60);return x};
place();pas(30);r.debout=[cible(1.2),cible(.2,1)];r.r0=recul();place();g.press('allonge');pas(80);r.h=m.h;r.couche=[cible(1.2),cible(.2),cible(.2,1.2)];r.r2=recul();place();pas(60,()=>g.key.avance=1);r.v=Math.hypot(m.vel.x,m.vel.z);g.key.avance=0;
r.loin=[(m.since=9,g.discret({})),(m.since=0,g.discret({}))];const t=g.bx.filter(b=>b.on&&b.hx>.45&&b.hz>.45&&Math.abs(b.x)<95&&Math.abs(b.z)<95&&(q=>q>.56&&q<1.15)(b.y-b.hy-g.H(b.x,b.z)));r.table=false;for(const b of t){m.p.set(b.x,g.H(b.x,b.z),b.z);pas(10);if(Math.hypot(m.p.x-b.x,m.p.z-b.z)<.15&&m.p.y<b.y){g.press('saut');if(m.co){r.table=true;break}g.poser(2);pas(50)}}
place();pas(5);g.press('saut');pas(60);r.leve=[m.co,m.h];return r})()`
      .replace('const g=__g,', 'var g=__g,')
      .replace('q=>q>.56', 'q=>q>.56')
  );
  console.log("s'allonger", JSON.stringify(al));
  assert.ok(
    al.h < 0.45 &&
      al.v > 0.8 &&
      al.v < 1.5 &&
      al.debout[0] &&
      !al.debout[1] &&
      !al.couche[0] &&
      al.couche[1] &&
      al.couche[2] &&
      al.r2 < al.r0 * 0.8 &&
      al.loin[0] < al.loin[1] &&
      al.table &&
      !al.leve[0] &&
      al.leve[1] > 1.6,
    'position allongée fausse'
  );
}
// caché accroupi dans le blé, visible debout
const ble = await ev(`(()=>{const g=__g,m=g.me;return [g.MC.ble(30,60)>.5||g.MC.ble(-20,75)>.5,g.SV.animations.length]})()`);
assert.ok(ble[0]);
await go('loot');
await run(30);
// partie complète entre bots, joueur mis à l'écart
const t = await pg.evaluate(() => {
  const g = window.__g,
    r = [];
  let s = 0,
    slow = 0,
    at = 0,
    n25 = 0;
  for (; s < 60 * 420 && g.state === 'play'; s++) {
    g.me.hp = 100;
    g.me.p.set(g.zone.x, -0, g.zone.z);
    g.me.p.y = 600;
    g.me.vy = 0;
    const t0 = performance.now();
    g.step(1 / 60);
    {
      const q = performance.now() - t0;
      n25 += q > 25;
      if (q > slow) {
        slow = q;
        at = s;
      }
    }
    if (s % 1800 === 0)
      r.push([s / 60, g.bots.filter(b => !b.dead).length, g.bots.filter(b => !b.dead && !g.W[b.w].melee).length, Math.round(g.zone.r)]);
  }
  return {fin: g.state, s: s / 60, r, slow: slow.toFixed(1), at, n25};
});
console.log(JSON.stringify(t));
assert.equal(t.fin, 'end', 'la partie ne se termine pas');
await snap('06-fin');
await go('loot');
await run(700, 'const z=g.zone;g.me.p.set(z.x+z.r-9,0,z.z);g.me.p.x=Math.min(g.me.p.x,60)');
await pg.setViewportSize({width: 400, height: 720});
await ev("document.body.classList.add('tch');document.getElementById('touch').hidden=false");
await pg.waitForTimeout(400);
await run(5);
await snap('07-mobile');
await b.close();
assert.deepEqual(errs, []);
console.log('OK');
