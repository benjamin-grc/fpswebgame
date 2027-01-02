// Les comptes : le vrai serveur, un faux Supabase qui note les codes au lieu de les envoyer, et deux « ordinateurs ».
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';

const PORT = 8798,
  FAUX = 8796,
  SITE = `http://localhost:${PORT}/`,
  MEMOIRE = mkdtempSync(tmpdir() + '/comptes-'), // le serveur repart de rien à chaque essai
  dors = t => new Promise(r => setTimeout(r, t));
// ---- le faux Supabase ----
const codes = new Map(), // adresse → dernier code
  inscrits = new Set(),
  comptes = []; // ce que le compteur de visites a envoyé
let envois = 0,
  panne = false;
const faux = createServer(async (req, res) => {
  let t = '';
  for await (const d of req) t += d;
  const q = JSON.parse(t || '{}'),
    rend = (n, o) => res.writeHead(n, {'content-type': 'application/json'}).end(JSON.stringify(o));
  if (panne) return rend(540, {message: 'projet en pause'});
  if (req.headers.apikey !== 'cle-publique') return rend(401, {});
  if (req.url === '/auth/v1/otp') {
    envois++;
    codes.set(q.email, String(100000 + Math.floor(Math.random() * 9e5)));
    if (q.create_user) inscrits.add(q.email);
    return rend(200, {});
  }
  if (req.url === '/auth/v1/verify') {
    if (q.type !== 'email' || codes.get(q.email) !== q.token) return rend(403, {error_code: 'otp_expired'});
    codes.delete(q.email);
    return rend(200, {access_token: 'jeton:' + q.email, user: {id: 'x', email: q.email}});
  }
  if (req.url === '/rest/v1/rpc/supprimer_mon_compte') {
    const m = /^Bearer jeton:(.+)$/.exec(req.headers.authorization || '');
    if (!m) return rend(401, {});
    inscrits.delete(m[1]);
    return res.writeHead(204).end();
  }
  if (req.url === '/rest/v1/rpc/compter') {
    comptes.push(q);
    return res.writeHead(204).end();
  }
  rend(404, {});
}).listen(FAUX, '127.0.0.1');

const srv = spawn(
  'npx',
  `wrangler dev --port ${PORT} --inspector-port 0 --show-interactive-dev-session=false --var SUPABASE_URL:http://127.0.0.1:${FAUX} --var SUPABASE_KEY:cle-publique --persist-to ${MEMOIRE}`.split(
    ' '
  ),
  {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    detached: true,
    env: {...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1'}
  }
);
let journal = '';
for (const s of [srv.stdout, srv.stderr]) s.on('data', d => (journal += d));
process.on('exit', () => {
  try {
    process.kill(-srv.pid);
  } catch {}
});
{
  let pret = false;
  for (let i = 0; i < 120 && !pret; i++) {
    await dors(500);
    pret = await fetch(SITE + 'robots.txt').then(
      r => r.ok,
      () => false
    );
  }
  if (!pret) console.log(journal);
  assert.ok(pret, 'le serveur ne démarre pas');
}
const b = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
});
const erreurs = [];
async function ordinateur(nom) {
  const c = await b.newContext({viewport: {width: 1200, height: 675}, locale: 'fr-FR'}),
    pg = await c.newPage();
  pg.on('pageerror', e => erreurs.push(`${nom} : ${e.stack.slice(0, 500)}`));
  await pg.addInitScript('window.requestAnimationFrame=()=>1');
  await pg.goto(SITE, {waitUntil: 'domcontentloaded', timeout: 180000});
  pg.c = c;
  pg.ev = js => pg.evaluate(js);
  pg.attend = async (js, quoi) => {
    const t0 = Date.now();
    while (!(await pg.ev(`!!(${js})`))) {
      assert.ok(Date.now() - t0 < 15000, `${nom} : ${quoi} ; ${await pg.ev("document.getElementById('cDit').textContent")}`);
      await dors(100);
    }
  };
  // touche après touche, comme un joueur : remplir le champ d'un coup ne dirait pas que le clavier est bloqué
  pg.taper = async (champ, texte) => {
    await pg.fill(champ, '');
    await pg.locator(champ).pressSequentially(texte);
    assert.equal(await pg.inputValue(champ), texte, `${nom} : ce qu’on tape dans ${champ} ne s’écrit pas`);
  };
  pg.dit = re => pg.attend(`${re}.test(document.getElementById('cDit').textContent)`, 'on attend ' + re);
  await pg.waitForFunction('window.__g&&__g.carnet.lu', null, {timeout: 180000, polling: 200});
  await pg.attend("!document.getElementById('compte').hidden", 'le compte n’est pas proposé');
  return pg;
}
const poste = (pg, quoi, o = {}) =>
  pg.evaluate(
    ([quoi, o]) => fetch('/compte/' + quoi, {method: 'POST', body: JSON.stringify(o)}).then(async r => [r.status, await r.json()]),
    [quoi, o]
  );
