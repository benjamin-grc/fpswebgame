// Parties entre amis : le vrai serveur, lancé sur cet ordinateur, et plusieurs navigateurs dans la même salle.
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const PORT = 8797,
  SITE = `http://localhost:${PORT}/`,
  dors = t => new Promise(r => setTimeout(r, t));
const srv = spawn('npx', ['wrangler', 'dev', '--port', PORT, '--inspector-port', '0', '--show-interactive-dev-session=false'], {
  cwd: fileURLToPath(new URL('..', import.meta.url)),
  detached: true,
  env: {...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1'}
});
let journal = '';
for (const s of [srv.stdout, srv.stderr]) s.on('data', d => (journal += d));
const arreter = () => {
  try {
    process.kill(-srv.pid);
  } catch {}
};
process.on('exit', arreter);
{
  let pret = false;
  for (let i = 0; i < 120 && !pret; i++) {
    await dors(500);
    pret = await fetch(SITE + 'lib/SkeletonUtils.js').then(
      r => r.ok,
      () => false
    );
  }
  if (!pret) console.log(journal);
  assert.ok(pret, 'le serveur ne démarre pas');
}
const b = await chromium.launch({
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows'
  ]
});
const erreurs = [];
async function page(nom, suite = '') {
  const pg = await (await b.newContext({viewport: {width: 900, height: 600}, locale: 'fr-FR'})).newPage();
  pg.on('pageerror', e => erreurs.push(`${nom} : ${e.stack.slice(0, 600)}`));
  await pg.addInitScript('window.requestAnimationFrame=()=>1');
  await pg.goto(SITE + suite, {waitUntil: 'domcontentloaded'});
  pg.ev = js => pg.evaluate(js);
  pg.attend = async (js, quoi, t = 8000) => {
    for (const fin = Date.now() + t; Date.now() < fin; await dors(60)) if (await pg.ev(js)) return;
    assert.fail(`${nom} : ${quoi}`);
  };
  await pg.attend('!!(window.__g&&__g.SV)', 'le jeu ne se charge pas', 40000);
  // le jeu avance en temps réel, sans dessiner
  pg.entrer = async () => {
    await pg.click('#aEntrer');
    await pg.ev(
      `(()=>{const g=__g;g.soft=true;let l=performance.now();clearInterval(window.mot);window.mot=setInterval(()=>{const t=performance.now(),d=Math.min(.05,(t-l)/1000);l=t;g.step(d);g.reseauTick()},16)})()`
    );
  };
  return pg;
}
// le texte de la mort ne s'écrit qu'à l'image d'après
const mort = (p, re) => p.attend(`__g.me.dead&&${re}.test(document.getElementById('dtx').textContent)`, 'texte de la mort : ' + re);
const autres = '[...__g.net.gens.values()].map(j=>j.nom)';

