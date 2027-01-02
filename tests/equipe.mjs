// 5 contre 5 : terrain équilibré, achats, drapeau, manches, mort et suite, fin et rang, recherche de partie ; et rien n'en reste ailleurs.
import assert from 'node:assert/strict';
export async function equipe({pg, ev, run, go, snap}) {
  const attendre = (js, ms = 30000) => pg.waitForFunction(js, null, {timeout: ms, polling: 100});
  /* le terrain des trois cartes */
  for (const v of [0, 1, 2]) {
    await ev(`__g.choisirCarte(${v})`);
    await go('equipe');
    const t = JSON.parse(
      await ev(`(()=>{const g=__g,T=g.TERRAINS[${v}],p=g.plan,V=(x,y,z)=>new THREE.Vector3(x,y,z),d=T.camps.map(([x,z])=>p.vers[Math.floor(z+115)*230+Math.floor(x+115)]),
        los=(a,b)=>{const q=b.clone().sub(a),l=q.length();return !g.castWorld(a,q.normalize(),l-.1)},o=T.camps.map(([x,z])=>V(x,g.H(x,z)+1.6,z));
        return JSON.stringify({d,vu:los(o[0],o[1]),drapeau:o.map(a=>los(a,V(T.x+1,g.H(T.x,T.z)+1.4,T.z+1))),places:p.places.map(l=>l.length),postes:p.postes.map(l=>l.length),tenir:p.tenir.length,flancs:p.flancs.map(l=>l.length),
          eq:g.EQ.gens.map(e=>e.eq).join(''),off:g.bots.filter(b=>b.off).length,tenues:new Set(g.EQ.gens.slice(1).map(e=>e.livre)).size,abris:g.bx.filter(b=>b.equipe).length,fini:g.EQ.gens.every(e=>Number.isFinite(e.p.x+e.p.y+e.p.z))})})()`)
    );
    console.log('5 contre 5, carte', v, JSON.stringify(t));
    assert.ok(Math.abs(t.d[0] - t.d[1]) <= 9 && Math.min(...t.d) > 35, 'un camp est plus près du drapeau : ' + t.d);
    assert.ok(!t.vu, 'on se voit d’un camp à l’autre');
    assert.deepEqual(t.places, [5, 5], 'cinq places par camp');
    assert.ok(Math.min(...t.postes) >= 4 && t.tenir >= 6 && Math.min(...t.flancs) >= 1, 'pas assez de bons endroits');
    assert.equal(t.eq, '0000011111');
    assert.ok(t.off === 5 && t.tenues === 2 && t.abris > 5 && t.fini, 'composition des équipes');
  }
  await ev('__g.choisirCarte(0)');
  /* s'équiper */
  await go('equipe');
  const a = JSON.parse(
    await ev(`(()=>{const g=__g,m=g.me,o={};const vu=q=>!document.getElementById(q).hidden;o.depart=[m.fric,m.inv.join(),g.W[m.wi].name];
      o.cher=g.prendreEq(1);o.pris=[g.prendreEq(12),m.fric,m.inv.join(),m.am[12].m,m.am[12].r>0];g.rendreEq();o.rendu=[m.fric,m.inv.join()];
      o.gilet=[g.prendreEq('p'),m.ar,m.fric,g.prendreEq('p'),m.ar,g.prendreEq('p')];g.rendreEq();g.rendreEq();o.apres=[m.ar,m.fric];
      const l=g.conseil();o.conseil=l.reduce((n,q)=>n+(typeof q==='number'?g.PRIX[q]:80),0)<=m.fric+80&&typeof l[0]==='number';
      // on ne tire pas et on ne sort pas avant le départ
      const x=m.p.x,z=m.p.z;g.inp.fire=true;g.inp.q=.14;g.key.avance=g.key.sprint=1;for(let i=0;i<200;i++){g.inp.q=.14;g.step(1/60)}g.inp.fire=false;g.key.avance=g.key.sprint=0;o.tire=m.shots;o.loin=Math.hypot(m.p.x-x,m.p.z-z);o.phase=g.EQ.phase;return JSON.stringify(o)})()`)
  );
  console.log('achats', JSON.stringify(a));
  assert.deepEqual(a.depart, [250, '-1,2', 'Pistolet P-11']);
  assert.ok(a.cher === false && a.pris[0] && a.pris[1] === 90 && a.pris[2] === '12,2' && a.pris[3] > 10 && a.pris[4], 'acheter');
  assert.deepEqual(a.rendu, [250, '-1,2'], 'annuler');
  assert.deepEqual(a.gilet, [true, 50, 170, true, 100, false]);
  assert.deepEqual(a.apres, [0, 250]);
  assert.ok(a.conseil && a.tire === 0 && a.loin < 12 && a.phase === 'achat', 'avant le départ');
  await ev('__g.ouvrirAchat();__g.draw()');
  await snap('40-equipe-achat');
  /* amis, ennemis, drapeau */
  const b = JSON.parse(
    await ev(`(()=>{const g=__g,m=g.me,s=g.EQ,T=g.TERRAINS[0],o={},H=(x,z)=>g.H(x,z);g.pret();while(s.phase==='achat')g.step(1/60);
      const e=s.gens,V=(x,y,z)=>new THREE.Vector3(x,y,z);for(const q of e)if(q!==m)q.off=1;
      o.foe=[g.foe(m,e[1]),g.foe(m,e[6]),g.foe(e[1],e[2]),g.foe(e[6],e[7])];
      // une balle traverse un ami et s'arrête dans un ennemi
      let X=-60;while(X<60&&(Math.abs(H(X,6)-H(X,0))>.2||g.castWorld(V(X,H(X,0)+1.2,6),V(0,0,-1),8)))X+=1.7;
      const tir=q=>{q.p.set(X,H(X,0),0);q.hp=100;q.ar=0;const p=V(X,q.p.y+1.2,6);g.bullet(m,p,V(0,0,-1),560,30,p,g.W[0]);for(let i=0;i<4;i++)g.step(1/60);return q.hp};
      o.ami=tir(e[1]);e[1].p.set(-90,0,-90);o.ennemi=tir(e[6]);e[6].p.set(-90,0,90);e[6].hp=100;
      // seul dans le cercle, le drapeau monte ; un ennemi y entre, il s'arrête
      const la=(q,dx)=>{q.p.set(T.x+dx,H(T.x+dx,T.z+3),T.z+3);if(q.v)q.v.set(0,0,0)};
      la(m,3);s.t=70;const pas=n=>{for(let i=0;i<n;i++){m.hp=100;m.p.set(T.x+3,H(T.x+3,T.z+3),T.z+3);g.step(1/60)}};
      pas(120);o.monte=s.g;la(e[6],-3);pas(60);const d=s.g;pas(60);o.dispute=[s.g-d,s.dedans.join()];e[6].p.set(-90,0,90);
      let n=0;while(s.phase==='jeu'&&n++<1500)pas(1);o.pris=[s.phase,s.score.join(),s.quoi,Math.round(n/60)];o.paie=m.fric;return JSON.stringify(o)})()`)
  );
  console.log('drapeau', JSON.stringify(b));
  assert.deepEqual(b.foe, [false, true, false, false]);
  assert.ok(b.ami === 100 && b.ennemi < 100, 'tirs amis');
  assert.ok(b.monte > 0.12 && b.monte < 0.25, 'le drapeau monte mal : ' + b.monte);
  assert.ok(Math.abs(b.dispute[0]) < 1e-6 && b.dispute[1] === '1,1', 'drapeau disputé');
  assert.ok(b.pris[0] === 'fin' && b.pris[1] === '1,0' && b.pris[2] === 'drapeau' && b.pris[3] < 14, 'prise du drapeau : ' + b.pris);
  assert.equal(b.paie, 250 + 300 + 80, 'paie de la manche');
  await ev('__g.draw()');
  await snap('41-equipe-manche');
  /* survivre, c'est garder ses armes ; tomber, c'est les perdre, et regarder la fin */
  const c = JSON.parse(
    await ev(`(()=>{const g=__g,m=g.me,s=g.EQ,o={},V=new THREE.Vector3(0,0,1);const suite=()=>{while(s.phase==='fin')g.step(1/60)},part=()=>{g.pret();while(s.phase==='achat')g.step(1/60)};
      const cote=s.cote;suite();o.m2=[s.n,s.cote!==cote,s.phase,m.inv.join()];g.prendreEq(0);part();
      for(const e of s.gens)if(e.eq)g.hurt(e,500,m,m.p,false,g.W[0].name,V);g.step(1/60);o.elim=[s.quoi,s.score.join(),m.k];suite();
      o.garde=[m.inv.join(),m.am[0].m,m.hp];part();
      const par=s.gens[7];g.hurt(m,900,par,par.p,false,g.W[0].name);o.mort=[m.dead,s.phase,s.vifs.join(),par.k];for(let i=0;i<200;i++)g.step(1/60);
      const c=g.cam.position,a=s.gens.slice(1,5).some(e=>Math.hypot(c.x-e.p.x,c.z-e.p.z)<7);o.suit=[a,!document.getElementById('eqSuivi').hidden];g.press('saut');o.vite=s.vite;
      if(s.phase==='jeu')g.finManche(1,'eliminee');o.perdu=s.score.join();suite();o.revient=[m.dead,m.inv.join(),m.hp];return JSON.stringify(o)})()`)
  );
  console.log('manches', JSON.stringify(c));
  assert.deepEqual(c.m2, [2, true, 'achat', '-1,2']);
  assert.ok(c.elim[0] === 'eliminee' && c.elim[1] === '2,0' && c.elim[2] === 5, 'équipe éliminée');
  assert.ok(c.garde[0] === '0,2' && c.garde[1] >= 30 && c.garde[2] === 100, 'le survivant garde son arme');
  assert.deepEqual(c.mort.slice(0, 2), [true, 'jeu'], 'la manche continue sans moi');
  assert.ok(c.mort[3] >= 1 && c.suit.every(Boolean) && c.vite === 1, 'suivre ses équipiers');
  assert.deepEqual(c.revient, [false, '-1,2', 100], 'revenir à la manche suivante');
  /* la fin : quatre manches, le rang, le tableau, et on recommence */
  await ev(
    `__g.rang={p:95,v:0,n:0,s:0};__g.pret();while(__g.EQ.phase==='achat')__g.step(1/60);__g.EQ.score=[3,1];__g.finManche(0,'drapeau');while(__g.EQ.phase==='fin')__g.step(1/60)`
  );
  const d = JSON.parse(
    await ev(
      `JSON.stringify({etat:__g.state,titre:document.getElementById('ttl').textContent,bilan:!document.getElementById('bilan').hidden,lignes:document.querySelectorAll('#bTous li').length,rang:__g.rang.p,nom:__g.nomRang(__g.rang.p),bouton:document.getElementById('cinq').textContent})`
    )
  );
  console.log('fin', JSON.stringify(d));
  assert.ok(
    d.etat === 'end' &&
      d.titre === 'Victoire' &&
      d.bilan &&
      d.lignes === 12 &&
      d.rang >= 125 &&
      d.nom === 'Graine II' &&
      d.bouton === 'Rejouer',
    'fin de partie'
  );
  const r = await ev(
    `(()=>{const g=__g,f=(p,w,n)=>{g.rang={p,v:0,n:0,s:0};for(let i=0;i<n;i++)g.bougerRang(w,0);return g.rang.p};return [f(50,false,3),f(310,false,3),f(390,false,2),f(0,true,2)].join()})()`
  );
  assert.equal(r, '50,300,360,66', 'le rang');
  /* la recherche de partie : on peut l'annuler ; elle finit par une partie */
  await ev('__g.rang={p:0,v:0,n:0,s:0};__g.choisirCarte(0);void __g.chercher()');
  await attendre("document.querySelectorAll('#rGens .la').length>2");
  assert.ok(await ev('__g.annulerRecherche()'));
  assert.deepEqual(await ev("[document.getElementById('recherche').hidden,__g.bx.some(b=>b.equipe),__g.state]"), [true, false, 'menu']);
  await ev('void __g.chercher()');
  await attendre("document.querySelectorAll('#rGens .la').length>3");
  await snap('42-equipe-recherche');
  await attendre("__g.EQ.phase==='achat'&&__g.state==='play'");
  /* dix bots, des parties entières : tout se termine, et personne ne se perd */
  for (const v of [0, 1, 2]) {
    await ev(`__g.choisirCarte(${v});__g.EQ.banc=true`);
    await go('equipe');
    const p = JSON.parse(
      await ev(`(()=>{const g=__g,s=g.EQ,l=[];let n=0,pire=0;for(let k=0;k<4;k++){s.t=.01;let t=0;while(s.phase==='achat')g.step(1/30);while(s.phase==='jeu'&&t<4000){g.step(1/30);t++}l.push(s.quoi+' '+Math.round(t/30));pire=Math.max(pire,t/30);
        if(s.fini>=0)break;s.t=.01;while(s.phase==='fin')g.step(1/30)}return JSON.stringify({l,pire,score:s.score,ok:s.gens.every(e=>Number.isFinite(e.p.x+e.hp)&&Math.abs(e.p.x)<115)})})()`)
    );
    console.log('bots', v, JSON.stringify(p));
    assert.ok(p.ok && p.pire < 102, 'une manche ne finit pas');
  }
  await ev('__g.EQ.banc=false;__g.choisirCarte(0)');
  /* rien n'en reste dans les autres modes */
  await go('loot');
  await run(5);
  assert.deepEqual(
    await ev(
      "[__g.bx.some(b=>b.equipe),__g.bots.some(b=>b.livre!==undefined),__g.foe(__g.bots[0],__g.bots[1]),document.getElementById('eqMonde').hidden,__g.zone.on]"
    ),
    [false, false, true, true, true],
    'le 5 contre 5 déborde sur Dernier debout'
  );
}