async function entrer(pg, mail) {
  await pg.ev("document.getElementById('compte').open=true");
  await pg.taper('#cMail', mail);
  await pg.check('#cAge', {force: true});
  await pg.click('#cEnvoyer');
  await pg.dit('/^Un code est parti/');
  await pg.taper('#cCode', codes.get(mail.toLowerCase()));
  await pg.click('#cEntrer');
  await pg.attend("!document.getElementById('cDans').hidden", 'pas connecté');
}
const code = pg => pg.ev('__g.carnet.code'),
  xp = pg => pg.ev("fetch('/reserve/'+__g.carnet.code,{method:'POST',body:'{}'}).then(r=>r.json()).then(r=>r.x)"),
  gagne = (pg, op, x) =>
    pg.ev(`fetch('/reserve/'+__g.carnet.code,{method:'POST',body:JSON.stringify({op:'${op}',x:${x}})}).then(()=>__g.carnet.v=1)`);

// personne n'entre depuis un autre site
assert.equal((await fetch(SITE + 'compte/moi', {method: 'POST', body: '{}'})).status, 403);

const A = await ordinateur('A');
// le compteur : une visite par jour et par navigateur, chaque partie lancée, et rien qui dise qui c'est
{
  const compte = async (n, quoi) => {
      for (let i = 0; i < 50 && comptes.length < n; i++) await dors(100);
      await dors(300);
      assert.equal(comptes.length, n, quoi + ' : ' + JSON.stringify(comptes));
      return comptes[n - 1];
    },
    dici = {origine: 'direct', appareil: 'ordinateur'};
  assert.deepEqual(await compte(1, 'première visite'), {quoi: ['visite', 'nouveau'], ...dici});
  await A.reload({waitUntil: 'domcontentloaded', timeout: 180000});
  await A.waitForFunction('window.__g&&__g.carnet.lu', null, {timeout: 180000, polling: 200});
  await compte(1, 'une visite rechargée ne compte pas');
  await A.ev("__g.go('range')");
  assert.deepEqual(await compte(2, 'première partie'), {quoi: ['joueur', 'stand'], ...dici});
  await A.ev("__g.go('range')");
  assert.deepEqual(await compte(3, 'deuxième partie'), {quoi: ['stand'], ...dici});
  await A.ev("document.getElementById('sMesure').click();__g.go('range')");
  await compte(3, 'refusé dans les réglages');
  await A.ev("document.getElementById('sMesure').click();localStorage.setItem('ldr-vu','2026-1-1')");
  const passe = (corps, ua, origin = SITE.slice(0, -1)) =>
    fetch(SITE + 'compteur', {method: 'POST', body: corps, headers: {origin, 'user-agent': ua}}).then(r => r.status);
  assert.equal(await passe('{"quoi":["visite"]}', 'Mozilla', 'https://ailleurs.fr'), 403);
  assert.equal(await passe('{"quoi":["autre chose"]}', 'Mozilla'), 400);
  assert.equal(await passe('{"quoi":["visite"]}', 'Mozilla (compatible; Googlebot/2.1)'), 204);
  await compte(3, 'ni un autre site, ni un robot');
  assert.equal(await passe('{"quoi":["visite","mail"],"tel":1,"mail":"a@b.fr"}', 'Mozilla (iPhone) musical_ly_33 BytedanceWebview'), 204);
  assert.deepEqual(await compte(4, 'TikTok'), {quoi: ['visite'], origine: 'tiktok', appareil: 'telephone'});
  assert.equal(await passe('{"quoi":["visite"],"de":"www.google.fr"}', 'Mozilla'), 204);
  assert.deepEqual(await compte(5, 'recherche'), {quoi: ['visite'], origine: 'recherche', appareil: 'ordinateur'});
  await A.reload({waitUntil: 'domcontentloaded', timeout: 180000});
  await A.waitForFunction('window.__g&&__g.carnet.lu', null, {timeout: 180000, polling: 200});
  assert.deepEqual((await compte(6, 'le lendemain')).quoi, ['visite']);
  await A.attend("!document.getElementById('compte').hidden", 'le compte n’est pas proposé');
}
assert.ok(await A.ev("document.getElementById('cSuite').hidden"));
// aucune lettre tapée ne commande le jeu : ni plein écran, ni reprise de la partie
await A.ev(
  "document.getElementById('compte').open=true;window.plein_=0;Element.prototype.requestFullscreen=()=>{plein_++;return Promise.resolve()}"
);
await A.taper('#cMail', 'azertyuiopqsdfghjklmwxcvbn.0123@poste.fr');
assert.deepEqual(await A.ev('[plein_,__g.state]'), [0, 'menu'], 'écrire son adresse commande le jeu');
// il faut une vraie adresse, et avoir quinze ans
await A.ev("document.getElementById('compte').open=true");
await A.taper('#cMail', 'ben@');
await A.click('#cEnvoyer');
await A.dit('/pas complète/');
await A.taper('#cMail', 'Ben@Exemple.fr');
await A.click('#cEnvoyer');
await A.dit('/15 ans/');
assert.equal(envois, 0);
// A a déjà joué : il est au niveau 2
await gagne(A, 'gain', 340);
// ses skins et ses caisses partent avec son niveau
await A.ev("__g.coll.s['5coq']=1;__g.coll.o.v=1;__g.recolter(150,true);__g.porter(5,'coq')");
const surLeServeur = pg =>
  pg.ev(
    "fetch('/reserve/'+__g.carnet.code,{method:'POST',body:'{}'}).then(r=>r.json()).then(r=>JSON.stringify(r.g&&[r.g.p,r.g.w,r.g.s,r.g.e[5]&&r.g.e[5][0]]))"
  );