// 1. le serveur seul : places, refus, noms, débit, étrangers
const p0 = await page('serveur');
const r = await p0.evaluate(async () => {
  const dors = t => new Promise(r => setTimeout(r, t)),
    va = (code, q) =>
      new Promise(r => {
        const w = new WebSocket(`ws://${location.host}/salle/${code}?${new URLSearchParams({v: '1', cle: String(Math.random()), ...q})}`);
        w.lu = [];
        w.onmessage = e => w.lu.push(JSON.parse(e.data));
        w.onclose = e => w.lu.push(['fermé', e.code]);
        w.onopen = () => setTimeout(() => r(w), 120);
      }),
    o = {};
  o.inconnue = (await va('QQQQQ', {mode: 'rejoindre'})).lu[0];
  const a = await va('BCDFG', {mode: 'creer', nom: ' <b>Benjamin</b>\u202e trop long', cle: 'k1'});
  o.a = a.lu[0];
  o.prise = (await va('BCDFG', {mode: 'creer'})).lu[0];
  o.version = (await va('BCDFG', {mode: 'rejoindre', v: '2'})).lu[0];
  const etat = [12, 1, 2, 3, 0.5, 0.1, 0, 4, 1, 1];
  a.send(JSON.stringify(['e', ...etat]));
  a.send(JSON.stringify(['p', 3, 1]));
  for (const m of ['{', '["e","x"]', '["e",1]', '["bienvenue",1]', '["e",1,2,3,null,5,6,7,8,9,1]', 'x'.repeat(5000)]) a.send(m);
  await dors(150);
  const l = [];
  for (let i = 0; i < 5; i++) l.push(await va('BCDFG', {mode: 'rejoindre', nom: 'Léo'}));
  o.b = l[0].lu[0];
  o.noms = a.lu.filter(m => m[0] === 'entre').map(m => m[2]);
  o.pleine = (await va('BCDFG', {mode: 'rejoindre'})).lu[0];
  // la connexion de a lâche : il reprend sa place, personne ne le voit partir
  l[0].lu.length = 0;
  const a2 = await va('BCDFG', {mode: 'retour', nom: 'x', cle: 'k1'});
  o.retour = [a2.lu[0][1], a.lu.at(-1)];
  // coups et morts : le serveur seul compte
  const [b1, c1] = l,
    neuf = () => [a2, b1, c1].forEach(w => (w.lu.length = 0)),
    lu = (w, q) => w.lu.filter(m => q.includes(m[0]));
  neuf();
  a2.send('["h",1,40,0,0,12]');
  a2.send('["h",0,40,0,0,12]'); // sur soi-même
  a2.send('["h",9,40,0,0,12]'); // personne
  a2.send('["h",1,-50,0,0,12]');
  a2.send('["h",1,9999,0,0,12]');
  await dors(150);
  o.touche = lu(c1, 'vm');
  // deux tueurs pour une victime : un seul kill ; la victime, à terre, ne tue plus une seconde après
  neuf();
  a2.send('["h",1,70,1,4,33]');
  c1.send('["h",1,70,0,2,8]');
  await dors(1150);
  b1.send('["h",2,90,0,0,5]');
  b1.send('["t",0,0,1,2,3,0,0,1]');
  await dors(120);
  o.mort = [lu(b1, 'vm'), lu(c1, 'vmt')];
  // de retour, il est à l'abri un court instant, puis redevient une cible
  neuf();
  b1.send('["r"]');
  await dors(100);
  a2.send('["h",1,30,0,0,5]');
  await dors(1600);
  a2.send('["h",1,30,0,0,5]');
  b1.send('["a",500,0]');
  a2.send('["c",42]');
  c1.send('["c",42]');
  await dors(150);
  o.retourAuJeu = [lu(c1, 'rvm'), lu(c1, 'c').length + lu(a2, 'c').length];
  // grenades : lancées et éclatées, sans rien d'inventé ; celle d'un joueur tombé compte encore, plus ses balles
  neuf();
  for (const m of ['["g",0,1,2,3,4,5,6]', '["g",3,1,2,3,4,5,6]', '["g",0,1]', '["b",2,1,2,3]', '["b",0.5,1,2,3]']) a2.send(m);
  c1.send('["c",42,43,44,43]');
  c1.send('["c",45,-1]');
  await dors(1500);
  b1.send('["h",2,30,0,0,5]');
  b1.send('["h",2,30,0,99,5]');
  await dors(100);
  c1.send('["a",30,1]');
  await dors(150);
  o.grenades = [lu(c1, 'gbvm'), lu(a2, 'c')];
  // quinze kills : la partie est finie, plus personne ne se blesse, puis tout repart de zéro
  neuf();
  for (let i = 0; i < 14; i++) {
    b1.send('["r"]');
    await dors(1560);
    a2.send('["h",1,200,0,0,5]');
    await dors(40);
  }
  o.fin = lu(b1, 'mf').slice(-2);
  c1.send('["h",0,200,0,0,5]');
  await dors(100);
  const tard = await va('BCDFG', {mode: 'rejoindre', nom: 'Tard'});
  o.pleineFin = tard.lu[0];
  o.pause = lu(c1, 'vm').length;
  await dors(10200);
  o.suite = lu(c1, 'n');
  o.places = lu(a2, 'n').length;
  l[4].close();
  await dors(200);
  o.sort = lu(b1, ['sort']);
  for (let i = 0; i < 300; i++) a2.send(JSON.stringify(['i', i]));
  await dors(400);
  o.debit = a2.lu.filter(m => m[0] === 'i').length;
  for (const w of [a2, ...l]) w.close();
  await dors(200);
  // une salle vide se rouvre un moment, avec un village rangé
  const nouveau = await va('BCDFG', {mode: 'rejoindre'});
  o.revenu = nouveau.lu[0];
  return o;
});
assert.deepEqual(
  [r.inconnue, r.prise, r.version, r.pleine],
  [
    ['non', 'inconnue'],
    ['non', 'prise'],
    ['non', 'version'],
    ['non', 'pleine']
  ]
);
assert.deepEqual(r.a, ['bienvenue', 0, [], [], [], [0, 0, 100, 0], [15, 0, 0]]);
assert.deepEqual(r.b, [
  'bienvenue',
  1,
  [[0, '<b>Benjamin</b', [12, 1, 2, 3, 0.5, 0.1, 0, 4, 1, 1], 0, 0, 0]],
  [[3, 1]],
  [],
  [0, 0, 100, 0],
  [15, 0, 0]
]);
assert.deepEqual(r.noms, ['Léo', 'Léo 2', 'Léo 3', 'Léo 4', 'Léo 5']);
assert.deepEqual([r.retour[0], r.retour[1]], [0, ['fermé', 4001]]);
assert.deepEqual(r.touche, [['v', 1, 60, 0, 0, 0]], 'un seul de ces coups est honnête');
assert.deepEqual(r.mort, [[['m', 1, 0, 1, 4, 33, 1, 1]], [['m', 1, 0, 1, 4, 33, 1, 1]]]);
assert.deepEqual(r.retourAuJeu, [
  [
    ['r', 1],
    ['v', 1, 70, 0, 0, 0],
    ['m', 1, 1, 0, -1, 0, 0, 2]
  ],
  1
]);
assert.deepEqual(r.grenades, [
  [
    ['g', 0, 0, 1, 2, 3, 4, 5, 6],
    ['b', 0, 2, 1, 2, 3],
    ['v', 2, 70, 1, 0, 99],
    ['v', 2, 40, 2, 0, 99]
  ],
  [['c', 43, 44]]
]);
assert.deepEqual(r.fin, [
  ['m', 1, 0, 0, 0, 5, 15, 16],
  ['f', 0, '<b>Benjamin</b', 10000]
]);
assert.equal(r.pause, 14, 'on se blesse encore après la fin');
assert.deepEqual([r.pleineFin, r.suite, r.places], [['non', 'pleine'], [['n', 1]], 1]);
assert.deepEqual(r.sort, [['sort', 5]], 'les autres ne doivent voir qu’un vrai départ');
assert.ok(r.debit >= 110 && r.debit <= 245, 'débit : ' + r.debit);
assert.deepEqual(r.revenu, ['bienvenue', 0, [], [], [], [0, 0, 100, 0], [15, 1, 0]]);
assert.equal((await fetch(SITE + 'salle/BCDFG')).status, 426);
console.log('serveur : bon');

