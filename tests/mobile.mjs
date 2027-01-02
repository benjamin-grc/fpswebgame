// Sur téléphone : rien ne se chevauche, tout se touche, et l'on joue avec de vrais doigts (ceux du navigateur, pas des appels au jeu).
import {chromium} from 'playwright';
import {existsSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const D = fileURLToPath(new URL('../dist', import.meta.url)),
  out = fileURLToPath(new URL('captures/', import.meta.url));
mkdirSync(out, {recursive: true});
const b = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
});
const erreurs = [];
async function telephone(width, height, langue = 'fr') {
  const cx = await b.newContext({
      viewport: {width, height},
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
      locale: langue === 'en' ? 'en-US' : 'fr-FR'
    }),
    pg = await cx.newPage(),
    nom = `${width} × ${height} ${langue}`;
  pg.setDefaultTimeout(180000);
  pg.on('pageerror', e => erreurs.push(`${nom} : ${e.stack.slice(0, 600)}`));
  await pg.route('**/*', r => {
    const u = new URL(r.request().url()),
      p = u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname;
    return existsSync(D + p) ? r.fulfill({path: D + p}) : r.abort();
  });
  await pg.addInitScript('window.requestAnimationFrame=()=>1');
  await pg.goto('http://jeu.test/' + (langue === 'en' ? 'en/' : ''), {waitUntil: 'domcontentloaded'});
  await pg.waitForFunction('window.__g&&window.__g.SV');
  const ev = s => pg.evaluate(s),
    cdp = await cx.newCDPSession(pg),
    doigts = new Map(),
    envoi = (type, sans) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: [...doigts].filter(([k]) => k !== sans).map(([id, [x, y]]) => ({id, x, y}))
      });
  return {
    nom,
    pg,
    ev,
    pas: n => ev(`for(let i=0;i<${n};i++){__g.doigts(1/60);__g.step(1/60)}`),
    dessin: async n => {
      await ev('__g.draw()');
      await pg.screenshot({path: `${out}${n}.png`, timeout: 120000});
    },
    async pose(id, x, y) {
      doigts.set(id, [x, y]);
      await envoi('touchStart');
    },
    async va(id, x, y, n = 6) {
      const [a, c] = doigts.get(id);
      for (let i = 1; i <= n; i++) {
        doigts.set(id, [a + ((x - a) * i) / n, c + ((y - c) * i) / n]);
        await envoi('touchMove');
      }
    },
    async leve(id) {
      doigts.delete(id);
      await envoi('touchEnd');
    },
    centre: id =>
      ev(`(()=>{const r=document.getElementById('${id}').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`),
    fermer: () => cx.close()
  };
}
// tout ce qui est à l'écran : dans l'écran, assez gros pour un pouce, et rien l'un sur l'autre
const ENCOMBRE = `(()=>{const W=innerWidth,H=innerHeight,pb=[],l=[],vu=e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
 for(const e of [...document.querySelectorAll('#touch button'),...document.querySelectorAll('#haut>div'),document.getElementById('stick'),document.getElementById('carte'),document.getElementById('vie'),document.getElementById('inv'),document.getElementById('mun'),document.getElementById('tip'),document.getElementById('tTourne'),...document.querySelectorAll('#tLecon p')]){
  if(!vu(e)||(!e.textContent&&/^(tip|mun|inv)$/.test(e.id)))continue;const r=e.getBoundingClientRect();if(r.width<2)continue;l.push([e.id||e.textContent,r,e.matches('button')]);
  if(r.left<-1||r.top<-1||r.right>W+1||r.bottom>H+1)pb.push((e.id||e.textContent)+' sort de l’écran');
  if(e.matches('button')&&min_(r)<36)pb.push(e.id+' trop petit : '+min_(r).toFixed(0))}
 function min_(r){return Math.min(r.width,r.height)}
 for(let i=0;i<l.length;i++)for(let j=0;j<i;j++){const [a,r]=l[i],[c,q]=l[j],x=Math.min(r.right,q.right)-Math.max(r.left,q.left),y=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top);if(x>6&&y>6)pb.push(a+' sur '+c+' ('+x.toFixed(0)+' × '+y.toFixed(0)+')')}
 return pb})()`;
