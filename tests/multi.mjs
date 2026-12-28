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
  l[4].close();
  await dors(200);
  o.sort = [...l[0].lu];
  for (let i = 0; i < 300; i++) a2.send(JSON.stringify(['i', i]));
  await dors(400);
  o.debit = a2.lu.filter(m => m[0] === 'i').length;
  for (const w of [a2, ...l]) w.close();
  await dors(200);
  // une salle vide se rouvre un moment, avec un village rangé
  o.revenu = (await va('BCDFG', {mode: 'rejoindre'})).lu[0];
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
assert.deepEqual(r.a, ['bienvenue', 0, [], []]);
assert.deepEqual(r.b, ['bienvenue', 1, [[0, '<b>Benjamin</b', [12, 1, 2, 3, 0.5, 0.1, 0, 4, 1, 1]]], [[3, 1]]]);
assert.deepEqual(r.noms, ['Léo', 'Léo 2', 'Léo 3', 'Léo 4', 'Léo 5']);
assert.deepEqual([r.retour[0], r.retour[1]], [0, ['fermé', 4001]]);
assert.deepEqual(r.sort, [['sort', 5]], 'les autres ne doivent voir qu’un vrai départ');
assert.ok(r.debit >= 55 && r.debit <= 125, 'débit : ' + r.debit);
assert.deepEqual(r.revenu, ['bienvenue', 0, [], []]);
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
// on ne tire pas encore, et on ne lance rien
await A.ev('window.m0=__g.me.am[__g.me.wi].m;__g.press("tir");__g.press("grenade")');
await dors(300);
assert.deepEqual(await A.ev('[__g.me.am[__g.me.wi].m===m0,__g.nades.length,__g.roue.o]'), [true, 0, false]);
assert.match(await A.ev("document.getElementById('tip').textContent"), /on ne tire pas encore/);
await A.ev('__g.inp.fire=false');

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

// 5. Échap : la partie continue, on voit les autres bouger et ils nous savent au menu
await A.keyboard.press('Escape');
assert.equal(await A.ev('__g.state'), 'pause');
await B.attend('[...__g.net.gens.values()][0].menu', 'on ne sait pas que l’ami est au menu');
await B.ev('__g.inp.ads=false;__g.press("allonge");__g.key.avance=1');
const x0 = await A.ev('__g.bots[1].p.toArray()');
await dors(900);
assert.ok(await A.ev(`Math.hypot(__g.bots[1].p.x-(${x0[0]}),__g.bots[1].p.z-(${x0[2]}))>.8`), 'tout se fige en pause');
await B.ev('__g.key.avance=0');
await A.click('#res');
await A.ev('__g.soft=true');

// 6. la connexion lâche, puis revient : même place, et les autres n'ont rien vu
await C.ev(
  'window.partis=[];new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(n=>partis.push(n.textContent)))).observe(document.getElementById("feed"),{childList:true})'
);
await A.ev('__g.net.ws.onclose();__g.net.ws=null');
assert.equal(await A.ev('__g.net.etat'), 'coupe');
await A.attend("__g.net.etat==='salle'", 'la connexion ne revient pas');
assert.equal(await A.ev('__g.net.id'), 0);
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