// 2. du menu à la partie
const A = await page('A');
await A.ev("document.getElementById('amis').open=true");
await A.fill('#aCode', 'zzzzz');
await A.click('#aJoindre');
await A.attend("/Personne/.test(document.getElementById('aDit').textContent)", 'mauvais code sans explication');
// écrire son nom ne met pas en plein écran et ne reprend pas la partie
await A.click('#aNom');
await A.keyboard.type('Poppop');
assert.deepEqual(await A.ev("[document.getElementById('aNom').value,!!document.fullscreenElement,__g.state]"), ['Poppop', false, 'menu']);
await A.fill('#aNom', '<img src=x>');
await A.click('#aCreer');
await A.attend("__g.net.etat==='salle'", 'la salle ne s’ouvre pas');
const code = await A.ev('__g.net.code');
assert.match(code, /^[B-DF-HJ-NP-TV-Z]{5}$/);
assert.ok(A.url().endsWith('#' + code));
const B = await page('B', '#' + code);
assert.equal(await B.ev("getComputedStyle(document.getElementById('aNeuf')).display"), 'none');
await B.fill('#aNom', 'Léo');
await B.press('#aNom', 'Enter');
await B.attend("__g.net.etat==='salle'", 'l’invité n’entre pas');
await A.attend(`${autres}.join()==='Léo'`, 'l’invité n’apparaît pas dans la liste');
await A.entrer();
await B.entrer();
await A.attend('__g.bots[1].g.visible', 'l’ami est invisible');
assert.equal(await A.ev("document.querySelectorAll('#menu img,#hud #feed img,#noms img').length"), 0, 'un nom est lu comme du code');
assert.deepEqual(await A.ev('__g.bots.filter(b=>!b.off).length'), 1, 'des bots traînent');