for (let i = 0; i < 60 && (await surLeServeur(A)) !== '[150,1,{"5coq":1},"coq"]'; i++) await dors(100);
assert.equal(await surLeServeur(A), '[150,1,{"5coq":1},"coq"]', 'la collection n’est pas gardée');
const sienne = await code(A);
await A.ev("document.getElementById('aNom').value='Léo'");
await A.check('#cAge', {force: true});
await A.click('#cEnvoyer');
await A.dit('/^Un code est parti/');
await A.taper('#cCode', codes.get('ben@exemple.fr') === '123456' ? '654321' : '123456');
await A.click('#cEntrer');
await A.dit('/pas le bon/');
await A.taper('#cCode', codes.get('ben@exemple.fr'));
await A.screenshot({path: fileURLToPath(new URL('captures/40-compte-code.png', import.meta.url))});
await A.click('#cEntrer');
await A.dit('/^Compte créé/');
assert.deepEqual([await code(A), await xp(A)], [sienne, 340], 'créer un compte change le niveau');
assert.deepEqual((await poste(A, 'moi'))[1], {ouvert: true, compte: {mail: 'ben@exemple.fr', nom: 'Léo', reserve: sienne}});
await A.screenshot({path: fileURLToPath(new URL('captures/41-compte.png', import.meta.url))});
// la connexion est dans un cookie que le jeu ne voit pas, et elle tient quand on recharge
{
  const [c] = (await A.c.cookies()).filter(c => c.name === 'compte');
  assert.deepEqual([c.httpOnly, c.secure, c.sameSite], [true, true, 'Strict']);
  assert.equal(await A.ev('document.cookie'), '');
  await A.reload({waitUntil: 'domcontentloaded'});
  await A.waitForFunction('window.__g&&__g.carnet.lu', null, {timeout: 180000, polling: 200});
  await A.attend("document.getElementById('cQui').textContent==='ben@exemple.fr'", 'plus connecté après avoir rechargé');
}
// l'autre ordinateur : il a son petit niveau à lui, il trouve celui du compte, et le sien revient quand il se déconnecte
const B = await ordinateur('B'),
  petite = await code(B);