const tailles = [
  [844, 390],
  [932, 430],
  [667, 375],
  [568, 320],
  [1024, 768],
  [390, 844],
  [390, 660], // dans le navigateur d'une autre application, la hauteur est mangée
  [360, 640],
  [768, 1024]
];
for (const [w, h] of tailles) {
  const T = await telephone(w, h, w === 667 || w === 360 ? 'en' : 'fr');
  await T.pg.tap('#play');
  assert.equal(await T.ev('__g.state'), 'play', T.nom);
  await T.ev('for(const b of __g.bots)b.off=1;__g.zone.r=400');
  await T.pas(3);
  assert.ok(await T.ev("!document.getElementById('tLecon').hidden"), T.nom + ' : la première fois, on explique');
  const depart = await T.ev(ENCOMBRE);
  await T.ev("__g.tact.lecon=0;document.getElementById('tLecon').hidden=true");
  // tout ce qui peut s'afficher à la fois : blessé, des soins, des grenades, une arme aux pieds, de l'argent
  await T.ev(
    `(()=>{const g=__g,m=g.me;m.hp=40;m.ar=50;m.med=2;m.fric=1250;m.sac.push({id:'gren',n:0});m.inv=[0,2];m.am[0]={m:24,r:190};m.wi=0;g.addW(5,m.p.x-Math.sin(m.yaw)*1.2,m.p.z-Math.cos(m.yaw)*1.2,2,{y:m.p.y})})()`
  );
  await T.pas(40);
  assert.ok(await T.ev("!document.getElementById('tAgir').hidden&&!document.getElementById('tSoin').hidden"), T.nom + ' : boutons absents');
  await T.dessin(`70-mobile-${w}x${h}`);
  assert.deepEqual([depart, await T.ev(ENCOMBRE)], [[], []], T.nom);
  await T.fermer();
}
console.log('téléphones, disposition : bon');
// une partie jouée au doigt
for (const [w, h] of [
  [844, 390],
  [390, 760]
]) {
  const T = await telephone(w, h),
    {ev, pas, pose, va, leve, centre} = T;
  await T.pg.tap('#play');
  assert.equal(await ev('__g.W[__g.me.wi].name'), 'Pistolet P-11', 'au doigt, on part armé');
  // de la place devant soi, et personne
  await ev(
    `(()=>{const g=__g,m=g.me;for(const b of g.bots)b.off=1;g.zone.r=400;m.p.set(0,g.H(0,30),30);m.yaw=0;m.vel.set(0,0,0);g.step(1/60)})()`
  );
  const ou = () => ev('[__g.me.p.x,__g.me.p.z,__g.me.yaw]'),
    a = await ou();
  // le manche naît sous le pouce ; poussé à fond, on court
  await pose(1, 110, h - 130);
  await va(1, 110, h - 130 - 75);
  await pas(60);
  const c = await ou();
  assert.ok(a[1] - c[1] > 4.5 && Math.abs(c[0] - a[0]) < 0.6, 'le manche ne fait pas courir ' + [a, c]);
  // l'autre pouce regarde pendant ce temps
  await pose(2, w * 0.75, h * 0.4);
  await va(2, w * 0.75 + 60, h * 0.4);
  await pas(2);
  const d = await ou();
  assert.ok(c[2] - d[2] > 0.15 && c[2] - d[2] < 1.6, 'le regard ne suit pas le doigt ' + (c[2] - d[2]));
  await pas(2);
  await leve(2);
  await leve(1);
  await pas(40);
  assert.ok(await ev('Math.hypot(__g.me.vel.x,__g.me.vel.z)<.1'), 'on ne s’arrête pas');
  // viser, tirer en glissant, s'accroupir puis s'allonger, sauter
  const [vx, vy] = await centre('tVise');
  await pose(3, vx, vy);
  await leve(3);
  await pas(40);
  assert.ok(await ev("__g.me.ads>.9&&document.getElementById('tVise').classList.contains('on')"), 'viser');
  const [tx, ty] = await centre('tTir'),
    avant = await ev('[__g.me.am[__g.me.wi].m,__g.me.yaw]');
  await pose(4, tx, ty);
  await va(4, tx - 40, ty);
  await pas(3);
  await leve(4);
  const apres = await ev('[__g.me.am[__g.me.wi].m,__g.me.yaw,__g.inp.fire]');
  assert.ok(apres[0] === avant[0] - 1 && apres[1] > avant[1] + 0.02 && !apres[2], 'tirer en glissant ' + [avant, apres]);
  const [ax, ay] = await centre('tAccr');
  await pose(5, ax, ay);
  await leve(5);
  assert.equal(await ev('!!__g.me.cr+"/"+!!__g.me.co'), 'true/false', 's’accroupir');
  await pose(5, ax, ay);
  await leve(5);
  await pose(5, ax, ay);
  await T.pg.waitForTimeout(450);
  await leve(5);
  assert.ok(await ev('!!__g.me.co'), 'tenu, on s’allonge');
  const [sx, sy] = await centre('tSaut');
  await pose(6, sx, sy);
  await leve(6);
  await pas(60);
  assert.ok(await ev('!__g.me.co'), 'sauter relève');
  // un ennemi dans le viseur : l'arme tire seule, se recharge seule, et le coup compte
  const duel = await ev(
    `(()=>{const g=__g,m=g.me,b=g.bots[0];g.inp.ads=false;m.cr=false;m.p.set(0,g.H(0,30),30);m.yaw=.02;m.pitch=-.03;m.am[m.wi]={m:2,r:30};b.off=0;b.dead=false;b.think=()=>{};b.spawn(0,18);b.dummy=1;b.hp=900;b.ar=0;let rel=0;const s=m.shots;
     for(let i=0;i<420;i++){g.doigts(1/60);g.step(1/60);b.p.set(0,g.H(0,18),18);if(m.rel)rel=1}return {tirs:m.shots-s,hp:b.hp,rel}})()`
  );
  assert.ok(duel.tirs > 4 && duel.hp < 800 && duel.rel, 'le tir tout seul ' + JSON.stringify(duel));
  // le réglage l'arrête
  assert.equal(
    await ev(
      `(()=>{const g=__g,m=g.me,b=g.bots[0];g.cfg.auto=0;m.am[m.wi].m=10;const s=m.shots;for(let i=0;i<60;i++){g.doigts(1/60);g.step(1/60);b.p.set(0,g.H(0,18),18)}g.cfg.auto=1;b.off=1;return m.shots-s})()`
    ),
    0,
    'le tir tout seul ne s’éteint pas'
  );
  // une arme par terre : la place est libre, on la prend en passant
  assert.ok(
    await ev(
      `(()=>{const g=__g,m=g.me;m.inv=[2,-1];g.addW(5,m.p.x+.5,m.p.z,1,{y:m.p.y});for(let i=0;i<60;i++){g.doigts(1/60);g.step(1/60)}return m.inv.includes(5)})()`
    ),
    'on ne ramasse pas en passant'
  );
  // plus de place : le bouton le propose, et l'on change
  await ev(`(()=>{const g=__g,m=g.me;g.addW(4,m.p.x+.5,m.p.z,2,{y:m.p.y})})()`);
  await pas(60);
  assert.match(await ev("document.getElementById('tAgir').hidden?'':document.getElementById('tAgir').textContent"), /^Prendre : PM K-5/);
  await T.pg.tap('#tAgir');
  await pas(40);
  assert.ok(await ev('__g.me.inv.includes(4)'), 'le bouton ne prend pas');
  // changer d'arme, le sac, la pause
  const main = await ev('__g.me.wi');
  await T.pg.tap('#tArme');
  await pas(40);
  assert.notEqual(await ev('__g.me.wi'), main, 'changer d’arme');
  await T.pg.tap('#tSac');
  await ev('__g.step(1/60)');
  await T.pg.screenshot({path: `${out}71-mobile-sac-${w}.png`});
  assert.ok(await ev("!document.getElementById('sacoche').hidden&&document.getElementById('touch').hidden"), 'le sac');
  await T.pg.tap('#sFermer');
  await T.pg.tap('#tPause');
  assert.equal(await ev('__g.state'), 'pause');
  await T.pg.screenshot({path: `${out}72-mobile-pause-${w}.png`});
  await T.pg.tap('#res');
  assert.equal(await ev('__g.state'), 'play');
  // un appel : la partie attend
  await ev(
    "Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))"
  );
  assert.equal(await ev('__g.state'), 'pause', 'la partie continue sans nous');
  await T.fermer();
}
console.log('téléphones, une partie au doigt : bon');
assert.deepEqual(erreurs, []);
await b.close();