// 3. ce que fait l'un, l'autre le voit : place, regard, postures, arme
const ecart = `(()=>{const b=__g.bots[1],q=window.vrai;return Math.hypot(b.p.x-q[0],b.p.y-q[1],b.p.z-q[2])})()`;
const memePlace = async () => {
  await A.ev(`window.vrai=${JSON.stringify(await B.ev('__g.me.p.toArray()'))}`);
  await A.attend(`${ecart}<.06`, 'position fausse');
};
await memePlace();
await B.ev('__g.key.avance=1;__g.me.yaw=2;__g.me.pitch=.3');
await dors(700);
await A.attend('__g.bots[1].v.length()>3', 'l’ami ne marche pas');
await B.ev('__g.key.avance=0;__g.press("accroupi");__g.swap(4)');
await dors(900);
await memePlace();
assert.deepEqual(await A.ev('(b=>[b.cr,b.w,+b.yaw.toFixed(1),b.v.length()<.2])(__g.bots[1])'), [1, 4, 2, true]);
// au milieu de la place, l'arme n'a pas de mur devant elle
await B.ev('__g.me.p.set(3,__g.H(3,-8),-8);__g.me.yaw=0;__g.press("allonge");__g.inp.ads=true');
await A.attend('__g.bots[1].ca>.9&&__g.bots[1].vise', 'l’ami ne s’allonge pas');
await A.ev(
  `(()=>{const g=__g,b=g.bots[1].p,m=g.me;m.p.set(b.x+1.6,g.H(b.x+1.6,b.z+1.6),b.z+1.6);m.yaw=Math.atan2(1.6,1.6);m.pitch=-.5;m.vel.set(0,0,0)})()`
);
await dors(500);
assert.equal(await A.ev("document.querySelector('#noms span').style.opacity"), '1', 'pas de nom au-dessus de l’ami');
await A.ev('__g.draw()');
await A.screenshot({path: fileURLToPath(new URL('captures/30-entre-amis.png', import.meta.url)), timeout: 90000});
// la roue des grenades : deux explosives, un fumigène, un flash ; la refermer ne lance rien
await A.ev('__g.grenBas()');
await dors(400);
assert.deepEqual(
  await A.ev(
    "[__g.roue.o,[...document.querySelectorAll('#roue .rq')].map(e=>e.lastChild.textContent).join(),(__g.grenHaut(),__g.roue.o),__g.nades.length]"
  ),
  [true, '×2,×1,×1', false, 0]
);

// 4. la même porte pour tous, y compris pour celui qui arrive après
await A.ev('__g.actionner(__g.portes[7])');
const po = await A.ev('__g.portes[7].but');
await B.attend(`__g.portes[7].but===${po}`, 'porte différente');
const C = await page('C', '#' + code);
await C.fill('#aNom', 'Zoé');
await C.click('#aJoindre');
await C.attend("__g.net.etat==='salle'", 'le troisième n’entre pas');
await C.entrer();
await C.attend(
  `__g.portes[7].but===${po}&&__g.bots[0].g.visible&&__g.bots[1].g.visible&&__g.bots[1].ca>.5`,
  'le troisième ne voit pas la partie telle qu’elle est'
);
assert.equal(await A.ev("document.getElementById('alv').textContent"), '3 joueurs');

