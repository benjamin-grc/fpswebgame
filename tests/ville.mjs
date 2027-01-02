// La ville : on la bâtit, on la parcourt à pied par la rue, les toits, le parking et les quais, et les soldats de l'ordinateur y vivent.
import assert from 'node:assert/strict';
import {plans} from './plans.mjs';
export async function ville({pg, ev, go, snap}) {
  const vue = async n => {
    await ev('__g.step(.016);__g.draw()');
    await snap(n);
  };
  await ev('__g.choisirCarte(1)');
  await go('loot');
  assert.ok(await ev('__g.cur===__g.MV&&__g.MV.bati===1'), 'la partie ne se joue pas en ville');
  // aller d'un point à l'autre, à pied, sans rien accrocher
  await ev(`(()=>{const g=__g,m=g.me;window.V_={pose(x,y,z){m.p.set(x,y,z);m.vel.set(0,0,0);m.vy=0;m.dead=false},
 seul(){for(const w of g.bots){w.dead=true;w.off=1;w.g.visible=false}g.bots[0].dead=false;for(const p of g.portes)g.actionner(p,true);for(let i=0;i<40;i++){m.hp=100;g.zone.r=400;g.step(1/60)}},
 va(x,z,n=420){for(let i=0;i<n;i++){const dx=x-m.p.x,dz=z-m.p.z;if(Math.hypot(dx,dz)<.3){g.key.avance=0;return true}m.yaw=Math.atan2(-dx,-dz);m.pitch=0;g.key.avance=1;m.hp=100;m.dead=false;g.zone.r=400;g.step(1/60)}g.key.avance=0;return false},
 at:()=>m.p.toArray().map(v=>v.toFixed(1)).join(' ')};V_.seul()})()`);
  // la grille des déplacements : presque tout est relié, chaque maison s'ouvre, chaque étal s'atteint
  const nav = await ev(`(()=>{const g=__g,N=230,b=g.blk,a=g.acces,bad=[],c=(x,z)=>(z+115|0)*N+(x+115|0);let l=0,k=0;
 for(let j=22;j<208;j++)for(let i=18;i<212;i++)if(!b[j*N+i]){l++;k+=a[j*N+i]<65535}if(k<l*.985)bad.push(['zones isolées',l,k]);
 for(const t of g.MV.blds){let n=0,r=0;for(let x=t.x-t.nx+1;x<t.x+t.nx-1;x++)for(let z=t.z-t.nz+1;z<t.z+t.nz-1;z++)if(!b[c(x,z)]){n++;r+=a[c(x,z)]<65535}if(r<n*.75)bad.push(['maison fermée',t.nom||'',t.x,t.z,n,r])}
 for(const e of g.MV.etals)if(b[c(e.ax,e.az)]||a[c(e.ax,e.az)]>65534)bad.push(['étal hors d’atteinte',e.x,e.z]);
 for(const [n,x,z] of [['pont',0,56],['passerelle',-52,56],['écluse',50,56],['quai nord',20,47.5],['quai sud',-40,65],['jardin',-75,28],['halles',-20,30],['chantier',60,-32],['quai de gare',4,-89]])if(b[c(x,z)]||a[c(x,z)]>65534)bad.push([n,'hors d’atteinte']);
 for(const [n,x,z] of [['eau',30,52],['rampe du parking',16,32.5]])if(!b[c(x,z)])bad.push([n,'les soldats y vont']);return bad})()`);
  assert.deepEqual(nav, [], 'déplacements en ville');
  // chaque porte, d'une traite
  const portes = await ev(
    `(()=>{const g=__g,m=g.me,ko=[];for(const p of g.portes){if(p.v.length<2)continue;const X=p.x+p.nx*1.5,Z=p.z+p.nz*1.5;V_.pose(p.x-p.nx*1.5,.15,p.z-p.nz*1.5);if(!V_.va(X,Z,80))ko.push([p.b.nom||'hall',p.x,p.z,V_.at()])}return ko})()`
  );
  assert.deepEqual(portes, [], 'entrées où l’on accroche');
  // chaque escalier de maison, jusqu'au dernier étage
  const esc = await ev(
    `(()=>{const g=__g,m=g.me,bad=[];for(const t of g.MV.blds){if(!t.esc||!t.esc.length)continue;const [p0]=t.esc[0];V_.pose(p0[0],.1,p0[1]);for(const [f,e] of t.esc.entries())if(!V_.va(...e[1])||Math.abs(m.p.y-3.2-f*3)>.3||f<t.esc.length-1&&!(V_.va(...e[2])&&V_.va(...e[3])&&V_.va(...e[0]))){bad.push([t.nom,t.x,t.z,f,V_.at()]);break}}return bad})()`
  );
  assert.deepEqual(esc, [], 'escaliers en ville');
  // les chemins : [nom, départ, points [x, z, hauteur attendue]]
  const chemins = await ev(`(()=>{const g=__g,m=g.me,bad=[];for(const [nom,[x,y,z],...l] of [
 ['du parvis au quai par le parking',[-28.5,.1,-60.5],[-23,-60.5,-1.5],[-16,-60.5,-3],[1.5,-60.5,-3],[1.5,-28,-3],[0,-14,-3],[0,-4,-3],[3.4,5.4,-3],[8.4,5.6,-3],[10.5,9,-3],[10.5,14,-3],[10.5,28,-3],[10.5,42.6,-2.4],[10.5,46,-2.4]],
 ['du parking à la place',[10.5,-2.9,26],[10.5,32.5,-3],[16,32.5,-1.5],[21.5,32.5,0]],
 ['du parking à la cour',[8,-2.9,-25],[15,-24.4,-3],[23,-25,-1.5],[30,-25,0]],
 ['descendre au quai',[-31,.1,42.5],[-31,45,0],[-29,45,-.3],[-21.4,45,-2.4],[-21,47.4,-2.4],[-10,47.4,-2.4],[12,47,-2.4]],
 ['remonter du quai sud',[-40,-2.3,64],[-31,64,-2.4],[-31,66,-2.4],[-22,66,-.2],[-21,68.4,0]],
 ['le pont',[0,.1,41],[0,57,0],[0,70,-.12]],['la passerelle',[-52,.1,41.5],[-52,56,0],[-52,70,-.12]],['l’écluse',[50,.1,42.6],[50,56,0],[50,66.6,0]],
 ['par les toits, du cinéma aux halles',[-59,.1,-48.4],[-59,-44,2.2],[-59,-37,6.1],[-59,-30,6.1],[-55,-30,6.2],[-48,-30,6.2],[-44.4,-30,6.2],[-44.4,-24,6],[-44.4,-16,6.2],[-42,-13.6,6.2],[-42,-8,6.2],[-42,-2.4,6.2],[-41.6,1,6.2],[-35,1,6.2],[-26.6,1.4,5.1],[-27,16,5.1],[-20,31.4,5.1]],
 ['du commissariat au chantier',[44.5,6.3,-36],[44.5,-31,6],[44.5,-26.4,6.2],[46.4,-24,6.2],[55,-24,6.2],[64,-24,6.2],[69,-29.6,6.2]],
 ['l’escalier du chantier',[71,.1,-27.4],[71,-34.4,3.1],[73,-34.4,3.1],[73,-27.4,6.2],[71,-27.4,6.2],[71,-34.4,9.3],[73,-34.4,9.3],[73,-27.4,12.4]],
 ['l’échafaudage',[79,3.2,-34],[83.2,-34,3.1],[83.2,-26,3.1]],
 ['le grand bassin, aller et retour',[14.6,.1,87],[19,87,-.8],[27.4,87.4,-1.4],[36,87,-1.4],[41.6,87,0]],
 ['le quai de la gare et le wagon',[-57,0,-83.9],[-50,-83.9,.6],[-7,-83.9,.9],[-7,-86,1],[-7,-89,.9]],
 ['le tramway',[4.4,-.1,-18.4],[1.9,-18.4,.6],[1.9,-15.6,.6]],
 ['le kiosque',[-73.2,.1,21.8],[-75.5,16,.8]]
 ]){V_.pose(x,y,z);for(const [i,[X,Z,h]] of l.entries())if(!V_.va(X,Z,600)||Math.abs(m.p.y-h)>.45){bad.push([nom,i,V_.at(),X+' '+h+' '+Z]);break}}return bad})()`);
  assert.deepEqual(chemins, [], 'chemins de la ville');
  // un corps reste là où il tombe : toit du tram, toit des halles, rue au-dessus du parking, parking
  const corps =
    await ev(`(()=>{const g=__g,V=(x,y,z)=>new THREE.Vector3(x,y,z),ko=[],autre=g.bots[13];autre.dead=false;autre.off=1; // quelqu'un reste en vie, sinon la partie est gagnée
 for(const [n,x,y,z] of [['tram',1.75,3.4,-16],['halles',-28,5.4,2],['rue',-8.6,.2,-7],['parking',0,-2.9,4]]){const b=g.bots[0];b.off=0;b.dead=false;b.spawn(x,z);b.p.set(x,y,z);b.think=()=>{};b.roam=()=>0;b.tg=null;
 for(let i=0;i<30;i++){g.me.hp=100;g.zone.r=400;g.step(1/60)}const h=b.p.y;g.hurt(b,500,g.me,V(x+3,y+1,z),false,'essai',V(0,0,0));
 for(let i=0;i<90;i++){g.me.hp=100;g.step(1/60)}if(!b.dead||Math.abs(b.p.y-h)>.35||Math.abs(h-y)>.6)ko.push([n,h,b.p.y,b.dead])}
 autre.dead=true;g.bots[0].dead=false;g.bots[0].spawn(0,20);return ko})()`);
  assert.deepEqual(corps, [], 'un corps traverse le sol');
  // les meubles des maisons
  const rang = await pg.evaluate(plans);
  console.log('plans des maisons de ville, problèmes :', rang.length, process.env.TOUT ? rang.join('\n') : rang.slice(0, 8));
  assert.equal(rang.length, 0);
  // vingt secondes avec les quatorze autres : personne dans l'eau ni sous la carte, et tout le monde bouge
  await go('loot');
  const vie =
    await ev(`(()=>{const g=__g,m=g.me,o={eau:0,sous:0,nan:0,mort:0},D=g.bots.map(b=>b.p.clone()),T=g.bots.map(()=>0);for(let i=0;i<900;i++){m.hp=100;m.dead=false;m.p.set(-52,.1,-90);m.vel.set(0,0,0);g.zone.r=400;g.step(1/30);
 g.bots.forEach((b,k)=>{if(b.dead)return;const p=b.p;if(![p.x,p.y,p.z].every(Number.isFinite))o.nan++;if(p.y<-2.6&&p.z>49&&p.z<63)o.eau++;if(p.y<-3.3)o.sous++;T[k]+=Math.hypot(p.x-D[k].x,p.z-D[k].z);D[k].copy(p)})}
 o.pas=T.map(v=>Math.round(v));o.fixes=T.filter(v=>v<6).length;o.vivants=g.bots.filter(b=>!b.dead).length;return o})()`);
  console.log('ville, les soldats', JSON.stringify(vie));
  assert.ok(!vie.eau && !vie.sous && !vie.nan && vie.fixes < 4, 'les soldats se perdent en ville');
  // l'image : pas plus lourde que le village
  const poids = await ev(
    `(()=>{const g=__g,i=g.ren.info,o=[];g.state='play';for(const [x,z,a] of [[0,34,0],[0,-56,3.14],[80,-56,1.5]]){m=g.me;m.p.set(x,0,z);g.cam.position.set(x,1.7,z);g.cam.rotation.set(0,a,0,'YXZ');g.cur.tick(.016);i.autoReset=false;i.reset();g.ren.shadowMap.needsUpdate=true;g.draw();o.push([i.render.calls,Math.round(i.render.triangles/1e3)]);i.autoReset=true}return o})()`.replace(
      'm=g.me;',
      'const m=g.me;'
    )
  );
  console.log('ville, objets et milliers de triangles à dessiner :', JSON.stringify(poids));
  assert.ok(
    poids.every(([c, t]) => c < 720 && t < 2300),
    'la ville est trop lourde'
  );
  await vue('50-ville');
  // la nuit, chaque carte a ses lampes ; on revient au village sans rien laisser de la ville
  await ev('__g.choisirHeure(1)');
  await go('loot');
  const nuit = await ev('[__g.nuit_.on,!!__g.MV.lumieres,__g.MV.lueurs.visible,__g.MV.feux.length>150]');
  assert.deepEqual(nuit, [true, true, true, true], 'la ville la nuit');
  await vue('51-ville-nuit');
  await ev('__g.choisirHeure(0);__g.choisirCarte(0)');
  await go('loot');
  assert.ok(await ev('__g.cur===__g.MC&&!__g.MV.g.visible&&__g.portes===__g.MC.portes&&!__g.nuit_.on'), 'retour au village');
}
