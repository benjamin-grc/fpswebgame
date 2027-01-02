// Le couteau : un coup suffit de près, rien de loin ni à travers un mur, on court plus vite, et chaque skin a sa forme.
import assert from 'node:assert/strict';
export async function couteau({pg, ev, run, go, snap}) {
  // chaque couteau : trois lettres à lui, une rareté, une forme différente des autres
  const l = JSON.parse(
    await ev(`JSON.stringify(['',...__g.LAMES.map(q=>q.id)].map(id=>{const q=__g.LAMES.find(l=>l.id===id)||{r:0,n:'',l:148},g=__g.couteau(id),b=new THREE.Box3().setFromObject(g);let n=0;
      const t=new Set();g.traverse(o=>{if(o.isMesh){n+=o.geometry.attributes.position.count/3;t.add(o.material.color.getHexString())}});
      return{id,n:q.n,r:q.r,long:+(-b.min.z*1e3-46-q.l).toFixed(1),forme:[b.min,b.max].map(v=>[v.y,v.z].map(x=>Math.round(x*500))).flat().join(),tri:n,tons:t.size,motif:__g.MOTIFS.some(m=>m.id===id)}}))`)
  );
  for (const k of ['id', 'n', 'forme']) assert.equal(new Set(l.map(q => q[k])).size, l.length, 'couteaux pareils : ' + k);
  for (const q of l.slice(1)) assert.ok(/^[a-z]{3}$/.test(q.id) && !q.motif && q.r >= 0 && q.r < 4, 'fiche : ' + JSON.stringify(q));
  for (const q of l) assert.ok(Math.abs(q.long) < 12 && q.tri < 6000 && q.tons > 2, 'modèle : ' + JSON.stringify(q));
  for (let r = 0; r < 4; r++) assert.ok(l.slice(1).filter(q => q.r === r).length >= 3, 'trop peu de couteaux de rareté ' + r);
  // on l'a en main au départ du butin ; une touche le sort, la même rend l'arme
  await go('loot');
  await run(2);
  const r = JSON.parse(
    await ev(`(()=>{const g=__g,m=g.me,F=g.W.length-1,o={};g.zone.r=400;const sol=(x,z)=>g.H(x,z),pas=n=>{for(let i=0;i<n;i++)g.step(1/60)};
      o.depart=m.wi===F;g.bots.forEach((b,i)=>{b.off=1;b.p.set(-30-i,0,20)});m.inv=[0,-1];m.am[0]={m:30,r:60};
      g.press('couteau');pas(50);o.deja=m.wi;g.press('couteau');pas(50);o.sorti=m.wi===F;g.press('arme1');pas(50);o.arme1=m.wi;g.press('arme3');pas(50);o.arme3=m.wi===F;
      // la course
      const court=i=>{m.wi=i;m.sw=0;m.p.set(-6,sol(-6,60),60);m.yaw=0;m.vel.set(0,0,0);g.key.avance=g.key.sprint=1;pas(50);const v=Math.hypot(m.vel.x,m.vel.z);g.key.avance=g.key.sprint=0;pas(30);return v};
      o.vite=court(F)/court(0);
      // les coups : distance, écart, armure
      const coup=(d,x,ar)=>{const e=g.bots.find(b=>!b.dead),z=60-d;m.wi=F;m.sw=0;m.cd=0;m.coup=null;m.p.set(-6,sol(-6,60),60);m.yaw=m.pitch=0;m.vel.set(0,0,0);m.vy=0;e.hp=100;e.ar=ar;e.off=0;
        pas(1);g.inp.q=.14;let porte=0;
        for(let i=0;i<16;i++){if(!e.dead)e.p.set(-6+x,sol(-6+x,z),z);g.step(1/60);if(e.dead&&!porte)porte=i+1}const mort=e.dead;e.off=1;if(!mort)e.p.set(-40,0,20);pas(60);return[mort,porte]};
      o.pres=coup(1.2,0,0);o.arme=coup(1.9,0,100);o.cote=coup(1.5,.5,0);o.pas=coup(2.4,0,0);o.loin=coup(3.4,0,0);o.large=coup(1.5,1.6,0);
      o.journal=g.lireJournal().split('\\n').pop();return JSON.stringify(o)})()`)
  );
  console.log('couteau', JSON.stringify(r));
  assert.ok(r.depart && r.deja === 0 && r.sorti && r.arme1 === 0 && r.arme3, 'changer d’arme');
  assert.ok(r.vite > 1.15 && r.vite < 1.4, 'on ne court pas plus vite');
  for (const k of ['pres', 'arme', 'cote', 'pas']) assert.ok(r[k][0] && r[k][1] > 3 && r[k][1] < 13, `coup ${k} : ${r[k]}`);
  for (const k of ['loin', 'large']) assert.ok(!r[k][0], `coup ${k} : il ne devait pas toucher`);
  assert.match(r.journal, /^Vous, Couteau/);
  // un mur entre deux arrête la lame
  const mur = JSON.parse(
    await ev(`(()=>{const g=__g,m=g.me,e=g.bots.find(b=>!b.dead),F=g.W.length-1,V=(x,y,z)=>new THREE.Vector3(x,y,z),t=(o,z)=>g.castWorld(o,V(0,0,z),2)?g.hitR.t:9;
      for(let x=-60;x<60;x+=.9)for(let z=-60;z<60;z+=.9){const y=g.H(x,z),k=[-.9,-.45,0,.45,.9].flatMap(d=>[.4,1,1.6].map(h=>[d,h])),q=k.map(([d,h])=>t(V(x+d,y+h,z),-1)),r=k.map(([d,h])=>t(V(x+d,y+h,z-1.7),1));
        if(q.some(v=>v<.55||v>1)||r.some(v=>v<.45||v>1.1)||Math.abs(g.H(x,z-1.7)-y)>.1)continue;
        m.wi=F;m.sw=m.cd=0;m.coup=null;m.p.set(x,y,z);m.yaw=m.pitch=0;m.vel.set(0,0,0);e.hp=100;e.ar=0;e.off=0;g.step(1/60);g.inp.q=.14;
        for(let i=0;i<16;i++){e.p.set(x,y,z-1.7);g.step(1/60)}const o=[+x.toFixed(1),+z.toFixed(1),e.dead];e.p.set(-40,0,20);return JSON.stringify(o)}
      return '[]'})()`)
  );
  console.log('à travers un mur', mur);
  assert.equal(mur[2], false, 'la lame traverse les murs');
  // les skins : l'échange de modèle, la prise, et le retour
  const skins = JSON.parse(
    await ev(
      `(()=>{const g=__g,F=g.W.length-1,w=g.W[F],o=[];for(const q of ['',...g.LAMES.map(l=>l.id),'']){g.vetir(F,q);let n=0;w.g.lame.traverse(m=>m.isMesh&&n++);o.push([q,w.hab||'',w.g.lame.children.length,n>2])}return JSON.stringify(o)})()`
    )
  );
  for (const [q, hab, n, plein] of skins) assert.ok(hab === q && n === 1 && plein, 'skin de couteau ' + q);
  // une caisse sur huit
  const part = await ev(
    `(()=>{const g=__g;g.coll=g.reunir();let n=0;for(let i=0;i<8000;i++)n+=g.tirerSkin('v').i===g.W.length-1;return n/8000})()`
  );
  assert.ok(Math.abs(part - 0.125) < 0.02, 'une caisse sur huit : ' + part);
  await go('range');
  await run(40, "g.vetir(g.W.length-1,'moi');g.me.wi=g.W.length-1;g.me.sw=0");
  await snap('63-couteau');
  await ev("__g.vetir(__g.W.length-1,'');__g.coll=__g.reunir();localStorage.clear()");
}
