// La station de ski : on la bâtit, on la parcourt à pied des rues au sommet, et les soldats de l'ordinateur y vivent.
import assert from 'node:assert/strict';
import {plans} from './plans.mjs';
export async function station({pg, ev, go, snap}) {
  const vue = async n => {
    await ev('__g.step(.016);__g.draw()');
    await snap(n);
  };
  await ev('__g.choisirCarte(2)');
  await go('loot');
  assert.ok(await ev('__g.cur===__g.MS&&__g.MS.bati===1'), 'la partie ne se joue pas à la station');
  // aller d'un point à l'autre, à pied, sans rien accrocher
  await ev(`(()=>{const g=__g,m=g.me;window.V_={pose(x,y,z){m.p.set(x,y,z);m.vel.set(0,0,0);m.vy=0;m.dead=false},
 seul(){for(const w of g.bots){w.dead=true;w.off=1;w.g.visible=false}g.bots[0].dead=false;for(const p of g.portes)g.actionner(p,true);for(let i=0;i<40;i++){m.hp=100;g.zone.r=400;g.step(1/60)}},
 va(x,z,n=420){for(let i=0;i<n;i++){const dx=x-m.p.x,dz=z-m.p.z;if(Math.hypot(dx,dz)<.3){g.key.avance=0;return true}m.yaw=Math.atan2(-dx,-dz);m.pitch=0;g.key.avance=1;m.hp=100;m.dead=false;g.zone.r=400;g.step(1/60)}g.key.avance=0;return false},
 at:()=>m.p.toArray().map(v=>v.toFixed(1)).join(' ')};V_.seul()})()`);
  // la grille des déplacements : presque tout est relié, chaque maison s'ouvre, chaque étal s'atteint
  const nav = await ev(`(()=>{const g=__g,N=230,b=g.blk,a=g.acces,bad=[],c=(x,z)=>(z+115|0)*N+(x+115|0);let l=0,k=0;
 for(let j=10;j<220;j++)for(let i=10;i<220;i++)if(!b[j*N+i]){l++;k+=a[j*N+i]<65535}if(k<l*.985)bad.push(['zones isolées',l,k]);
 for(const t of g.MS.blds){let n=0,r=0;for(let x=t.x-t.nx+1;x<t.x+t.nx-1;x++)for(let z=t.z-t.nz+1;z<t.z+t.nz-1;z++)if(!b[c(x,z)]){n++;r+=a[c(x,z)]<65535}if(r<n*.75)bad.push(['maison fermée',t.nom||'',t.x,t.z,n,r])}
 for(const e of g.MS.etals)if(b[c(e.ax,e.az)]||a[c(e.ax,e.az)]>65534)bad.push(['étal hors d’atteinte',e.x,e.z]);
 for(const [n,x,z] of [['sommet',-4,-89],['belvédère',-35,-97],['pisteurs',40,-60],['lac',86,38],['galerie',-94,33],['patinoire',26,36],['route du sud',5,92],['terrasse du bar',27,-6]])if(b[c(x,z)]||a[c(x,z)]>65534)bad.push([n,'hors d’atteinte']);return bad})()`);
  assert.deepEqual(nav, [], 'déplacements à la station');
  // chaque porte, d'une traite
  const portes = await ev(
    `(()=>{const g=__g,m=g.me,ko=[];for(const p of g.portes){if(p.v.length<2)continue;const X=p.x+p.nx*1.5,Z=p.z+p.nz*1.5;V_.pose(p.x-p.nx*1.5,p.y+.12,p.z-p.nz*1.5);if(!V_.va(X,Z,80))ko.push([p.b.nom||'hall',p.x,p.z,V_.at()])}return ko})()`
  );
  assert.deepEqual(portes, [], 'entrées où l’on accroche');
  // chaque escalier de maison, jusqu'au dernier étage
  const esc = await ev(
    `(()=>{const g=__g,m=g.me,bad=[];for(const t of g.MS.blds){if(!t.esc||!t.esc.length)continue;const [p0]=t.esc[0],y=t.base||0;V_.pose(p0[0],y+.1,p0[1]);for(const [f,e] of t.esc.entries())if(!V_.va(...e[1])||Math.abs(m.p.y-y-3.2-f*3)>.3||f<t.esc.length-1&&!(V_.va(...e[2])&&V_.va(...e[3])&&V_.va(...e[0]))){bad.push([t.nom,t.x,t.z,f,V_.at()]);break}}return bad})()`
  );
  assert.deepEqual(esc, [], 'escaliers de la station');
  // les trois chemins vers le sommet, et quelques détours : [nom, départ, points [x, z]]
  const chemins = await ev(`(()=>{const g=__g,bad=[];for(const [nom,[x,z],...l] of [
 ['la grande piste',[-1,-22],[-2,-38],[-1,-52],[5,-60],[7.5,-68],[16,-76],[9,-85],[4,-87]],
 ['la piste des sapins',[-40,-36],[-50,-46],[-51.5,-55],[-57,-62],[-50,-77],[-38,-86],[-32,-90]],
 ['le chemin de la dameuse',[57,2],[69,-12],[72,-34],[66,-51],[59,-69],[45,-85],[27,-88]],
 ['de la rue au lac',[56,18],[62,30],[70,38],[86,38]],
 ['le ponton',[62.5,49.4],[63.5,51.8],[71,51.8],[74,51.8]],
 ['sous la galerie',[-82,32],[-90,34.4],[-100,34.4],[-107,34]],
 ['dans l’igloo',[-43.5,-17.5],[-43.5,-20.6]],
 ['la terrasse du bar',[22.4,-9.5],[24.6,-9.3],[28.8,-9.4]]
 ]){V_.pose(x,g.H(x,z)+.05,z);if(nom==='dans l’igloo')g.me.cr=true;for(const [i,[X,Z]] of l.entries())if(!V_.va(X,Z,700)){bad.push([nom,i,V_.at(),X+' '+Z]);break}g.me.cr=false}return bad})()`);
  assert.deepEqual(chemins, [], 'chemins de la station');
  // on laisse des traces dans la neige, pas sur la glace ni sur la place ; une nouvelle partie les efface
  const traces =
    await ev(`(()=>{const g=__g,t=g.MS.traces,o=[];const de=(x,z,X,Z)=>{V_.pose(x,g.H(x,z)+.05,z);const n=t.i;V_.va(X,Z,200);return t.i-n};
 o.push(de(10,-28,10,-36)>4,de(20,36,32,36),de(-2,-6,6,4));return o})()`);
  assert.deepEqual(traces, [true, 0, 0], 'les traces de pas');
  // sur la glace, on glisse : lancé, on ne s'arrête pas net
  const glisse =
    await ev(`(()=>{const g=__g,m=g.me,o=[];for(const [x,z] of [[24,36],[10,-30]]){V_.pose(x,g.H(x,z)+.05,z);m.yaw=0;for(let i=0;i<40;i++){g.key.avance=1;m.yaw=1.57;g.step(1/60)}
 g.key.avance=0;const a=m.p.x;for(let i=0;i<60;i++)g.step(1/60);o.push(Math.abs(m.p.x-a))}return o})()`);
  assert.ok(glisse[0] > glisse[1] * 2.5, `on ne glisse pas sur la glace : ${glisse}`);
  // les meubles des maisons
  const rang = await pg.evaluate(plans);
  console.log('plans des maisons de la station, problèmes :', rang.length, process.env.TOUT ? rang.join('\n') : rang.slice(0, 8));
  assert.equal(rang.length, 0);
  // trente secondes avec les quatorze autres : personne sous la carte, et tout le monde bouge
  await go('loot');
  assert.ok(await ev('__g.MS.traces.n===0'), 'les traces de la partie d’avant sont encore là');
  const vie =
    await ev(`(()=>{const g=__g,m=g.me,o={sous:0,nan:0},D=g.bots.map(b=>b.p.clone()),T=g.bots.map(()=>0);for(let i=0;i<900;i++){m.hp=100;m.dead=false;m.p.set(-104,g.H(-104,70)+.05,70);m.vel.set(0,0,0);g.zone.r=400;g.step(1/30);
 g.bots.forEach((b,k)=>{if(b.dead)return;const p=b.p;if(![p.x,p.y,p.z].every(Number.isFinite))o.nan++;if(p.y<g.H(p.x,p.z)-1)o.sous++;T[k]+=Math.hypot(p.x-D[k].x,p.z-D[k].z);D[k].copy(p)})}
 o.pas=T.map(v=>Math.round(v));o.fixes=T.filter(v=>v<6).length;o.vivants=g.bots.filter(b=>!b.dead).length;return o})()`);
  console.log('station, les soldats', JSON.stringify(vie));
  assert.ok(!vie.sous && !vie.nan && vie.fixes < 4, 'les soldats se perdent à la station');
  // l'image : pas plus lourde que le village
  const poids = await ev(
    `(()=>{const g=__g,m=g.me,i=g.ren.info,o=[];g.state='play';for(const [x,z,a] of [[4,13,.3],[6,-86,3.3],[62,34,1.2]]){const y=g.H(x,z);m.p.set(x,y,z);g.cam.position.set(x,y+1.7,z);g.cam.rotation.set(0,a,0,'YXZ');g.cur.tick(.016);i.autoReset=false;i.reset();g.ren.shadowMap.needsUpdate=true;g.draw();o.push([i.render.calls,Math.round(i.render.triangles/1e3)]);i.autoReset=true}return o})()`
  );
  console.log('station, objets et milliers de triangles à dessiner :', JSON.stringify(poids));
  assert.ok(
    poids.every(([c, t]) => c < 620 && t < 1500),
    'la station est trop lourde'
  );
  await vue('52-station');
  // la nuit, puis retour au village sans rien laisser de la station
  await ev('__g.choisirHeure(1)');
  await go('loot');
  const nuit = await ev('[__g.nuit_.on,!!__g.MS.lumieres,__g.MS.lueurs.visible,__g.MS.feux.length>150]');
  assert.deepEqual(nuit, [true, true, true, true], 'la station la nuit');
  await vue('53-station-nuit');
  await ev('__g.choisirHeure(0);__g.choisirCarte(0)');
  await go('loot');
  assert.ok(await ev('__g.cur===__g.MC&&!__g.MS.g.visible&&__g.portes===__g.MC.portes&&!__g.nuit_.on'), 'retour au village');
}
