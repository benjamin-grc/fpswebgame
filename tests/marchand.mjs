// Le marchand, en « Dernier debout » : l'argent des kills, les étals, les achats.
import assert from 'node:assert/strict';
export async function marchand({pg, ev, run, go, snap}) {
  // chaque arme et chaque accessoire a son prix, ou ne se vend nulle part
  assert.deepEqual(await ev('[__g.PRIX.length,__g.PRIX.every(p=>p>0)]'), [await ev('__g.W.length-1'), true], 'une arme n’a pas de prix');
  // les étals : on y arrive à pied, on ne passe pas au travers, et quelqu'un y attend
  await go('loot');
  const pieds = await ev(
    `(()=>{const g=__g,m=g.me;g.soft=true;for(const b of g.bots){b.off=1;b.g.visible=false}return g.MC.etals.map((e,n)=>{const fx=-Math.sin(e.yaw),fz=-Math.cos(e.yaw),o=[];
 for(const [d,c] of [[6,0],[5,2.4]]){m.dead=false;m.hp=100;g.zone.r=400;m.p.set(e.x+fx*d+fz*c,g.H(e.x+fx*d+fz*c,e.z+fz*d-fx*c),e.z+fz*d-fx*c);m.vel.set(0,0,0);m.pitch=0;
  for(let i=0;i<200;i++){m.yaw=Math.atan2(m.p.x-e.ax,m.p.z-e.az);if(Math.hypot(m.p.x-e.ax,m.p.z-e.az)<.5)m.yaw=e.yaw+Math.PI;g.key.avance=1;m.hp=100;g.step(1/60)}g.key.avance=0;
  o.push(!!g.etal_,((m.p.x-e.x)*fx+(m.p.z-e.z)*fz)>.8)}
 g.step(1/60);return [...o,g.vendeurs[n].b.g.visible,Math.abs(m.p.y-e.y)<.5]})})()`
  );
  assert.equal(pieds.length, 5);
  for (const [i, p] of pieds.entries()) assert.ok(p.every(Boolean), `étal ${i} : ${p}`);
  // l'argent : 150 F par kill, 50 de plus pour la tête, rien pour les kills des autres
  await go('loot');
  const gains = await ev(
    `(()=>{const g=__g,m=g.me,o=[m.fric],v=g.bots.filter(b=>!b.dead),t=(b,par,tete)=>{g.hurt(b,999,par,par.p,tete,'Fusil MR-7',new THREE.Vector3(0,0,-4),14);o.push(m.fric)};t(v[0],m,false);t(v[1],m,true);t(v[2],v[3],true);return o})()`
  );
  assert.deepEqual(gains, [0, 150, 350, 350], 'gains');
  assert.match(await ev("document.getElementById('wo').textContent"), /350 F/, 'l’argent ne se voit pas');
  // devant l'étal, on ouvre, on choisit, on paie
  const devant = `(()=>{const g=__g,m=g.me,e=g.MC.etals[0];for(const b of g.bots)b.off=1;g.zone.r=400;m.hp=100;m.p.set(e.ax,e.y,e.az);m.vel.set(0,0,0);m.yaw=e.yaw+Math.PI;m.pitch=0;for(let i=0;i<5;i++)g.step(1/60)})()`,
    article = nom => pg.locator('#sSol .obj', {hasText: nom}).first(),
    fiche = () => ev("document.getElementById('fiche').textContent"),
    etat = () => ev("[__g.me.fric,__g.me.inv.join(),__g.me.ar,document.getElementById('sTraiter').hidden]");
  await ev(devant);
  await run(2);
  assert.match(await ev("document.getElementById('tip').textContent"), /ce que vend le marchand/);
  await pg.keyboard.press('KeyE');
  assert.deepEqual(await ev("[!!__g.chez,document.getElementById('sTitre').textContent,document.getElementById('sProfil').textContent]"), [
    true,
    'Marchand',
    '350 F'
  ]);
  // trop cher : on le dit, et le bouton ne paie pas
  await article('H-50').click();
  assert.match(await fiche(), /Il vous manque 600 F/);
  assert.ok(await ev("document.getElementById('sTraiter').disabled"));
  await article('Fusil MR-7').click();
  assert.deepEqual(await etat(), [350, '-1,-1', 0, false], 'choisir suffit pour payer');
  await pg.click('#sTraiter');
  assert.deepEqual(await etat(), [30, '0,-1', 0, true], 'achat d’une arme');
  assert.deepEqual(await ev('[__g.me.am[0].m,__g.me.am[0].r]'), [30, 30], 'une arme se vend avec un chargeur de plus');
  assert.ok(await article(/^MR-7|60 balles MR-7/).count(), 'pas de balles à vendre pour mon arme');
  // le reste : plaque jusqu'au complet, soin dans le sac, balles, accessoire monté d'office, sac plein
  // (un kill de sa grenade pendant qu'on est à l'étal)
  await ev('__g.me.fric=1850;__g.gagner()');
  assert.equal(await ev("document.getElementById('sProfil').textContent"), '2000 F');
  for (const n of ['Plaque', 'Plaque', 'Trousse', '60 balles MR-7', 'Point rouge']) {
    await article(n).click();
    await pg.click('#sTraiter');
  }
  assert.deepEqual(await ev("[__g.me.ar,__g.me.sac.filter(o=>o.id==='soin').length,__g.me.am[0].r,__g.me.att[0].vis]"), [
    100,
    1,
    90,
    'rouge'
  ]);
  assert.ok(
    await ev("[...document.querySelectorAll('#sSol .ferme')].some(b=>/Plaque.*Au complet/s.test(b.innerText))"),
    'troisième plaque'
  );
  await ev("__g.me.sac=Array.from({length:30},(_,k)=>({id:'soin',x:k%6,y:k/6|0}))");
  const avant = await ev('__g.me.fric');
  await ev("__g.acheter({it:{k:'g'}})");
  assert.equal(await ev('__g.me.fric'), avant, 'payé sans place dans le sac');
  await ev('__g.me.sac=[]');
  // deux armes en main : la troisième prend la place de celle qu'on tient
  await article('Pistolet P-11').click();
  await pg.click('#sTraiter');
  await article('Fusil KR-762').click();
  assert.match(await fiche(), /Prend la place de/);
  const auSol = await ev('__g.items.length');
  await pg.click('#sTraiter');
  assert.deepEqual(await ev(`[__g.me.inv.length,__g.me.inv.includes(-1),__g.items.length-${auSol}]`), [2, false, 1]);
  await snap('28-marchand');
  // Échap referme l'étal et rend la main ; à la partie suivante, on repart sans argent
  await pg.keyboard.press('Escape');
  assert.deepEqual(await ev('[!!__g.chez,__g.sacO,__g.state]'), [false, false, 'play']);
  await go('loot');
  assert.equal(await ev('__g.me.fric'), 0);
  // au stand de tir, pas de marchand
  await go('range');
  await run(2);
  assert.equal(await ev('__g.etal_'), null);
}
