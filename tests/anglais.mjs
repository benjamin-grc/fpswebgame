// La version anglaise : chacun arrive dans sa langue, et plus un mot de français à l'écran, du menu à la fin d'une partie.
import {chromium} from 'playwright';
import {existsSync, readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const root = new URL('..', import.meta.url),
  TYPES = {html: 'text/html', js: 'text/javascript', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2'};
const b = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
});
async function ouvrir(chemin, {langue = 'en-US', robot = false, jeu = true, agent, avant} = {}) {
  const cx = await b.newContext({viewport: {width: 1120, height: 630}, locale: langue, ...(agent && {userAgent: agent})}),
    pg = await cx.newPage(),
    errs = [];
  pg.setDefaultTimeout(180000);
  pg.on('pageerror', e => errs.push(e.stack.slice(0, 500)));
  pg.on('console', m => m.type() === 'error' && !/Failed to load/.test(m.text()) && errs.push(m.text().slice(0, 400)));
  await pg.route('**/*', r => {
    const u = new URL(r.request().url()),
      p = u.pathname.endsWith('/') ? u.pathname + 'index.html' : /\.\w+$/.test(u.pathname) ? u.pathname : u.pathname + '.html',
      f = new URL('dist' + p, root);
    if (u.hostname !== 'tetrazz.com' || !existsSync(f)) return r.abort();
    // sans le jeu, la page s'ouvre en un instant : il ne s'agit que de voir où l'on arrive
    let corps = readFileSync(f);
    if (!jeu && p.endsWith('index.html')) corps = String(corps).slice(0, String(corps).indexOf('<body>')) + '<body></body></html>';
    return r.fulfill({body: corps, contentType: TYPES[p.split('.').pop()]});
  });
  await pg.addInitScript(
    ([robot, avant]) => {
      window.requestAnimationFrame = () => 1;
      if (!robot) Object.defineProperty(navigator, 'webdriver', {get: () => false});
      if (avant) localStorage.setItem('ldr-langue', avant);
    },
    [robot, avant]
  );
  await pg.goto('https://tetrazz.com' + chemin, {waitUntil: 'domcontentloaded'});
  await pg.waitForTimeout(150);
  return {pg, errs, cx};
}
// où arrive-t-on ? [adresse, réglages, adresse attendue]
for (const [de, o, vers] of [
  ['/', {langue: 'fr-FR'}, '/'],
  ['/', {langue: 'en-GB'}, '/en/'],
  ['/', {langue: 'de-DE'}, '/en/'],
  ['/#BCDFG', {langue: 'en-US'}, '/en/#BCDFG'],
  ['/en/#BCDFG', {langue: 'fr-CA'}, '/#BCDFG'],
  ['/en/', {langue: 'fr-FR', avant: 'en'}, '/en/'],
  ['/', {langue: 'en-US', avant: 'fr'}, '/'],
  ['/', {langue: 'en-US', robot: true}, '/'],
  ['/', {langue: 'en-US', agent: 'Mozilla/5.0 (compatible; Googlebot/2.1)'}, '/']
]) {
  const {pg, cx} = await ouvrir(de, {...o, jeu: false}),
    u = new URL(pg.url());
  assert.equal(u.pathname + u.hash, vers, `${de} en ${o.langue}`);
  await cx.close();
}
// les pages du site existent dans les deux langues, et leurs liens mènent quelque part
for (const p of ['a-propos', 'mentions-legales', 'vie-privee', 'en/about', 'en/legal', 'en/privacy']) {
  const {pg, cx} = await ouvrir('/' + p, {robot: true}),
    liens = await pg.evaluate(`[...document.querySelectorAll('a')].filter(a=>a.hostname==='tetrazz.com').map(a=>a.pathname)`);
  for (const l of new Set(liens)) {
    const f = l.endsWith('/') ? l + 'index.html' : l;
    assert.ok(existsSync(new URL('dist' + f, root)), `${p} : lien mort vers ${l}`);
  }
  await cx.close();
}
/* le jeu */
const {pg, errs} = await ouvrir('/en/', {robot: true});
await pg.waitForFunction('window.__g&&window.__g.SV');
const ev = js => pg.evaluate(js);
// ce que lit un joueur : tous les textes de la page, et ce que disent ses boutons à un lecteur d'écran
const MOTS =
    /[àâçéèêëîïôûùœÀÉÈÊÎÔ«»]|\b(le|la|les|des|du|une|vous|votre|vos|pour|dans|avec|sur|est|et|ou|pas|par|qui|arme|armes|porte|partie|niveau|sac|caisse|caisses|joueur|joueurs|mort|balle|balles|soin|fermer|ouvrir|réglages|touche|touches|retour|rouge|vert|courte|bipied)\b/i,
  // le nom de l'autre langue, celui des soldats, et les couleurs d'une caisse
  PERMIS = /^(Français|Tetrazz)$/,
  vus = new Set(),
  lire = async ou => {
    const l =
      await ev(`(()=>{const l=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(w.nextNode()){const p=w.currentNode.parentElement;if(p&&!/^(SCRIPT|STYLE)$/.test(p.tagName))l.push(w.currentNode.data)}
      for(const e of document.querySelectorAll('[aria-label],[title],[placeholder],[alt]'))for(const a of ['aria-label','title','placeholder','alt'])if(e.hasAttribute(a))l.push(e.getAttribute(a));return l.map(t=>t.trim()).filter(Boolean)})()`);
    for (const t of l) {
      if (vus.has(t)) continue;
      vus.add(t);
      if (MOTS.test(t) && !PERMIS.test(t)) assert.fail(`encore du français, ${ou} : « ${t} »`);
    }
  };