// 4 bis. le combat. face(x, z) : A regarde B, à cette place ; coup : une balle, à la place exacte que l'on vise
const place = (p, x, z, vx, vz) =>
    p.ev(
      `(()=>{const g=__g,m=g.me;m.p.set(${x},g.H(${x},${z}),${z});m.vel.set(0,0,0);m.vy=0;m.cr=m.co=false;m.yaw=Math.atan2(${x}-(${vx}),${z}-(${vz}));m.pitch=0;g.inp.ads=false;for(const k in g.key)g.key[k]=0})()`
    ),
  coup = (y, d = 20) =>
    A.ev(
      `(()=>{const g=__g,b=g.bots[1],o=g.cam.position.clone(),c=b.p.clone();c.y+=${y};g.me.shots++;g.bullet(g.me,o,c.sub(o).normalize(),700,${d},o,g.W[0])})()`
    ),
  vies = () => Promise.all([B.ev('__g.me.hp'), B.ev('__g.me.dead')]);
await place(A, 3, -4, 3, -11);
await place(B, 3, -11, 3, -4);
await place(C, 9, -8, 3, -8);
await dors(1700); // l'abri du retour est passé
await memePlace();
await coup(1.15);
await dors(200);
const [v1] = await vies();
assert.ok(v1 > 75 && v1 < 86, 'une balle au corps : ' + v1);
await coup(0.4);
await dors(200);
const [v2] = await vies();
assert.ok(v1 - v2 > 10 && v1 - v2 < 20, 'une balle à la jambe : ' + (v1 - v2));
// la vraie gâchette : la balle, le son et la lueur arrivent chez les autres, qui n'en meurent pas
await C.ev(
  'window.sons=[];const f=__g.A.far;__g.A.far=function(...a){sons.push(a.slice(2));return f.apply(this,a)};window.vues=0;window.gu=setInterval(()=>{vues=Math.max(vues,__g.bul.filter(b=>b.o.net).length)},4)'
);
const c0 = await C.ev('__g.me.hp');
await A.ev('__g.me.yaw+=.5;__g.me.semi=true;__g.press("tir")');
await dors(300);
await A.ev('__g.inp.fire=false;__g.me.yaw-=.5');
assert.deepEqual(await C.ev('[sons,vues,__g.me.hp]'), [[[0, 0]], 1, c0], 'le tir d’un ami');
// à la tête : il tombe, chez tout le monde ; le score suit
await coup(1.68, 40);
await B.attend('__g.me.dead', 'une balle dans la tête ne suffit pas');
await dors(200);
await mort(B, /^Touché par .*img src=x.*, à 7 m/);
for (const p of [A, C]) {
  assert.deepEqual(await p.ev('(b=>[b.dead,b.g.visible,b.net.corps,b.net.d])(__g.bots[1])'), [true, true, true, 1], 'le corps');
  assert.equal(await p.ev("document.querySelector('#sc li b').textContent"), '1');
  assert.match(await p.ev("document.getElementById('feed').innerText"), /tête.*Léo/);
}
assert.deepEqual(await A.ev('[__g.me.k,__g.net.k,__g.slo.f]'), [1, 1, 1], 'pas de ralenti entre amis');
assert.equal(await A.ev("document.querySelectorAll('#hud img:not(#inv img,#roue img)').length"), 0);
// il revient seul, en vie, loin de celui qui l'a eu
await B.attend('!__g.me.dead', 'il ne revient pas');
await dors(500);
const loin = await A.ev('(b=>[!b.dead,b.g.visible,Math.hypot(b.p.x-__g.me.p.x,b.p.z-__g.me.p.z)])(__g.bots[1])');
assert.ok(loin[0] && loin[1] && loin[2] > 18 && loin[2] < 90, 'retour : ' + loin);
await memePlace();
// allongé, il est touché là où on le voit, et pas au-dessus
await place(B, 3, -11, 3, -4);
await B.ev('__g.me.cr=__g.me.co=true');
await dors(1800);
await coup(1.2);
await dors(150);
assert.equal((await vies())[0], 100, 'touché alors que la balle passe au-dessus');
await coup(0.25);
await dors(150);
assert.ok((await vies())[0] < 60, 'allongé, la tête n’est pas là où on la voit');
// ce que l'un casse est cassé pour tous, même pour celui qui arrive ensuite
const bois = await A.ev(
  `(()=>{const g=__g,i=g.MC.bx.findIndex(b=>b.on&&b.br&&b.m==='wood'&&!b.porte&&!b.avec&&!b.ghost&&!b.wall),b=g.MC.bx[i],o=new THREE.Vector3(b.x,b.y+b.hy+.6,b.z);for(let k=0;k<9;k++)g.bullet(g.me,o.clone(),new THREE.Vector3(0,-1,0),300,1,o,g.W[0]);return i})()`
);
await A.attend(`!__g.MC.bx[${bois}].on`, 'le bois résiste');
for (const p of [B, C]) await p.attend(`!__g.MC.bx[${bois}].on`, 'cassé chez l’un, entier chez l’autre');
// une chute se compte aussi
await C.ev('__g.me.p.y+=26');
await C.attend('__g.me.dead', 'une chute de 26 mètres ne fait rien');
await mort(C, /^Mauvaise chute/);
await A.attend('/Zoé est mal tombé/.test(document.getElementById("feed").innerText)', 'la chute n’est pas annoncée');
await C.attend('!__g.me.dead', 'il ne revient pas de sa chute');

