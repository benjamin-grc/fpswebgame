// Parties entre amis : le vrai serveur, lancé sur cet ordinateur, et plusieurs navigateurs dans la même salle.
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const PORT = 8797,
  SITE = `http://localhost:${PORT}/`,
  dors = t => new Promise(r => setTimeout(r, t));
const srv = spawn(
  'npx',
  [
    'wrangler',
    'dev',
    '--port',
    PORT,
    '--inspector-port',
    '0',
    '--show-interactive-dev-session=false',
    '--var',
    'OUVERTES:25000',
    '--var',
    'REPOUSSE:4000'
  ],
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
    ['rien/du/tout', 404]
  ]) {
    assert.equal((await p.goto(SITE + n)).status(), code, n);
    const [large, liens, texte] = await p.evaluate(() => [
      document.documentElement.scrollWidth,
      [...document.querySelectorAll('a,link[rel*=icon]')].map(a => a.href),
      document.body.innerText
    ]);
    assert.ok(large <= 360, `${n} déborde : ${large}`);
    assert.match(texte, /© 2026 Tetrazz/);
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
  // une salle d'extraction ouverte dès maintenant : on relira à la fin ce qui y a tourné
  const ext = await Promise.all([va('CCCCC', {mode: 'creer', butin: '2'}), va('CCCCC', {mode: 'rejoindre'})]),
    bat = setInterval(() => ext[1].send('["i",1]'), 700);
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
  // l'extraction : dehors, on ne risque rien ; la cloche ; les sorties comptées ; le butin qui revient ; un village neuf quand il est vide
  {
    const [x, y] = ext,
      dit = (w, ...l) => l.forEach(m => w.send(JSON.stringify(m))),
      lu = (w, q) => w.lu.filter(m => q.includes(m[0])),
      p = x.lu[0][6];
    o.ext = [p[3], x.lu[0][5][6], new Set(p[5].slice(0, 2)).size, p[5][2] > 0 && p[5][2] <= 25000];
    dit(y, ['r']);
    await dors(1600);
    dit(y, ['h', 0, 50, 0, 0, 5]);
    dit(x, ['r'], ['e', 1, 0, 0, 0, 0, 0, 0, 0, 0, 0], ['q', 5]);
    await dors(1600);
    dit(y, ['h', 0, 50, 0, 0, 5]);
    const ouvertes = lu(x, 'x').at(-1)?.slice(1, 3) || p[5].slice(0, 2),
      fermee = [0, 1, 2, 3, 4].find(i => !ouvertes.includes(i));
    dit(x, ['l', fermee], ['l', ouvertes[0]], ['l', ouvertes[0]]);
    await dors(150);
    o.cloche = [lu(y, 'l').length, lu(y, 'l')[0]?.[2] === ouvertes[0], lu(x, 'v').length];
    dit(x, ['d', 1]);
    await dors(9500);
    o.revenu5 = lu(y, 'w');
    dit(y, ['d', 0]);
    await dors(200);
    o.dehors = [lu(y, 'd'), lu(x, 'u').length, lu(y, 'u').length];
    const tournees = lu(y, 'x');
    o.tournent = [
      tournees.length > 0,
      tournees.every((m, i) => i === 0 || !m.slice(1, 3).some(k => tournees[i - 1].slice(1, 3).includes(k)))
    ];
    clearInterval(bat);
  }
  // une réserve : lue, remplie, vidée ; une demande répétée ne compte qu'une fois, et une réserve qui a changé refuse
  {
    const url =
        '/reserve/BCDFGHJKLMNPQRST'.slice(0, 9) + Array.from({length: 16}, () => 'BCDFGHJK'[Math.floor(Math.random() * 8)]).join(''),
      q = async c => {
        const r = await fetch(url, {method: 'POST', body: typeof c === 'string' ? c : JSON.stringify(c)});
        return [r.status, await r.json()];
      };
    const vide = await q({}),
      plus = {op: 'a', plus: [['x', 'holo'], ['g']]};
    o.coffre = [
      vide,
      await q(plus),
      await q(plus),
      await q({op: 'b', v: 0, l: []}),
      await q({op: 'c', v: 1, l: [['g']]}),
      await q({op: 'n', si: 'jamais', plus: [['p']]})
    ];
    o.course = (await Promise.all(['d', 'e', 'f'].map(op => q({op, v: 2, l: [[op]]})))).map(r => r[0]).sort();
    o.refus = (
      await Promise.all([
        q('{'),
        q({op: 'g', plus: [['<b>']]}),
        q({op: 'g', plus: [[null]]}),
        q({plus: [['g']]}),
        q({op: 'g', v: 3, l: 'x'}),
        q('x'.repeat(7e4))
      ])
    ).map(r => r[0]);
    o.lire = (await fetch(url)).status;
    // la carrière : gains cumulés, une médaille ne compte qu'une fois, une mission ne se paie qu'une fois, pas de dette
    const g1 = {j: 50, x: 120, md: ['boulanger'], c: {f1: 1, f7: 1}, s: {sorties: 1}},
      bref = ([n, r]) => [n, r.j, r.x, r.md.join(), r.c.f1, r.c.f7, r.f.join(), r.s.sorties, r.l.length];
    o.carriere = [
      await q({op: 'h', g: g1}),
      await q({op: 'h', g: g1}),
      await q({op: 'i', plus: [['m']], g: {md: ['boulanger', 'meunier'], c: {f1: 2, f7: -1}, s: {sorties: 2}}}),
      await q({op: 'j', g: {j: 60, x: 60, f: ['f1']}}),
      await q({op: 'k', g: {j: 60, x: 60, f: ['f1']}}),
      await q({op: 'l', g: {j: -900}})
    ].map(bref);
    const v = (await q({}))[1].v;
    o.achat = [bref(await q({op: 'm', v, l: [['g'], ['g']], g: {j: -45}})), bref(await q({op: 'n', v, l: [], g: {j: -45}}))];
    o.gains = (await Promise.all([{j: '5'}, {x: -5}, {md: ['<b>']}, {c: {f1: 'x'}}, {f: 'f1'}, 7].map((g, i) => q({op: 'o' + i, g})))).map(
      r => r[0]
    );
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
  assert.equal(m[6].pop(), 0, 'sans l’avoir demandé, il fait jour');
  assert.ok(Number.isInteger(g) && g > 0 && g < 2 ** 31, 'graine : ' + g);
  return m;
};
assert.deepEqual(sansGraine(r.a), ['bienvenue', 0, [], [], [], [0, 0, 100, 0, 0, 0, 0], [15, 0, 0, 0, 0], [[], []]]);
assert.deepEqual(sansGraine(r.b), [
  'bienvenue',
  1,
  [[0, '<b>Benjamin</b', [12, 1, 2, 3, 0.5, 0.1, 0, 4, 1, 1], 0, 0, 0, 0, 0]],
  [[3, 1]],
  [],
  [0, 0, 100, 0, 0, 0, 0],
  [15, 0, 0, 0, 0],
  [[], []]
]);
assert.deepEqual(r.noms, ['Léo', 'Léo 2', 'Léo 3', 'Léo 4', 'Léo 5']);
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
assert.deepEqual(sansGraine(r.revenu), ['bienvenue', 0, [], [], [], [0, 0, 100, 0, 0, 0, 0], [15, 1, 0, 0, 0], [[], []]]);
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
assert.deepEqual(r.ext, [2, 1, 2, true]);
assert.deepEqual(r.cloche, [1, true, 1], 'cloche, ou blessé hors du village');
assert.deepEqual(r.revenu5, [['w', 5]], 'le butin ne revient pas');
assert.deepEqual(
  r.dehors,
  [
    [
      ['d', 0, 1, 1],
      ['d', 1, 0, 0]
    ],
    1,
    1
  ],
  'sorties du village'
);
assert.deepEqual(r.tournent, [true, true], 'les sorties ne tournent pas');
{
  const don = [['w', 'MR-7', 30, 0, 'rouge'], ['a', 'MR-7', 90], ['m'], ['m']],
    neuve = {j: 100, x: 0, md: [], c: {}, f: [], s: {}},
    rempli = {...neuve, v: 1, l: [...don, ['x', 'holo'], ['g']]};
  assert.deepEqual(r.coffre, [
    [200, {...neuve, v: 0, l: don}],
    [200, rempli],
    [200, rempli],
    [409, rempli],
    [200, {...neuve, v: 2, l: [['g']]}],
    [200, {...neuve, v: 2, l: [['g']]}]
  ]);
  assert.deepEqual(r.carriere, [
    [200, 150, 120, 'boulanger', 1, 1, '', 1, 1],
    [200, 150, 120, 'boulanger', 1, 1, '', 1, 1],
    [200, 150, 120, 'boulanger,meunier', 3, 0, '', 2, 2],
    [200, 210, 180, 'boulanger,meunier', 3, 0, 'f1', 2, 2],
    [200, 210, 180, 'boulanger,meunier', 3, 0, 'f1', 2, 2],
    [409, 210, 180, 'boulanger,meunier', 3, 0, 'f1', 2, 2]
  ]);
  assert.deepEqual(r.achat, [
    [200, 165, 180, 'boulanger,meunier', 3, 0, 'f1', 2, 2],
    [409, 165, 180, 'boulanger,meunier', 3, 0, 'f1', 2, 2]
  ]);
  assert.deepEqual(r.gains, [400, 400, 400, 400, 400, 400]);
  assert.deepEqual([r.course, r.refus, r.lire], [[200, 409, 409], [400, 400, 400, 400, 400, 400], 403]);
  assert.equal(
    (await fetch(SITE + 'reserve/BCDFGHJKLMNPQRST', {method: 'POST', body: '{}'})).status,
    403,
    'réserve ouverte aux autres sites'
  );
}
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
assert.ok(!/Léo|\+\d/.test(await ecran(A)), 'le coup s’affiche à l’écran');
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
  // l'objet de cette sorte le plus à l'écart des autres, au rez-de-chaussée et loin des portes
  choix = (p, k) =>
    p.ev(
      `(()=>{const I=__g.items,e=i=>I.reduce((m,j)=>j===i?m:Math.min(m,Math.hypot(i.x-j.x,i.z-j.z)),99)-(__g.portes.some(p=>Math.hypot(p.x-i.x,p.z-i.z)<3.5)?100:0);return I.filter(i=>i.k==='${k}'&&!i.roof&&i.n<1e4&&i.i!==2&&Math.abs(i.y-__g.H(i.x,i.z))<.2).sort((a,b)=>e(b)-e(a))[0].n})()`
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
const pris = await choix(N, 'g');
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

// 9. extraction : ce qu'on emporte quitte la réserve, ce qu'on sort y revient, ce qu'on perd reste au village
for (const p of [A, P]) await p.ev("document.getElementById('aQuitter').click();document.getElementById('amis').open=true");
await A.click('label:has(#aExtra)');
await A.click('#aCreer');
await A.attend("__g.net.etat==='salle'", 'la partie d’extraction ne s’ouvre pas');
await P.ev(`document.getElementById('aCode').value='${await A.ev('__g.net.code')}'`);
await P.click('#aJoindre');
await P.attend("__g.net.etat==='salle'", 'on n’entre pas dans l’extraction');
const texte = (p, id) => p.ev(`document.getElementById('${id}').textContent`),
  rayon = p =>
    p.ev(
      "[...document.querySelectorAll('#sSol .obj')].map(b=>(b.getAttribute('aria-label')||b.innerText).replace(/\\s+/g,' ')+(b.querySelector('.nb')?.textContent||'')).join(' ; ')"
    ),
  coffre = p =>
    p.ev("fetch('/reserve/'+__g.coffre.code,{method:'POST',body:'{}'}).then(r=>r.json()).then(r=>r.l.map(o=>o.join()).sort().join(' ; '))"),
  prendre = (p, re) =>
    p.ev(
      `(b=>['pointerdown','pointerup'].forEach(t=>b.dispatchEvent(new PointerEvent(t,{bubbles:true,button:0,pointerId:1}))))([...document.querySelectorAll('#sSol .obj')].find(b=>${re}.test((b.getAttribute('aria-label')||'')+b.innerText)))`
    ),
  ongl = (p, n) => p.click(`[data-page=${n}]`),
  pretes = async p => {
    await p.attend('__g.prep&&__g.coffre.pret', 'la réserve ne s’ouvre pas', 15000);
    await ongl(p, 'reserve');
  },
  auVillage = async p => {
    await p.click('#sEntrer');
    await p.attend("__g.state==='play'&&!__g.prep", 'on n’entre pas au village');
  };
for (const p of [A, P]) await p.entrer();
for (const p of [A, P]) await pretes(p);
// (la partie gagnée plus haut a déjà rapporté un peu d'expérience)
const [jA, xA] = await A.ev('[__g.coffre.j,__g.coffre.x]');
assert.ok(xA >= 300, 'une victoire entre amis ne rapporte pas d’expérience : ' + xA);
assert.equal(await rayon(A), 'MR-7 ; 90 balles MR-7 ; Trousse de soin×2');
await prendre(A, '/^MR-7/');
assert.deepEqual([await A.ev('[__g.me.inv.join(),__g.me.am[0].r]'), await rayon(A)], [['0,-1', 90], 'Trousse de soin×2']);
await A.click('[data-poser]');
assert.equal(await rayon(A), 'MR-7 ; 90 balles MR-7 ; Trousse de soin×2', 'poser ne rend pas tout');
await prendre(A, '/^MR-7/');
await prendre(A, '/Trousse/');
await A.ev('__g.draw()');
await A.screenshot({path: fileURLToPath(new URL('captures/32-reserve.png', import.meta.url)), timeout: 90000});
await auVillage(A);
assert.equal(await coffre(A), 'm', 'ce qu’on emporte reste dans la réserve');
assert.deepEqual(
  await A.ev('[__g.me.inv.join(),__g.me.wi,__g.me.am[0].m,__g.me.am[0].r,__g.me.sac.map(o=>o.id).join(),__g.me.att[0].vis]'),
  ['0,-1', 0, 30, 90, 'soin', 'rouge']
);
await auVillage(P);
assert.deepEqual(await P.ev('[__g.me.inv.join(),__g.me.sac.map(o=>o.id).join()]'), ['2,-1', 'soin']);
await A.attend('__g.bots[1].g.visible', 'l’ami entré est invisible');
// chaque sortie : on y tient debout, à la hauteur du cercle
const instables = await P.ev(
  `(()=>{const g=__g,m=g.me,ko=[],a=m.p.clone();for(const s of g.SORTIES){m.p.set(s.x,g.H(s.x,s.z)+1.2,s.z);m.vel.set(0,0,0);m.vy=0;for(let i=0;i<50;i++){m.hp=100;g.step(1/60)}if(Math.hypot(m.p.x-s.x,m.p.z-s.z)>.8||Math.abs(m.p.y-Math.max(g.H(s.x,s.z),/ponton/.test(s.n)?.19:-9))>.35)ko.push([s.n,...m.p.toArray().map(v=>+v.toFixed(1))])}m.p.copy(a);return ko})()`
);
assert.deepEqual(instables, []);
// les médailles : chacune apparaît dans son lieu, à hauteur de plancher, une fois sur trois ; les jetons ne manquent pas
const tresors = await P.ev(
  `(()=>{const g=__g,n=g.MEDAILLES.map(()=>0),ko=[],vieux=g.net.graine;let j=0;for(let k=1;k<=40;k++){g.net.graine=k*7919;g.clearLoot();g.semer();for(const i of g.items){if(i.k==='j')j+=i.q/40;if(i.k!=='y')continue;n[i.i]++;const s=g.sousPieds(i.x,i.y+.6,i.z);if(!(Math.abs(s-i.y)<.25))ko.push([g.MEDAILLES[i.i].cle,+i.y.toFixed(2),+s.toFixed(2)])}}g.net.graine=vieux;g.clearLoot();g.semer();return [n,ko,Math.round(j)]})()`
);
assert.ok(
  tresors[0].every(n => n > 3 && n < 26),
  'médailles : ' + tresors[0]
);
assert.deepEqual(tresors[1], [], 'médailles en l’air ou sous le plancher');
assert.ok(tresors[2] > 250 && tresors[2] < 800, 'jetons par village : ' + tresors[2]);
// des jetons ramassés en marchant, une médaille
await A.ev("(i=>{__g.me.p.set(i.x,i.y,i.z);__g.me.vel.set(0,0,0)})(__g.items.find(i=>i.k==='j'&&!i.roof))");
await A.attend('__g.me.jet>0', 'pas de jetons');
await A.ev('__g.me.mdl.push(3)');
// une plaque ramassée, puis la sortie : dix secondes, la cloche chez l'autre, et tout est rangé
await A.ev("(i=>{__g.me.p.set(i.x,i.y,i.z);__g.me.vel.set(0,0,0)})(__g.items.find(i=>i.k==='p'))");
await A.attend('__g.me.ar>=50', 'pas de plaque');
const versSortie = p =>
  p.ev('(s=>{const m=__g.me;m.p.set(s.x+1,__g.H(s.x+1,s.z)+.4,s.z);m.vel.set(0,0,0)})(__g.SORTIES[__g.net.sorties[0]])');
await versSortie(A);
await A.attend("/^Sortie dans/.test(document.getElementById('tip').textContent)", 'la sortie ne compte pas');
await P.attend('/cloche sonne ! Départ/.test(__g.lireJournal())', 'la cloche ne prévient pas');
await A.attend('__g.prep', 'il ne sort pas', 25000);
await pretes(A);
assert.match(await texte(A, 'sBilan'), /^\d+ objets? de plus/);
// (on ramasse parfois autre chose en chemin)
assert.match(await coffre(A), /a,MR-7,\d+ ; .*m ; m ; .*p ; .*w,MR-7,30,0,rouge/);
await P.attend('__g.net.gens.get(0).s===1&&!__g.bots[0].g.visible', 'sorti, il reste au village');
// le bilan : jetons, médaille, expérience et niveau, que l'ami voit aussi
const carriere = p => p.ev('(c=>[c.j,c.x,c.md.join(),c.f.join(),c.s.sorties])(__g.coffre)');
{
  const [j, x, md, f, s] = await carriere(A);
  await ongl(A, 'bilan');
  assert.equal(await texte(A, 'sTitre'), 'Sorti vivant');
  const lignes = await A.ev("document.getElementById('sSol').innerText");
  await ongl(A, 'reserve');
  assert.ok(j > jA && x - xA >= 250 && x - xA < 750, `jetons ${j}, expérience ${x} : ${lignes}`);
  assert.match(md, /instit/);
  assert.deepEqual([f, s], ['', 1]);
  await P.attend('__g.net.gens.get(0).niv>=2', 'l’ami ne voit pas mon niveau');
}
// chez le marchand, l'arme déjà en main : elle ne quitte la réserve qu'à l'entrée
await prendre(A, '/^MR-7/');
await ongl(A, 'marche');
const avantJ = (await carriere(A))[0],
  // on a pu en ramasser une au village : on compte
  grenades_ = () => A.ev("__g.coffre.l.reduce((n,i)=>n+(i.k==='g'?i.nb||1:0),0)"),
  avantG = await grenades_();
await prendre(A, '/^Grenade(?! flash)/');
assert.equal((await carriere(A))[0], avantJ, 'choisir suffit à acheter');
await A.click('#sTraiter');
await A.attend(`__g.coffre.j===${avantJ - 45}&&!__g.coffre.occupe`, 'l’achat ne passe pas');
assert.equal(await grenades_(), avantG + 1);
assert.match(await coffre(A), /w,MR-7/);
await prendre(A, '/KR-762/');
assert.match(await texte(A, 'fiche'), /Dégâts.*Recul.*30 balles.*niveau 8/);
assert.ok(await A.ev("document.getElementById('sTraiter').hidden"), 'on peut acheter au-dessus de son niveau');
await A.click('#sSol .sens button:nth-child(2)');
await prendre(A, '/^Grenade(?! flash)/');
await A.click('#sTraiter');
await A.attend(`__g.coffre.j===${avantJ - 45 + 18}&&!__g.coffre.occupe`, 'la vente ne passe pas');
assert.equal(await grenades_(), avantG, 'vendue, elle est encore là');
// une mission finie se touche une fois
await ongl(A, 'missions');
await A.click('[data-mission=f1]');
await A.attend("__g.coffre.f.includes('f1')&&!__g.coffre.occupe", 'la récompense n’arrive pas');
assert.ok((await carriere(A))[0] >= avantJ - 27 + 60);
await A.click('[data-page=medailles]');
await A.ev('__g.draw()');
await A.screenshot({path: fileURLToPath(new URL('captures/33-carriere.png', import.meta.url)), timeout: 90000});
await ongl(A, 'reserve');
await A.click('[data-poser]');
// de retour avec le fusil : abattu, il laisse tout sur place et retrouve une réserve sans
await prendre(A, '/^MR-7/');
await prendre(A, '/Plaque/');
await auVillage(A);
await place(A, 3, -12, 3, -8);
await place(P, 3, -8, 3, -12);
await dors(1900);
assert.equal(await A.ev('__g.me.ar'), 50, 'la plaque mise avant d’entrer n’y est plus');
await P.ev("__g.hurt(__g.bots[0],500,__g.me,__g.me.p,true,'',new THREE.Vector3(0,0,4),4)");
await A.attend("__g.me.dead&&/à votre réserve/.test(document.getElementById('dtx').textContent)", 'il ne tombe pas');
await P.attend("__g.items.some(i=>i.k==='w'&&i.i===0&&i.n>=1e4)", 'son fusil n’est pas au sol');
await A.attend('__g.prep', 'la mort ne ramène pas à la réserve', 15000);
await pretes(A);
assert.match(await texte(A, 'sBilan'), /est resté au village/);
assert.ok(!/w,MR-7/.test(await coffre(A)), 'le fusil perdu est encore dans la réserve');
// le serveur de la réserve ne répond pas au moment de sortir : rien ne se perd, et rien ne se dédouble ensuite
await P.ev("(i=>{__g.me.p.set(i.x,i.y,i.z);__g.me.vel.set(0,0,0);__g.me.yaw=0})(__g.items.find(i=>i.k==='w'&&i.i===0&&i.n>=1e4))");
await dors(300);
await P.ev('__g.press("agit")');
await P.attend('__g.me.inv.includes(0)', 'on ne prend pas le fusil du mort');
await P.ev("window.vrai_=window.fetch;window.fetch=()=>Promise.reject(new Error('coupé'))");
await versSortie(P);
await P.attend('__g.prep', 'il ne sort pas', 25000);
await P.attend("/ne répond pas/.test(document.getElementById('sSol').innerText)", 'réserve muette, sans explication');
await P.ev('window.fetch=window.vrai_;document.getElementById("sFermer").click()');
await P.click('#aEntrer');
await pretes(P);
assert.equal((await coffre(P)).split('w,MR-7').length - 1, 2, 'fusil perdu ou en double : ' + (await coffre(P)));
// une faute de frappe dans un code n'ouvre pas une réserve neuve à la place de la sienne ; le code d'un autre ordinateur, si
const mien = await P.ev('__g.coffre.code'),
  ouvrirCode = async (c, re) => {
    await P.ev(
      `document.getElementById('sBilan').textContent='';document.getElementById('sAutre').value='${c}';document.getElementById('sOuvrir').click()`
    );
    await P.attend(`${re}.test(document.getElementById('sBilan').textContent)&&__g.coffre.pret`, 'code de réserve : ' + re);
  };
await ouvrirCode('BBBBCCCCDDDDFFFF', '/^Aucune réserve/');
assert.equal(await P.ev('__g.coffre.code+localStorage["ldr-reserve"]'), mien + mien);
await ouvrirCode((await A.ev('__g.coffre.code')).replace(/.{4}/g, '$& ').toLowerCase(), '/^Réserve ouverte/');
assert.equal(await P.ev('localStorage["ldr-reserve"]'), await A.ev('__g.coffre.code'));
await ouvrirCode(mien, '/^Réserve ouverte/');
// la réponse se perd au moment d'entrer : la réserve a bien donné le fusil, il doit y revenir
await prendre(P, '/^MR-7/');
await P.ev(
  "window.vrai_=window.fetch;window.fetch=async(...a)=>{if(!window.fait_){window.fait_=1;await window.vrai_(...a)}throw new Error('coupé')}"
);
await P.click('#sEntrer');
await P.attend("/ne répond pas/.test(document.getElementById('sBilan').textContent)", 'entrée sans réponse, sans explication', 15000);
assert.equal((await coffre(A)).split('w,MR-7').length - 1, 0);
await P.ev('window.fetch=window.vrai_;document.getElementById("sFermer").click()');
await P.click('#aEntrer');
await pretes(P);
assert.equal((await coffre(P)).split('w,MR-7').length - 1, 2, 'fusil perdu à l’entrée : ' + (await coffre(P)));
// plus personne au village : il est remis à neuf pour tout le monde
const neufs = await Promise.all([A, P].map(p => p.ev('[__g.net.graine,__g.net.pris.size+__g.net.poses.size]')));
assert.ok(neufs[0][0] === neufs[1][0] && !neufs[0][1] && !neufs[1][1], 'village pas remis à neuf : ' + neufs);
// la réserve change dans une autre fenêtre pendant qu'on choisit : on n'entre pas avec ce qu'elle n'a plus
await P.ev("fetch('/reserve/'+__g.coffre.code,{method:'POST',body:JSON.stringify({op:'ailleurs',v:__g.coffre.v,l:[['m']]})})");
await prendre(P, '/^MR-7/');
await P.click('#sEntrer');
await P.attend(
  "/a changé entre-temps/.test(document.getElementById('sBilan').textContent)&&__g.coffre.pret",
  'une réserve dépassée est acceptée'
);
assert.deepEqual([await rayon(P), await P.ev('__g.me.inv.join()')], ['Trousse de soin', '-1,-1']);
await auVillage(P);
assert.deepEqual(await P.ev('__g.me.inv.join()'), '2,-1');

// effacer sa réserve : il faut le demander deux fois, et le serveur n'en garde rien
await A.attend('__g.prep&&__g.coffre.pret', 'A n’est plus devant sa réserve');
const gardee = () =>
    A.ev("fetch('/reserve/'+__g.coffre.code,{method:'POST',body:'{}'}).then(r=>r.json()).then(r=>[r.v,r.x,r.md.length,r.l.length].join())"),
  pleine_ = await gardee();
assert.ok(!pleine_.startsWith('0,'), 'rien à effacer : ' + pleine_);
await A.ev("document.getElementById('sEffacer').click()");
await dors(400);
assert.equal(await gardee(), pleine_, 'effacée dès le premier appui');
await A.ev("document.getElementById('sEffacer').click()");
await A.attend("/^Réserve effacée/.test(document.getElementById('sBilan').textContent)&&__g.coffre.pret", 'la réserve ne s’efface pas');
assert.equal(await gardee(), '0,0,0,4');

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