const pas = (n, js = '') => ev(`(()=>{const g=__g;${js};for(let i=0;i<${n};i++)g.step(1/60);g.draw()})()`);
assert.equal(await ev('document.documentElement.lang'), 'en');
await lire('au menu');
for (const c of [1, 2, 0]) {
  await ev(`__g.choisirCarte(${c});__g.choisirHeure(${c % 2})`);
  await lire('carte ' + c);
}
// la manette, les touches qu'on change, le test du son
await ev(`document.getElementById('touches').open=true;document.querySelector('#tClavier button').click()`);
await lire('en changeant une touche');
await ev(`document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'F5',bubbles:true}))`);
await lire('touche réservée');
await ev(
  `document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',bubbles:true}));document.getElementById('touches').open=false`
);
// l'inventaire du menu : skins et caisses
await ev(`document.getElementById('inven').click()`);
await pas(2);
await lire('inventaire');
await ev(`document.getElementById('kCaisses').click()`);
await pas(2);
await lire('caisses');
await ev(`document.getElementById('kFermer').click()`);
// une partie : butin, portes, sac, grenades, marchand, coups, pause, fin
await ev(`__g.soft=true;__g.go('loot')`);
await pas(30);
await lire('en partie');
await ev(`(()=>{const g=__g,m=g.me;for(const b of g.bots)b.off=1;g.zone.r=400;
  const it=g.items.find(i=>i.k==='w');m.p.set(it.x,it.y,it.z+.6)})()`);
await pas(3);
await lire('devant une arme');
await ev(
  `(()=>{const g=__g,m=g.me,p=g.portes.find(p=>p.v.length>1);m.p.set(p.x-p.nx,p.y+.1,p.z-p.nz);m.yaw=Math.atan2(-p.nx,-p.nz);for(let i=0;i<4;i++)g.step(1/60)})()`
);
await lire('devant une porte');
await ev(
  `(()=>{const g=__g;for(const s of ['gren','fumi','flash','fusee'])g.ranger(s);g.ranger('soin');g.ranger('x3');g.ranger('bipied');g.me.hp=40;g.me.fric=900;g.hud()})()`
).catch(() => {});
await pas(700, 'g.zone.r=400;g.me.hp=40;g.me.dead=false');
await lire('blessé, le sac plein');
await ev(`__g.ouvrir()`);
await pas(2);
await lire('dans le sac');
for (const i of [0, 1, 2, 3, 4, 5, 6, 7]) {
  await ev(
    `(()=>{const l=[...document.querySelectorAll('#sacoche button')],b=l[${i}*3];b&&b.dispatchEvent(new PointerEvent('pointerover',{bubbles:true}))})()`
  );
  await lire('fiche du sac');
}
await ev(`__g.fermer&&__g.fermer()`);
await ev(
  `(()=>{const g=__g,m=g.me,e=g.MC.etals[0];m.p.set(e.ax,e.y,e.az);m.vel.set(0,0,0);m.yaw=e.yaw+Math.PI;g.zone.r=400;for(let i=0;i<30;i++)g.step(1/60)})()`
);
await lire('devant le marchand');
await pg.keyboard.press('KeyE');
await pas(2);
assert.ok(await ev('!!__g.chez'), 'le marchand ne s’ouvre pas');
await lire('chez le marchand');
for (let i = 0; i < 30; i++) {
  await ev(`(()=>{const b=document.querySelectorAll('#sSol .obj')[${i}];b&&b.click()})()`);
  await lire('article du marchand');
}
await ev('__g.fermer()');
await pas(3);
await ev(
  `(()=>{const g=__g,V=(x,y,z)=>new THREE.Vector3(x,y,z);g.bots[0].off=0;g.hurt(g.bots[0],500,g.me,g.me.p,true,g.W[0].name,V(0,0,1));g.hurt(g.bots[1],500,g.me,g.me.p,false,'Explosion',V(0,0,1));g.hurt(g.bots[2],500,null,g.bots[2].p,false,'Zone',V(0,0,1))})()`
);
await pas(4);
await lire('après trois éliminations');
await pg.keyboard.press('KeyP');
assert.equal(await ev('__g.state'), 'pause');
await lire('en pause');
await ev(
  `(()=>{const g=__g;g.state='play';g.me.dead=false;g.me.hp=5;g.hurt(g.me,500,g.bots[5],g.bots[5].p,false,g.W[1].name,new THREE.Vector3(0,0,1))})()`
);
await pas(400);
await lire('à la fin');
assert.ok(vus.size > 330, `trop peu de textes lus : ${vus.size}`);
if (process.env.TOUT) console.log([...vus].join('\n'));
console.log(`anglais : ${vus.size} textes lus, plus un mot de français`);
assert.deepEqual(errs, []);
await b.close();