// les grenades. lancer(p, sorte, x, y, z) : un vrai lancer ; puis, chez le lanceur seul, on la pose où l'on veut qu'elle éclate
const lancer = async (p, sorte, x, y, z) => {
  await p.ev(`window.pose=[${x},__g.H(${x},${z})+${y},${z}];__g.choisir('${sorte}');__g.grenBas();__g.grenHaut()`);
  for (const q of [A, B, C]) await q.attend('eclats.length>0', sorte + ' : elle n’éclate pas');
  for (const q of [A, B, C])
    assert.deepEqual(await q.ev('[volees.splice(0),__g.nades.length]'), [[[sorte, q !== p]], 0], 'on ne voit pas la grenade d’un ami');
  await dors(250);
  const l = await Promise.all([A, B, C].map(q => q.ev('eclats.splice(0)')));
  assert.equal(l[0].length, 1, sorte + ' : ' + JSON.stringify(l));
  assert.deepEqual([l[1], l[2]], [l[0], l[0]], sorte + ' : pas au même endroit pour tous');
  return l[0][0];
};
for (const p of [A, B, C])
  await p.ev(
    `(()=>{window.eclats=[];window.volees=[];const l=__g.nades,f=l.push;l.push=function(n){volees.push([n.id,n.ami]);if(!n.ami){n.m.position.set(...pose);n.v.set(0,0,0)}return f.call(this,n)};for(const k of ['boom','flash','fumi']){const f=__g.A[k];__g.A[k]=function(p,...r){eclats.push([k,...p.toArray().map(v=>+v.toFixed(1))]);return f.call(this,p,...r)}}})()`
  );
