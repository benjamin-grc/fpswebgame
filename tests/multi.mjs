// Parties entre amis : le vrai serveur, lancé sur cet ordinateur, et plusieurs navigateurs dans la même salle.
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';

const PORT = 8797,
  SITE = `http://localhost:${PORT}/`,
  dors = t => new Promise(r => setTimeout(r, t));
// le serveur repart de rien : une partie laissée ouverte par un essai interrompu fausserait le suivant
const MEMOIRE = mkdtempSync(tmpdir() + '/salles-');
const srv = spawn(
  'npx',
  ['wrangler', 'dev', '--port', PORT, '--inspector-port', '0', '--show-interactive-dev-session=false', '--persist-to', MEMOIRE],
  {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    detached: true,
    env: {...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1'}
  }
);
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
// les pages du site : elles s'ouvrent, tiennent sur un téléphone, et aucun de leurs liens ne mène nulle part
{
  const p = await b.newPage({viewport: {width: 360, height: 700}});
  for (const [n, code] of [
    ['a-propos', 200],
    ['mentions-legales', 200],
    ['vie-privee', 200],
    ['en/about', 200],
    ['en/legal', 200],
    ['en/privacy', 200],
    ['en/nothing/here', 404],
    ['rien/du/tout', 404]
  ]) {
    assert.equal((await p.goto(SITE + n)).status(), code, n);
    const [large, liens, texte] = await p.evaluate(() => [
      document.documentElement.scrollWidth,
      [...document.querySelectorAll('a,link[rel*=icon]')].map(a => a.href),
      document.body.innerText
    ]);
    assert.ok(large <= 360, `${n} déborde : ${large}`);
    assert.match(texte, /© 2026-2027 Tetrazz/);
    assert.doesNotMatch(texte, /CONTACT|BASE|undefined/);
    for (const u of new Set(liens.filter(u => u.startsWith(SITE)))) assert.ok((await fetch(u)).ok, `${n} : lien mort, ${u}`);
  }
  for (const f of ['robots.txt', 'sitemap.xml']) assert.match(await (await fetch(SITE + f)).text(), /tetrazz\.com/);
  await p.close();
  console.log('pages du site : bon');
}
const erreurs = [];
async function page(nom, suite = '') {
  const pg = await (await b.newContext({viewport: {width: 900, height: 600}, locale: 'fr-FR'})).newPage();
  pg.on('pageerror', e => erreurs.push(`${nom} : ${e.stack.slice(0, 600)}`));
  await pg.addInitScript('window.requestAnimationFrame=()=>1');
  // la première page est longue à venir sur une petite machine sans carte graphique
  await pg.goto(SITE + suite, {waitUntil: 'domcontentloaded', timeout: 180000});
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
  for (const m of ['["g",0,1,2,3,4,5,6]', '["g",4,1,2,3,4,5,6]', '["g",0,1]', '["b",2,1,2,3]', '["b",0.5,1,2,3]']) a2.send(m);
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
  o.suite = lu(c1, 'n').map(m => [m[0], m[1], m[2] > 0]);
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
  // celui qui a créé la partie envoie le lien et ne touche plus à rien : Cloudflare endort la salle, qui doit se réveiller la même
  const hote = await va('WXZBC', {mode: 'creer', butin: '1', nuit: '1', ville: '1'});
  await dors(13000);
  o.reveil = [hote.lu[0][6], (await va('WXZBC', {mode: 'rejoindre'})).lu[0][6]];
  hote.close();
  // l'expérience d'un joueur : lue, augmentée, effacée ; une demande répétée ne compte qu'une fois
  {
    const url = '/reserve/' + Array.from({length: 16}, () => 'BCDFGHJK'[Math.floor(Math.random() * 8)]).join(''),
      q = async c => {
        const r = await fetch(url, {method: 'POST', body: typeof c === 'string' ? c : JSON.stringify(c)});
        return [r.status, await r.json()];
      };
    o.niveau = [];
    for (const c of [{}, {op: 'a', x: 120}, {op: 'a', x: 120}, {op: 'b', x: 30.4}, {}, {efface: 1}, {}]) o.niveau.push(await q(c));
    o.refus = (await Promise.all(['{', '7', {op: 'c', x: -5}, {op: 'c', x: '5'}, {op: 'c', x: 1e6}, {x: 5}, 'x'.repeat(7e4)].map(q))).map(
      r => r[0]
    );
    o.lire = (await fetch(url)).status;
  }
  // le butin : un objet n'est qu'à un seul, l'armure protège, et la vie ne revient pas toute seule
  const [x, y] = [await va('GHJKL', {mode: 'creer', butin: '1'}), await va('GHJKL', {mode: 'rejoindre'})],
    dit = (w, ...l) => l.forEach(m => w.send(JSON.stringify(m))),
    arme = [0, 5, 12, 2, 1.5, 0, -3.25, 1, 4, 9];
  o.butin = [x.lu[0][6][3], y.lu[0][6][3], x.lu[0][6][4] === y.lu[0][6][4]];
  dit(x, ['q', 7], ['q', 7], ['q', -1], ['q', 1.5], ['q', 10000], ['o', ...arme], ['o', 1, 2], ['o', ...arme, 1, 2, 3, 4, 5, 6, 7]);
  await dors(120);
  dit(y, ['q', 7], ['q', 10000], ['q', 10000], ['s', 1]);
  await dors(120);
  dit(x, ['h', 1, 40, 0, 0, 5]);
  await dors(5700);
  dit(x, ['h', 1, 40, 0, 0, 5]);
  await dors(120);
  dit(y, ['s', 0]);
  await dors(120);
  o.objets = y.lu.filter(m => 'qosv'.includes(m[0]));
  dit(x, ['h', 1, 300, 0, 0, 5]);
  await dors(120);
  dit(y, ['q', 8], ['o', ...arme]);
  await dors(120);
  o.aTerre = [x.lu.filter(m => m[0] === 'q' && m[1] === 8).length, (await va('GHJKL', {mode: 'rejoindre'})).lu[0][7]];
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
// la graine du butin est tirée au hasard
const sansGraine = m => {
  const [g] = m[6].splice(4, 1);
  assert.equal(m[6].pop(), 0, 'sans l’avoir demandé, on est au village');
  assert.equal(m[6].pop(), 0, 'sans l’avoir demandé, il fait jour');
  assert.ok(Number.isInteger(g) && g > 0 && g < 2 ** 31, 'graine : ' + g);
  return m;
};
assert.deepEqual(sansGraine(r.a), ['bienvenue', 0, [], [], [], [0, 0, 100, 0, 0], [15, 0, 0, 0], [[], []]]);
assert.deepEqual(sansGraine(r.b), [
  'bienvenue',
  1,
  [[0, '<b>Benjamin</b', [12, 1, 2, 3, 0.5, 0.1, 0, 4, 1, 1], 0, 0, 0, 0, []]],
  [[3, 1]],
  [],
  [0, 0, 100, 0, 0],
  [15, 0, 0, 0],
  [[], []]
]);
assert.deepEqual(r.noms, ['Léo', 'Léo 2', 'Léo 3', 'Léo 4', 'Léo 5']);
assert.deepEqual(r.reveil[1], r.reveil[0], 'la salle a oublié sa partie pendant son sommeil');
assert.deepEqual([r.retour[0], r.retour[1]], [0, ['fermé', 4001]]);
assert.deepEqual(r.touche, [['v', 1, 60, 0, 0, 0, 0]], 'un seul de ces coups est honnête');
assert.deepEqual(r.mort, [[['m', 1, 0, 1, 4, 33, 1, 1]], [['m', 1, 0, 1, 4, 33, 1, 1]]]);
assert.deepEqual(r.retourAuJeu, [
  [
    ['r', 1],
    ['v', 1, 70, 0, 0, 0, 0],
    ['m', 1, 1, 0, -1, 0, 0, 2]
  ],
  1
]);
assert.deepEqual(r.grenades, [
  [
    ['g', 0, 0, 1, 2, 3, 4, 5, 6],
    ['b', 0, 2, 1, 2, 3],
    ['v', 2, 70, 1, 0, 99, 0],
    ['v', 2, 40, 2, 0, 99, 0]
  ],
  [['c', 43, 44]]
]);
assert.deepEqual(r.fin, [
  ['m', 1, 0, 0, 0, 5, 15, 16],
  ['f', 0, '<b>Benjamin</b', 10000]
]);
assert.equal(r.pause, 14, 'on se blesse encore après la fin');
assert.deepEqual([r.pleineFin, r.suite, r.places], [['non', 'pleine'], [['n', 1, true]], 1]);
assert.deepEqual(r.sort, [['sort', 5]], 'les autres ne doivent voir qu’un vrai départ');
assert.ok(r.debit >= 110 && r.debit <= 245, 'débit : ' + r.debit);
assert.deepEqual(sansGraine(r.revenu), ['bienvenue', 0, [], [], [], [0, 0, 100, 0, 0], [15, 1, 0, 0], [[], []]]);
{
  const arme = [0, 5, 12, 2, 1.5, 0, -3.25, 1, 4, 9];
  assert.deepEqual(r.butin, [1, 1, true]);
  assert.deepEqual(r.objets, [
    ['q', 7, 0],
    ['o', 10000, 0, ...arme],
    ['q', 10000, 1],
    ['s', 100, 50],
    ['v', 1, 86, 0, 0, 0, 24],
    ['v', 1, 70, 0, 0, 0, 0],
    ['s', 100, 0]
  ]);
  assert.deepEqual(r.aTerre, [0, [[7], [[10001, ...arme]]]]);
}
assert.deepEqual(
  r.niveau,
  [
    [0, 0],
    [1, 120],
    [1, 120],
    [2, 150],
    [2, 150],
    [0, 0],
    [0, 0]
  ].map(([v, x]) => [200, {v, x}])
);
assert.deepEqual([r.refus, r.lire], [[400, 400, 400, 400, 400, 400, 400], 403]);
assert.equal(
  (await fetch(SITE + 'reserve/BCDFGHJKLMNPQRST', {method: 'POST', body: '{}'})).status,
  403,
  'le niveau d’un joueur est ouvert aux autres sites'
);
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
await A.click('label:has(#aTout)');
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
assert.equal(await A.ev("document.querySelectorAll('#aGens img,#aDit img,#feed img,#sc img').length"), 0, 'un nom est lu comme du code');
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
// rien ne trahit l'autre joueur : son nom n'est que dans la liste des scores
const ecran = p =>
  p.ev("[...document.getElementById('hud').children].filter(e=>!['sc','feed'].includes(e.id)).map(e=>e.innerText||'').join(' ')");
assert.ok(!/Léo/.test(await ecran(A)), 'son pseudo se lit à l’écran');
await A.ev('__g.draw()');
await A.screenshot({path: fileURLToPath(new URL('captures/30-entre-amis.png', import.meta.url)), timeout: 90000});
// le skin de son arme se voit dans ses mains, qu'il le choisisse en pleine partie ou avant notre arrivée (plus bas, avec C)
const dansSesMains = (k, i) =>
  `(b=>Object.entries(b.arsen).filter(([,m])=>m.visible).map(([c])=>c).join()==='o${i}'+(__g.MOTIFS[((b.net.hab||{})[${i}]||0)-1]||{id:''}).id&&b.net.hab&&b.net.hab[${i}])(__g.bots[${k}])`;
await B.ev("__g.coll.s['4vit']=1;__g.porter(4,'vit')");
const vitrail = await B.ev("__g.MOTIFS.find(m=>m.id==='vit').num");
await A.attend(`${dansSesMains(1, 4)}===${vitrail}`, 'le skin de l’ami ne se voit pas');
await A.ev('__g.draw()');
await A.screenshot({path: fileURLToPath(new URL('captures/31-skin-ami.png', import.meta.url)), timeout: 90000});
// son couteau a la forme de son skin, et l'on voit partir ses coups
await B.ev("__g.coll.s['17moi']=1;__g.porter(17,'moi');__g.swap(17)");
await A.attend(
  "(b=>b.w===17&&Object.entries(b.arsen).filter(([,m])=>m.visible).map(([c])=>c).join()==='o17moi')(__g.bots[1])",
  'le couteau de l’ami ne se voit pas'
);
await A.ev('window.cp_=0;window.vu_=setInterval(()=>{cp_=Math.max(cp_,__g.bots[1].cp||0)},15)');
await B.ev("__g.press('tir');setTimeout(()=>{__g.inp.fire=false},60)");
await A.attend('cp_>.1', 'le coup de couteau de l’ami ne se voit pas');
await A.ev('clearInterval(vu_)');
await B.ev('__g.swap(4)');
await A.attend(`${dansSesMains(1, 4)}===${vitrail}`, 'il a rangé son couteau');
// la roue : deux explosives, un fumigène, un flash, une fusée ; la refermer ne lance rien
await A.ev('__g.grenBas()');
await dors(400);
assert.deepEqual(
  await A.ev(
    "[__g.roue.o,[...document.querySelectorAll('#roue .rq')].map(e=>e.lastChild.textContent).join(),(__g.grenHaut(),__g.roue.o),__g.nades.length]"
  ),
  [true, '×2,×1,×1,×1', false, 0]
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
await C.attend(`${dansSesMains(1, 4)}===${vitrail}`, 'celui qui arrive ne voit pas les skins');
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
  assert.match(await p.ev('__g.lireJournal()'), /tête.*Léo/);
}
assert.deepEqual(await A.ev('[__g.me.k,__g.net.k,__g.slo.f]'), [1, 1, 1], 'pas de ralenti entre amis');
// un carton annonce qui il a eu, et c'est tout : ni dégâts, ni nom au-dessus des têtes
const carton = await A.ev("(c=>[c.querySelector('b').textContent,c.innerText.replace(/\\s+/g,' ')])(document.getElementById('tue'))");
assert.match(carton.join(), /Léo.*,.*En pleine tête/, 'carton');
await A.ev("document.getElementById('tue').replaceChildren()");
// (la prime du kill, elle, est dite : 150 F, et 50 de plus pour la tête)
const vu_ = await ecran(A);
assert.match(vu_, /\+200 F/, 'la prime ne se voit pas');
assert.ok(!/Léo|\+\d/.test(vu_.replace('+200 F', '')), 'le coup s’affiche à l’écran');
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
await A.attend('/Zoé est mal tombé/.test(__g.lireJournal())', 'la chute n’est pas annoncée');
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
    `(()=>{window.eclats=[];window.volees=[];const l=__g.nades,f=l.push;l.push=function(n){volees.push([n.id,n.ami]);if(!n.ami){n.m.position.set(...pose);n.v.set(0,0,0)}return f.call(this,n)};for(const k of ['boom','flash','fumi','fusee_']){const f=__g.A[k];__g.A[k]=function(p,...r){eclats.push([k,...p.toArray().map(v=>+v.toFixed(1))]);return f.call(this,p,...r)}}})()`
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
assert.match(await C.ev('__g.lireJournal()'), /grenade.*Léo/);
assert.deepEqual(await Promise.all([A, C].map(p => p.ev('__g.me.hp'))), [100, 100], 'blessés de trop loin');
// dans une maison : les mêmes meubles cassés chez tous
const [mx, mz] = await A.ev('(b=>[b.x,b.z])(__g.blds.find(b=>b.esc))');
await lancer(A, 'gren', mx, 0.6, mz);
const enMorceaux = await Promise.all([A, B, C].map(p => p.ev('__g.MC.bx.map((b,i)=>b.on?-1:i).filter(i=>i>=0).join()')));
assert.ok(enMorceaux[0].split(',').length > 4, 'rien de cassé : ' + enMorceaux[0]);
assert.ok(enMorceaux[1] === enMorceaux[0] && enMorceaux[2] === enMorceaux[0], 'maison différente : ' + enMorceaux.join(' | '));
// la fumée : le même nuage pour tous, où qu'il soit
await B.attend('!__g.me.dead', 'il ne revient pas de la grenade');
await place(B, 3, -12, 3, -2);
await dors(600);
await lancer(A, 'fumi', 3, 0.1, -7);
await dors(1600);
const nuages = await Promise.all(
  [A, B, C].map(p => p.ev('__g.nuees.map(c=>c.b.map(b=>[b.r,...b.v.toArray()].map(v=>v.toFixed(2)).join()).join(";")).join("/")'))
);
assert.ok(nuages[0].length > 200 && nuages[1] === nuages[0] && nuages[2] === nuages[0], 'nuages différents');
// le flash : il m'aveugle si je regarde, et les autres me voient sonné
await place(B, 12, -12, 12, -7);
await dors(300);
assert.equal((await lancer(C, 'flash', 12, 1, -10))[0], 'flash');
assert.ok((await B.ev('__g.me.av')) > 0.8, 'le flash d’un ami ne m’aveugle pas');
await A.attend("typeof __g.bots[1].et==='number'", 'on ne voit pas que l’ami est aveuglé');
// la fusée éclairante : son tireur voit qui est dessous, et celui-là est prévenu ; les autres, rien
await place(B, 3, -12, 3, -2);
await place(C, 3, 40, 3, 30);
await dors(300);
assert.equal((await lancer(A, 'fusee', 3, 9, -8))[0], 'fusee_');
await A.attend('!!__g.bots[0].rep||!!__g.bots[1].rep', 'la fusée ne montre personne');
assert.match(await A.ev('__g.bots.filter(b=>b.rep).map(b=>b.name).join()'), /^[^,]*Léo[^,]*$/, 'la fusée montre quelqu’un d’autre');
await B.attend("!document.getElementById('repere').hidden", 'on ne sait pas qu’on est éclairé');
assert.ok(await A.ev("document.getElementById('repere').hidden"), 'le tireur se croit éclairé');
assert.equal(await B.ev('__g.bots.some(b=>b.rep)'), false, 'la fusée d’un autre me montre quelqu’un');
// sur la sienne
await C.ev('window.moi=__g.me.p.toArray()');
const [cx, , cz] = await C.ev('moi');
await lancer(C, 'gren', cx + 0.5, 0.1, cz);
await mort(C, /^Votre propre explosion/);
assert.equal(await C.ev('__g.net.k'), 0);
assert.match(await A.ev('__g.lireJournal()'), /Zoé a sauté sur sa grenade/);
await C.attend('!__g.me.dead', 'il ne revient pas de sa grenade');
assert.deepEqual(await C.ev("['gren','fumi','flash'].map(__g.stock)"), [2, 1, 1]);

// 4 ter. la fin : A gagne, tout le monde lit les scores, puis repart de zéro, chacun à sa place et dans un village rangé
await A.ev(
  `(()=>{const g=__g;window.tueur=setInterval(()=>{const b=g.bots[1];if(g.net.fin||b.dead||g.net.gens.get(1).mort)return;g.me.shots++;g.hurt(b,300,g.me,g.me.p,true,'',new THREE.Vector3(0,0,4),20)},100)})()`
);
await B.ev('__g.net.vite=setInterval(()=>{if(__g.me.dead)__g.me.dt=0},50)');
await A.attend('__g.net.k===14', 'les kills ne montent pas', 60000);
assert.match(await C.ev('__g.lireJournal()'), /plus qu’un kill/);
await C.attend("!document.getElementById('fin').hidden", 'pas d’écran de fin', 20000);
await A.ev('clearInterval(tueur)');
await B.ev('clearInterval(__g.net.vite)');
await dors(200);
assert.equal(await A.ev("document.getElementById('finT').textContent"), 'Vous gagnez !');
// chaque kill a rapporté de l'argent à celui qui l'a fait (à lire tout de suite : la partie suivante remet à zéro)
assert.deepEqual([(await A.ev('__g.me.fric')) >= 15 * 150, await C.ev('__g.me.fric')], [true, 0], 'l’argent des kills');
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
// la victoire rapporte de l'expérience, que les autres voient
await A.attend('__g.carnet.x>=300', 'une victoire entre amis ne rapporte pas d’expérience');
await B.attend('__g.net.gens.get(0).niv>=2', 'l’ami ne voit pas mon niveau');
for (const p of [A, B, C]) await p.attend('!__g.net.fin&&__g.net.tour===1', 'la partie suivante ne commence pas', 15000);
assert.equal(await A.ev('__g.me.fric'), 0, 'l’argent passe à la partie suivante');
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

// 5. Échap : la partie continue, et on voit les autres bouger
await A.keyboard.press('Escape');
assert.equal(await A.ev('__g.state'), 'pause');
await B.ev('__g.me.cr=__g.me.co=false;__g.me.p.set(3,__g.H(3,-4),-4);__g.me.yaw=0;__g.key.avance=1');
await dors(400);
const x0 = await A.ev('__g.bots[1].p.toArray()');
await dors(900);
assert.ok(await A.ev(`Math.hypot(__g.bots[1].p.x-(${x0[0]}),__g.bots[1].p.z-(${x0[2]}))>.8`), 'tout se fige en pause');
await B.ev('__g.key.avance=0');
await A.click('#res');
await A.ev('__g.soft=true');

// 5 bis. le marchand, avec toutes les armes en main : des grenades et du blindage, que le serveur connaît
const chezMarchand = async (p, n, argent) => {
    await p.ev(
      `(()=>{const g=__g,m=g.me,e=g.MC.etals[${n}];m.fric=${argent};for(const k in g.key)g.key[k]=0;m.cr=m.co=false;m.p.set(e.ax,e.y,e.az);m.vel.set(0,0,0);m.yaw=e.yaw+Math.PI;m.pitch=0})()`
    );
    await p.attend('!!__g.etal_&&/marchand/.test(document.getElementById("tip").textContent)', 'le marchand ne se montre pas');
    await p.ev('__g.press("agit")');
    await p.attend('!!__g.chez&&__g.sacO', 'l’étal ne s’ouvre pas');
  },
  etal = p => p.ev("[...document.querySelectorAll('#sSol .obj')].map(b=>b.innerText.replace(/\\s+/g,' ').trim())"),
  // un clic choisit, le bouton paie
  acheter = async (p, nom) => {
    await p.locator('#sSol .obj', {hasText: nom}).first().click();
    await p.click('#sTraiter');
  };
await chezMarchand(B, 0, 200);
assert.deepEqual(await etal(B), [
  'Fumigène 30 F',
  'Grenade flash 40 F',
  'Grenade 60 F',
  'Plaque de blindage 80 F',
  'Pistolet éclairant 110 F'
]);
const grenades = await B.ev("__g.stock('gren')");
await acheter(B, 'Plaque');
await acheter(B, /^Grenade\s*60/);
await B.attend('__g.me.ar===50', 'la plaque achetée ne protège pas');
assert.deepEqual(await B.ev("[__g.me.fric,__g.stock('gren')]"), [60, grenades + 1]);
await B.locator('#sSol .obj', {hasText: 'Plaque'}).first().click();
assert.ok(await B.ev("document.getElementById('sTraiter').disabled"), 'on peut acheter sans argent');
assert.match(await B.ev("document.getElementById('fiche').textContent"), /manque 20 F/);
await B.click('#sFermer');
await dors(1600);
await A.ev(`__g.hurt(__g.bots[1],40,__g.me,__g.me.p,false,'',new THREE.Vector3(0,0,4),20)`);
await B.attend('__g.me.ar===24&&__g.me.hp>=86', 'le serveur ne connaît pas la plaque');

// 6. la connexion lâche, puis revient : même place, même score, et les autres n'ont rien vu
await dors(1000);
await A.ev(`__g.hurt(__g.bots[1],300,__g.me,__g.me.p,true,'',new THREE.Vector3(0,0,4),20)`);
await A.attend('__g.net.k===1&&__g.me.fric===200', 'le kill ne compte pas, ou ne rapporte rien');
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
// un ami s'en va : son corps disparaît
await C.ev("document.getElementById('aQuitter').click()");
await A.attend(`${autres}.join()==='Léo'`, 'l’ami parti reste là');
assert.equal(await A.ev('__g.bots[2].g.visible'), false);
assert.deepEqual(await C.ev("[__g.state,location.hash,document.getElementById('hud').hidden]"), ['menu', '', true]);

// 7. passer au solo quitte la salle, avec ses quatorze bots ; en sortir ne laisse rien
await A.ev("__g.soft=true;__g.go('loot');__g.soft=true");
await B.attend(`${autres}.length===0`, 'parti en solo, il reste dans la salle');
assert.deepEqual(await A.ev('[__g.net.etat,__g.bots.filter(b=>!b.off&&!b.dead&&!b.net).length]'), ['hors', 14]);

// 8. avec butin : le même village à fouiller pour tous
await B.ev("document.getElementById('aQuitter').click()");
await B.ev("document.getElementById('amis').open=true");
await B.click('label:has(#aButin)');
// et de nuit : c'est celui qui crée la partie qui choisit, pour tout le monde
await B.click('label:has(#aNuit)');
await B.click('#aCreer');
await B.attend("__g.net.etat==='salle'", 'la partie avec butin ne s’ouvre pas');
const code2 = await B.ev('__g.net.code');
await C.ev(`document.getElementById('aCode').value='${code2}';document.getElementById('amis').open=true`);
await C.click('#aJoindre');
await C.attend("__g.net.etat==='salle'", 'on n’entre pas dans la partie avec butin');
assert.match(await C.ev("document.getElementById('aQuoi').textContent"), /^Avec butin.*de nuit/);
await B.entrer();
await C.entrer();
assert.deepEqual(
  [await B.ev('[__g.cfg.nuit,__g.nuit_.on]'), await C.ev('[__g.cfg.nuit,__g.nuit_.on]')],
  [
    [1, true],
    [0, true]
  ]
);
const sol = p =>
    p.ev(
      '__g.items.map(i=>[i.n,i.k,i.i??i.id,i.rar,...[i.x,i.y,i.z].map(v=>v.toFixed(2)),JSON.stringify(i.att||0),i.q].join()).sort().join(" ")'
    ),
  pareil = async (l, quoi) => {
    await dors(250);
    const s = await Promise.all(l.map(sol));
    for (const q of s) assert.ok(q === s[0], 'pas le même butin : ' + quoi);
    return s[0].split(' ').length;
  },
  // devant l'objet numéro n, ou juste dessus
  devant = (p, n, d = 0.8) =>
    p.ev(
      `(i=>{const m=__g.me;m.p.set(i.x,i.y,i.z+${d});m.vel.set(0,0,0);m.yaw=0;m.pitch=-.4;for(const k in __g.key)__g.key[k]=0})(__g.items.find(i=>i.n===${n}))`
    ),
  // l'objet d'une de ces sortes le plus à l'écart des autres, au rez-de-chaussée et loin des portes
  choix = (p, k) =>
    p.ev(
      `(()=>{const I=__g.items,e=i=>I.reduce((m,j)=>j===i?m:Math.min(m,Math.hypot(i.x-j.x,i.z-j.z)),99)-(__g.portes.some(p=>Math.hypot(p.x-i.x,p.z-i.z)<3.5)?100:0);return I.filter(i=>'${k}'.includes(i.k)&&!i.roof&&i.n<1e4&&i.i!==2&&Math.abs(i.y-__g.H(i.x,i.z))<.2).sort((a,b)=>e(b)-e(a))[0].n})()`
    ),
  porte = p => p.ev('[__g.me.inv.join(),__g.me.sac.map(o=>o.id).sort().join()]');
const total = await pareil([B, C], 'au départ');
assert.ok(total > 150, 'village vide : ' + total);
// (on peut revenir sur une boîte de balles ou une trousse, et la ramasser aussitôt)
assert.match((await porte(B)).join(' '), /^2,-1 .*soin/);
// deux mains sur la même arme : une seule l'a, et elle disparaît pour les deux
const fusil = await choix(B, 'w');
await Promise.all([devant(B, fusil), devant(C, fusil)]);
await dors(200);
assert.match(await B.ev("document.getElementById('tip').textContent"), /pour prendre/);
await Promise.all([B, C].map(p => p.ev('__g.press("agit")')));
await dors(900);
const mains = [await porte(B), await porte(C)].map(l => l[0]);
assert.equal(mains.filter(m => m === '2,-1').length, 1, 'arme en double ou perdue : ' + mains.join(' et '));
await pareil([B, C], 'après l’arme');
for (const p of [B, C]) assert.ok(!(await p.ev(`__g.items.some(i=>i.n===${fusil})`)), 'l’arme prise reste au sol');
// P l'a prise ; N non
const [P, N] = mains[0] === '2,-1' ? [C, B] : [B, C];
// un accessoire se monte ou va au sac, une plaque se met en passant, et le serveur la connaît
await devant(P, await choix(P, 'p'), 0);
await P.attend('__g.me.ar>=50', 'la plaque ne se met pas');
const piece = await choix(P, 'x');
await devant(P, piece);
await dors(200);
await P.ev('__g.press("agit")');
await N.attend(`!__g.items.some(i=>i.n===${piece})`, 'l’accessoire reste au sol chez l’autre');
// sac plein : la trousse reste à terre, pour tous
const avant = await P.ev("(m=>{const s=[...m.sac];m.sac=[];for(let k=0;k<30;k++)m.sac.push({id:'soin',x:k%6,y:k/6|0});return s})(__g.me)");
const trousse = await choix(P, 'm');
await devant(P, trousse, 0);
await dors(500);
assert.ok(await N.ev(`__g.items.some(i=>i.n===${trousse})`), 'trousse prise sans place dans le sac');
await P.ev(`__g.me.sac=${JSON.stringify(avant)}`);
await P.attend(`!__g.items.some(i=>i.n===${trousse})`, 'la trousse ne se ramasse pas');
// ce qu'on pose à la main arrive chez les autres, et ne revient pas tout seul dans le sac
await P.ev("__g.press('sac')");
await dors(100);
await P.ev(
  "[...document.querySelectorAll('#sGrille .obj')].find(b=>/Trousse/.test(b.getAttribute('aria-label'))).dispatchEvent(new PointerEvent('pointerdown',{button:2,bubbles:true}))"
);
await N.attend("__g.items.some(i=>i.n>=1e4&&i.k==='m')", 'ce que l’un pose, l’autre ne le voit pas');
await P.ev("__g.press('sac')");
await dors(300);
assert.equal(await P.ev('__g.items.filter(i=>i.n>=1e4).length'), 1, 'l’objet posé est revenu dans le sac');
await pareil([B, C], 'après une journée de courses');
// celui qui arrive ensuite trouve le village tel qu'il est
await A.reload({waitUntil: 'domcontentloaded'});
await A.attend('!!(window.__g&&__g.SV)', 'le jeu ne se recharge pas', 40000);
await A.ev(`document.getElementById('amis').open=true;document.getElementById('aCode').value='${code2}'`);
await A.click('#aJoindre');
await A.attend("__g.net.etat==='salle'", 'le troisième n’entre pas');
await A.entrer();
await pareil([A, B, C], 'pour celui qui arrive ensuite');
// N abat P : l'armure amortit, puis tout ce qu'il portait est par terre, le même pour tous ; N se sert
await place(P, 3, -12, 3, -8);
await place(N, 3, -8, 3, -12);
await dors(1800);
const idP = await P.ev('__g.net.id'),
  touche = d => N.ev(`__g.hurt(__g.bots[${idP}],${d},__g.me,__g.me.p,false,'',new THREE.Vector3(0,0,4),4)`),
  portait = await porte(P);
const plaque = await P.ev('__g.me.ar');
await touche(40);
await P.attend(`__g.me.hp===86&&__g.me.ar===${plaque - 26}`, 'l’armure ne protège pas');
const auSol = await N.ev('__g.items.length');
await touche(300);
await mort(P, /^Touché par/);
await N.attend(`__g.items.length>${auSol}`, 'il garde tout sur lui');
await pareil([A, B, C], 'autour du corps');
assert.deepEqual(await porte(P), ['-1,-1', '']);
const laisse = +portait[0].split(',')[1];
await N.ev('__g.me.p.z=-11.7');
await N.attend(`__g.items.some(i=>i.k==='w'&&i.i===${laisse}&&i.n>=1e4)`, 'son arme n’est pas là');
await devant(N, await N.ev(`__g.items.find(i=>i.k==='w'&&i.i===${laisse}&&i.n>=1e4).n`));
await dors(200);
await N.ev('__g.press("agit")');
await N.attend(`__g.me.inv.includes(${laisse})`, 'on ne peut pas prendre l’arme du mort');
await P.attend('!__g.me.dead', 'il ne revient pas');
assert.match([...(await porte(P)), await P.ev('__g.me.hp')].join(' '), /^2,-1 .*soin.* 100$/);
// une coupure : ce qui a changé pendant ce temps-là est rattrapé, et ce qu'on a posé est dit au retour
await P.ev('__g.net.ws.onclose();__g.net.ws=null;__g.press("sac")');
await P.ev("document.querySelector('[data-poser]').click();__g.press('sac')");
// (le village est tiré au hasard : il arrive qu'aucune grenade explosive ne soit en bas)
const pris = await choix(N, 'gfl');
await devant(N, pris, 0);
await N.attend(`!__g.items.some(i=>i.n===${pris})`, 'la grenade ne se ramasse pas');
await P.attend("__g.net.etat==='salle'", 'la connexion ne revient pas');
await N.attend("__g.items.some(i=>i.k==='w'&&i.i===2&&i.n>=1e4)", 'l’arme posée pendant la coupure est perdue');
await pareil([A, B, C], 'après une coupure');
// partir laisse sur place ce qu'on portait
await N.ev("document.getElementById('aQuitter').click()");
await P.attend(`__g.items.some(i=>i.k==='w'&&i.i===${laisse}&&i.n>=1e4)`, 'il part avec l’arme');
await pareil([A, P], 'après un départ');
// partie suivante : un autre village, le même pour tous, et chacun repart de rien
const vieux = await sol(A);
for (const p of [A, P]) await p.ev(`__g.net.ws.onmessage({data:'["n",5,777]'})`);
await pareil([A, P], 'à la partie suivante');
assert.notEqual(await sol(A), vieux);
assert.match((await porte(P)).join(' '), /^2,-1 .*soin/);
assert.ok(!(await A.ev('__g.items.some(i=>i.n>=1e4)')));

// 9. le marchand, avec butin : l'arme achetée remplace celle qu'on tient, qui tombe à terre pour tout le monde
for (const p of [A, P]) assert.equal(await p.ev('__g.me.fric'), 0);
await chezMarchand(P, 1, 1000);
const vend = await etal(P);
assert.ok(
  vend.length > 24 && vend.includes('Fusil MR-7 320 F') && vend.some(t => /^\d+ balles/.test(t)),
  'étal incomplet : ' + vend.join(' ; ')
);
await acheter(P, 'MR-7');
await P.attend("__g.me.inv.join()==='2,0'&&__g.me.fric===680", 'le fusil ne s’achète pas');
assert.ok(await P.ev("document.getElementById('sTraiter').hidden"), 'on achète deux fois la même arme');
await P.ev('__g.draw()');
await P.screenshot({path: fileURLToPath(new URL('captures/32-marchand.png', import.meta.url)), timeout: 90000});
await acheter(P, 'Mini-PM');
await P.attend("__g.me.inv.join()==='2,6'||__g.me.inv.includes(__g.W.findIndex(w=>/V-10/.test(w.name)))", 'le deuxième achat échoue');
await A.attend("__g.items.some(i=>i.k==='w'&&i.i===0&&i.n>=1e4)", 'l’arme remplacée n’est pas à terre chez l’autre');
await P.click('#sFermer');
await pareil([A, P], 'après des achats');
// l'argent reste après une mort
await P.ev("__g.hurt(__g.me,500,__g.me,__g.me.p,false,'',null,0)");
await P.attend('__g.me.dead', 'il ne meurt pas');
await P.attend('!__g.me.dead', 'il ne revient pas');
assert.equal(await P.ev('__g.me.fric'), 520, 'l’argent se perd en tombant');

// la ville : celui qui crée la partie choisit la carte, pour tout le monde ; mêmes murs, même butin, mêmes portes
for (const p of [P, A]) await p.ev("document.getElementById('aQuitter').click();document.getElementById('amis').open=true");
await P.click('label:has(#aVille)');
await P.click('#aCreer');
await P.attend("__g.net.etat==='salle'", 'la partie en ville ne s’ouvre pas');
await A.ev(`document.getElementById('aCode').value='${await P.ev('__g.net.code')}'`);
await A.click('#aJoindre');
await A.attend("__g.net.etat==='salle'", 'on n’entre pas dans la partie en ville');
assert.match(await A.ev("document.getElementById('aQuoi').textContent"), /en ville/);
await P.entrer();
await A.entrer();
const ville_ = p =>
    p.ev(
      '[__g.cur===__g.MV,__g.cfg.ville,__g.MV.portes.length,__g.MV.bx.length,__g.MV.bx.reduce((h,b)=>(h*33+Math.round(b.x*100)*7+Math.round(b.y*100)*13+Math.round(b.z*100)*3+(b.br?1:0))%1e9,7),__g.MV.vendeurs.length]'
    ),
  [vP, vA] = [await ville_(P), await ville_(A)];
assert.deepEqual([vP[0], vP[1], vA[0], vA[1], vP[5], vA[5]], [true, 1, true, 0, 5, 5], 'la carte choisie ne vaut pas pour tout le monde');
assert.deepEqual(vP.slice(2), vA.slice(2), 'la ville n’est pas la même chez les deux');
await pareil([A, P], 'en ville');
{
  const but = await A.ev('(__g.actionner(__g.portes[12]),__g.portes[12].but)');
  await P.attend(`__g.portes[12].but===${but}`, 'porte de ville différente');
  // un plancher sur lequel rien n'est posé
  const i = await A.ev(
    `(()=>{const g=__g,bas=new THREE.Vector3(0,-1,0),haut=b=>new THREE.Vector3(b.x,b.y+b.hy+.6,b.z),i=g.bx.findIndex(b=>b.on&&b.br&&b.m==='wood'&&!b.porte&&!b.avec&&!b.ghost&&!b.wall&&g.castWorld(haut(b),bas,1)&&g.hitR.b===b),o=haut(g.bx[i]);for(let k=0;k<9;k++)g.bullet(g.me,o.clone(),bas.clone(),300,1,o,g.W[0]);return i})()`
  );
  await A.attend(`!__g.bx[${i}].on`, 'le bois de la ville résiste');
  await P.attend(`!__g.bx[${i}].on`, 'cassé en ville chez l’un, entier chez l’autre');
}

// la station de ski, avec un ami qui joue en anglais : chacun lit sa langue, dans la même partie, et voit les traces de l'autre
await A.ev("document.getElementById('aQuitter').click()");
await P.ev("document.getElementById('aQuitter').click();document.getElementById('amis').open=true");
await P.click('label:has(#aStation)');
await P.click('#aCreer');
await P.attend("__g.net.etat==='salle'", 'la partie à la station ne s’ouvre pas');
await A.close();
const E = await page('E', 'en/#' + (await P.ev('__g.net.code')));
assert.match(await E.ev("document.getElementById('aPhrase').textContent"), /waiting for you in game/);
await E.click('#aJoindre');
await E.attend("__g.net.etat==='salle'", 'l’ami anglais n’entre pas');
assert.match(await E.ev("document.getElementById('aQuoi').textContent"), /ski resort/);
assert.match(await P.ev("document.getElementById('aQuoi').textContent"), /station de ski/);
await P.entrer();
await E.entrer();
const station_ = p =>
    p.ev(
      '[__g.cur===__g.MS,__g.MS.portes.length,__g.MS.bx.length,__g.MS.bx.reduce((h,b)=>(h*33+Math.round(b.x*100)*7+Math.round(b.y*100)*13+Math.round(b.z*100)*3+(b.br?1:0))%1e9,7),__g.MS.vendeurs.length]'
    ),
  [sP, sE] = [await station_(P), await station_(E)];
assert.equal(sP[0], true, 'on ne joue pas à la station');
assert.deepEqual(sP, sE, 'la station n’est pas la même chez les deux');
await pareil([E, P], 'à la station');
await P.ev(
  '(()=>{const g=__g,m=g.me,e=[...g.net.gens.values()][0];m.hp=100;m.p.set(6,g.H(6,-30)+.05,-30);m.vel.set(0,0,0);m.yaw=0;g.key.avance=1})()'
);
await E.ev('(()=>{const g=__g,m=g.me;m.p.set(9,g.H(9,-26)+.05,-26);m.vel.set(0,0,0)})()');
await E.attend('__g.MS.traces.n>4', 'les pas de l’ami ne laissent pas de traces');
await P.ev('__g.key.avance=0');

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