await gagne(B, 'gain', 1);
await entrer(B, 'ben@exemple.fr');
await B.dit('/^Voici le niveau de votre compte/');
assert.deepEqual([await code(B), await xp(B), await B.ev("document.getElementById('aNom').value")], [sienne, 340, 'Léo']);
assert.equal(await B.ev("document.getElementById('mProfil').textContent"), 'Niveau 2, Égaré');
// les skins du compte arrivent sur ses armes ; une malle pour le niveau 2
await B.attend("__g.porte_de(5)==='coq'&&__g.W[5].hab==='coq'", 'les skins du compte ne suivent pas');
assert.deepEqual(await B.ev("['v','m','l'].map(__g.restantes)"), [1, 1, 1]);
await B.click('#cSortir');
await B.dit('/déconnecté/');
assert.deepEqual([await code(B), await xp(B)], [petite, 1]);
assert.deepEqual(
  await B.ev("[__g.porte_de(5),__g.W[5].hab,localStorage.getItem('ldr-col-" + sienne + "')||'']"),
  ['', '', ''],
  'les skins du compte restent après lui'
);
assert.equal((await poste(B, 'moi'))[1].compte, null);
assert.equal((await poste(B, 'nom', {nom: 'Voleur'}))[0], 401);
// le nom d'un compte n'est qu'à lui, même écrit autrement ; sans compte, on joue sous un autre
await entrer(B, 'zoe@exemple.fr');
for (const [n, re] of [
  ['leo', '/déjà pris/'],
  ['L-é-O', '/déjà pris/'],
  ['Joueur 7', '/au moins deux lettres/'],
  ['Zoé', '/^Nom enregistré/']
]) {
  await B.taper('#cNom', n);
  await B.click('#cGarder');
  await B.dit(re);
}
await B.click('#cSortir');
await B.dit('/déconnecté/');
await A.ev("document.getElementById('amis').open=true;document.getElementById('aCreer').click()");
await A.attend("__g.net.etat==='salle'", 'pas de partie');
await B.ev(
  `document.getElementById('amis').open=true;document.getElementById('aNom').value='LEO';document.getElementById('aCode').value='${await A.ev('__g.net.code')}';document.getElementById('aJoindre').click()`
);
await A.attend('__g.net.gens.size===1', 'B n’arrive pas');
assert.equal(await A.ev('[...__g.net.gens.values()][0].nom'), 'Joueur', 'un nom réservé est pris par un autre');
await B.attend("/est le nom d’un compte/.test(document.getElementById('aDit').textContent)", 'on ne lui dit pas');
assert.equal(await B.ev('[...__g.net.gens.values()][0].nom'), 'Léo');
await B.ev("document.getElementById('aQuitter').click()");
await A.ev("document.getElementById('aQuitter').click()");
// Supabase en pause : on le dit, et ce qui est connecté le reste
panne = true;
await dors(61000); // le frein des demandes par minute
await B.ev("document.getElementById('compte').open=true");
await B.taper('#cMail', 'nouveau@exemple.fr');
await B.check('#cAge', {force: true});
await B.click('#cEnvoyer');
await B.dit('/ne répond pas/');
assert.equal((await poste(A, 'moi'))[1].compte.nom, 'Léo');
panne = false;
// le serveur ne répond pas du premier coup : le bouton est là tout de suite, et le jeu redemande jusqu'à retrouver le compte
{
  const pg = await A.c.newPage(),
    rates = {compte: 2, reserve: 1};
  for (const quoi in rates)
    await pg.route('**/' + quoi + '/*', r =>
      rates[quoi]-- > 0 ? (rates[quoi] ? r.abort() : r.fulfill({status: 503, body: 'en panne'})) : r.continue()
    );
  await pg.addInitScript('window.requestAnimationFrame=()=>1');
  await pg.goto(SITE, {waitUntil: 'domcontentloaded', timeout: 180000});
  await pg.waitForFunction('window.__g', null, {timeout: 180000, polling: 100});
  const ou = () => pg.evaluate("['compte','cDans','mProfil'].map(i=>!document.getElementById(i).hidden)");
  assert.deepEqual(await ou(), [true, false, false], 'le bouton Compte attend le serveur');
  await pg.evaluate("document.getElementById('compte').open=true");
  await dors(200);
  assert.match(await pg.evaluate("document.getElementById('cDit').textContent"), /^Un instant/);
  for (let i = 0; i < 200 && !(await ou()).every(Boolean); i++) await dors(100);
  assert.deepEqual(await ou(), [true, true, true], 'le compte n’est pas retrouvé après une coupure');
  assert.equal(
    await pg.evaluate("document.getElementById('cQui').textContent+document.getElementById('cDit').textContent"),
    'ben@exemple.fr'
  );
  await pg.close();
}
// supprimer son compte : il faut un code, et il ne reste rien
await A.ev("document.getElementById('compte').open=true");
await A.click('#cEffacer');
await A.dit('/^Pour confirmer/');
await A.taper('#cCode2', '000000');
await A.click('#cEffacer');
await A.dit('/pas le bon/');
assert.equal(await xp(A), 340);
await A.taper('#cCode2', codes.get('ben@exemple.fr'));
await A.click('#cEffacer');
await A.dit('/est supprimé/');
assert.ok(!inscrits.has('ben@exemple.fr') && inscrits.has('zoe@exemple.fr'));
assert.equal((await poste(A, 'moi'))[1].compte, null);
assert.notEqual(await code(A), sienne);
assert.equal(
  await A.ev(`fetch('/reserve/${sienne}',{method:'POST',body:'{}'}).then(r=>r.json()).then(r=>r.x+','+r.v)`),
  '0,0',
  'le niveau d’un compte supprimé est encore là'
);
// effacer son niveau : il faut le demander deux fois
await gagne(A, 'encore', 500);
await A.click('#sEffacer');
assert.deepEqual([await xp(A), /encore/.test(await A.ev("document.getElementById('sEffacer').textContent"))], [500, true]);
await A.click('#sEffacer');
await A.dit('/^Niveau et skins effacés/');
assert.equal(await xp(A), 0);
await dors(3500);
assert.ok(['null', '[0,0,{},null]'].includes(String(await surLeServeur(A))), 'les skins effacés sont revenus : ' + (await surLeServeur(A)));
// son nom est de nouveau libre
await entrer(B, 'zoe@exemple.fr');
await B.taper('#cNom', 'Léo');
await B.click('#cGarder');
await B.dit('/^Nom enregistré/');
// pas plus de quelques codes par heure à une même adresse, ni de quelques demandes par minute
const l = [];
for (let i = 0; i < 12; i++) l.push((await poste(A, 'code', {mail: 'cible@exemple.fr'}))[0]);
assert.ok(l.filter(n => n === 200).length <= 6 && l.at(-1) === 429, 'envois sans limite : ' + l);

assert.deepEqual(erreurs, []);
await b.close();
faux.close();
console.log('comptes : bon');
process.exit(0);