await place(A, 3, -2, 3, -12);
await place(B, 3, -12, 3, -2);
await place(C, 12, -7, 3, -9);
await dors(1800);
const kAvant = await A.ev('__g.net.k');
assert.equal((await lancer(A, 'gren', 3.8, 0.1, -12))[0], 'boom');
await A.attend(`__g.net.k===${kAvant + 1}`, 'une grenade à ses pieds ne le tue pas');
assert.equal(await A.ev("__g.stock('gren')"), 1);
await mort(B, /^Touché par la grenade de .*, à 10 m/);
assert.match(await C.ev("document.getElementById('feed').innerText"), /grenade.*Léo/);
assert.deepEqual(await Promise.all([A, C].map(p => p.ev('__g.me.hp'))), [100, 100], 'blessés de trop loin');
// dans une maison : les mêmes meubles cassés chez tous
const [mx, mz] = await A.ev('(b=>[b.x,b.z])(__g.blds.find(b=>b.esc))');
await lancer(A, 'gren', mx, 0.6, mz);
const enMorceaux = await Promise.all([A, B, C].map(p => p.ev('__g.MC.bx.map((b,i)=>b.on?-1:i).filter(i=>i>=0).join()')));
assert.ok(enMorceaux[0].split(',').length > 4, 'rien de cassé : ' + enMorceaux[0]);
assert.ok(enMorceaux[1] === enMorceaux[0] && enMorceaux[2] === enMorceaux[0], 'maison différente : ' + enMorceaux.join(' | '));
// la fumée : le même nuage pour tous, qui cache aussi les noms
await B.attend('!__g.me.dead', 'il ne revient pas de la grenade');
await place(B, 3, -12, 3, -2);
await dors(600);
const nomB = "[...document.querySelectorAll('#noms span')].find(e=>/^Léo/.test(e.textContent)).style.opacity";
assert.equal(await A.ev(nomB), '1');
await lancer(A, 'fumi', 3, 0.1, -7);
await dors(1600);
const nuages = await Promise.all(
  [A, B, C].map(p => p.ev('__g.nuees.map(c=>c.b.map(b=>[b.r,...b.v.toArray()].map(v=>v.toFixed(2)).join()).join(";")).join("/")'))
);
assert.ok(nuages[0].length > 200 && nuages[1] === nuages[0] && nuages[2] === nuages[0], 'nuages différents');
assert.equal(await A.ev(nomB), '0', 'on lit le nom à travers la fumée');
// le flash : il m'aveugle si je regarde, et les autres me voient sonné
await place(B, 12, -12, 12, -7);
await dors(300);
assert.equal((await lancer(C, 'flash', 12, 1, -10))[0], 'flash');
assert.ok((await B.ev('__g.me.av')) > 0.8, 'le flash d’un ami ne m’aveugle pas');
await A.attend("typeof __g.bots[1].et==='number'", 'on ne voit pas que l’ami est aveuglé');
// sur la sienne
await C.ev('window.moi=__g.me.p.toArray()');
const [cx, , cz] = await C.ev('moi');
await lancer(C, 'gren', cx + 0.5, 0.1, cz);
await mort(C, /^Votre propre explosion/);
assert.equal(await C.ev('__g.net.k'), 0);
assert.match(await A.ev("document.getElementById('feed').innerText"), /Zoé a sauté sur sa grenade/);
await C.attend('!__g.me.dead', 'il ne revient pas de sa grenade');
assert.deepEqual(await C.ev("['gren','fumi','flash'].map(__g.stock)"), [2, 1, 1]);

// 4 ter. la fin : A gagne, tout le monde lit les scores, puis repart de zéro, chacun à sa place et dans un village rangé
await A.ev(
  `(()=>{const g=__g;window.tueur=setInterval(()=>{const b=g.bots[1];if(g.net.fin||b.dead||g.net.gens.get(1).mort)return;g.me.shots++;g.hurt(b,300,g.me,g.me.p,true,'',new THREE.Vector3(0,0,4),20)},100)})()`
);
await B.ev('__g.net.vite=setInterval(()=>{if(__g.me.dead)__g.me.dt=0},50)');
await A.attend('__g.net.k===14', 'les kills ne montent pas', 60000);
assert.match(await C.ev("document.getElementById('feed').innerText"), /plus qu’un kill/);
await C.attend("!document.getElementById('fin').hidden", 'pas d’écran de fin', 20000);
await A.ev('clearInterval(tueur)');
await B.ev('clearInterval(__g.net.vite)');
await dors(200);
assert.equal(await A.ev("document.getElementById('finT').textContent"), 'Vous gagnez !');
const fin = await C.ev(
  "[document.getElementById('finT').textContent,document.getElementById('finL').innerText,document.getElementById('finS').textContent]"
);
assert.equal(fin[0], '<img src=x> gagne');
assert.match(fin[1], /^<img src=x>\s+15 kills\s+0 mort\s/);
assert.match(fin[2], /^Nouvelle partie dans (9|10|8) s$/);
// un nuage en cours ne passe pas dans la partie suivante
await lancer(C, 'fumi', 3, 0.1, -7);
await C.ev('__g.draw()');
await C.screenshot({path: fileURLToPath(new URL('captures/31-fin-de-partie.png', import.meta.url)), timeout: 90000});
for (const p of [A, B, C]) await p.attend('!__g.net.fin&&__g.net.tour===1', 'la partie suivante ne commence pas', 15000);
await dors(700);
for (const p of [A, B, C])
  assert.deepEqual(
    await p.ev(
      `[__g.net.k,__g.me.k,__g.me.hp,__g.me.dead,__g.nuees.length+__g.nades.length,document.getElementById('fin').hidden,__g.MC.bx[${bois}].on,[...__g.net.gens.values()].every(j=>!j.k&&!j.d&&!j.mort&&j.b.g.visible&&!j.b.dead)]`
    ),
    [0, 0, 100, false, 0, true, true, true],
    'nouvelle partie'
  );
const pos = await Promise.all([A, B, C].map(p => p.ev('[__g.me.p.x,__g.me.p.z]')));
for (const [i, j] of [
  [0, 1],
  [0, 2],
  [1, 2]
])
  assert.ok(Math.hypot(pos[i][0] - pos[j][0], pos[i][1] - pos[j][1]) > 25, 'deux joueurs repartent côte à côte : ' + pos.join(' '));

// 5. Échap : la partie continue, on voit les autres bouger et ils nous savent au menu
await A.keyboard.press('Escape');
assert.equal(await A.ev('__g.state'), 'pause');
await B.attend('[...__g.net.gens.values()][0].menu', 'on ne sait pas que l’ami est au menu');
await B.ev('__g.me.cr=__g.me.co=false;__g.me.p.set(3,__g.H(3,-4),-4);__g.me.yaw=0;__g.key.avance=1');
await dors(400);
const x0 = await A.ev('__g.bots[1].p.toArray()');
await dors(900);
assert.ok(await A.ev(`Math.hypot(__g.bots[1].p.x-(${x0[0]}),__g.bots[1].p.z-(${x0[2]}))>.8`), 'tout se fige en pause');
await B.ev('__g.key.avance=0');
await A.click('#res');
await A.ev('__g.soft=true');

// 6. la connexion lâche, puis revient : même place, même score, et les autres n'ont rien vu
await dors(1000);
await A.ev(`__g.hurt(__g.bots[1],300,__g.me,__g.me.p,true,'',new THREE.Vector3(0,0,4),20)`);
await A.attend('__g.net.k===1', 'le kill ne compte pas');
await B.attend('__g.me.dead', 'pas de mort');
await B.attend('!__g.me.dead', 'pas de retour');
await dors(500);
await C.ev(
  'window.partis=[];new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(n=>partis.push(n.textContent)))).observe(document.getElementById("feed"),{childList:true})'
);
// (et comme si une nouvelle partie avait commencé pendant ce temps-là)
await A.ev('__g.net.tour=0;__g.net.ws.onclose();__g.net.ws=null');
assert.equal(await A.ev('__g.net.etat'), 'coupe');
await A.attend("__g.net.etat==='salle'", 'la connexion ne revient pas');
assert.deepEqual(await A.ev('[__g.net.id,__g.net.k,__g.net.tour]'), [0, 1, 1], 'place ou score perdus');
await memePlace();
assert.deepEqual(await C.ev('partis'), []);
// un ami s'en va : son corps et son nom disparaissent
await C.ev("document.getElementById('aQuitter').click()");
await A.attend(`${autres}.join()==='Léo'`, 'l’ami parti reste là');
assert.deepEqual(await A.ev("[__g.bots[2].g.visible,document.querySelectorAll('#noms span').length]"), [false, 1]);
assert.deepEqual(await C.ev("[__g.state,location.hash,document.getElementById('hud').hidden]"), ['menu', '', true]);

// 7. passer au solo quitte la salle, avec ses quatorze bots ; en sortir ne laisse rien
await A.ev("__g.soft=true;__g.go('loot');__g.soft=true");
await B.attend(`${autres}.length===0`, 'parti en solo, il reste dans la salle');
assert.deepEqual(
  await A.ev("[__g.net.etat,__g.bots.filter(b=>!b.off&&!b.dead&&!b.net).length,document.getElementById('noms').childElementCount]"),
  ['hors', 14, 0]
);
// hors du site, on dit où aller
const D = await page('D');
await D.setContent(`<iframe src="${SITE}" width="800" height="500"></iframe>`);
await dors(300);
const cadre = D.frames()[1];
for (let i = 0; i < 200 && !(await cadre.evaluate('!!window.__g').catch(() => false)); i++) await dors(200);
assert.deepEqual(await cadre.evaluate("[document.getElementById('aIci').hidden,document.getElementById('aAilleurs').hidden]"), [
  true,
  false
]);

assert.deepEqual(erreurs, []);
await b.close();
arreter();
console.log('parties entre amis : bon');
process.exit(0);
