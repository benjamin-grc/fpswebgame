// Prépare le jeu pour itch.io : node build.mjs, puis node outils/itch.mjs. Le résultat est dans itch/ :
//   tetrazz-itch.zip, à envoyer sur la page du jeu (« This file will be played in the browser ») ; page.txt, ce qu'il faut écrire dans chaque case ; couverture.png ; ecran-1.png…
// Là-bas, le jeu est dans un cadre, sans le serveur : on y joue seul, et « Entre amis » envoie sur tetrazz.com.
import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
import {copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const root = new URL('..', import.meta.url),
  ici = p => fileURLToPath(new URL(p, root)),
  SITE = 'https://tetrazz.com/';
rmSync(ici('itch'), {recursive: true, force: true});
mkdirSync(ici('itch/jeu'), {recursive: true});
for (const d of ['img', 'lib', 'polices', 'icone.svg', 'icone.png']) cpSync(ici('dist/' + d), ici('itch/jeu/' + d), {recursive: true});
// les pages du site restent sur le site, et s'ouvrent dans un autre onglet
const page = readFileSync(ici('dist/index.html'), 'utf8')
  .replace(/<script>if \(location\.hostname[^\n]*\n/, '')
  .replace('href="en/"', `href="${SITE}en/" target="_blank" rel="noopener"`)
  .replace(/href="([a-z-]+)\.html"( target="_blank" rel="noopener")?/g, `href="${SITE}$1" target="_blank" rel="noopener"`);
writeFileSync(ici('itch/jeu/index.html'), page);
copyFileSync(ici('outils/itch-page.txt'), ici('itch/page.txt'));
execFileSync('zip', ['-qr', '../tetrazz-itch.zip', '.'], {cwd: ici('itch/jeu')});

const b = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
});
async function ouvrir(width, height, deviceScaleFactor) {
  const pg = await b.newPage({viewport: {width, height}, deviceScaleFactor});
  await pg.route('**/*', r => {
    const p = new URL(r.request().url()).pathname,
      f = ici('itch/jeu' + (p === '/' ? '/index.html' : p));
    return existsSync(f) ? r.fulfill({path: f}) : r.abort();
  });
  await pg.addInitScript('window.requestAnimationFrame=()=>1');
  await pg.goto('http://html.itch.zone/', {waitUntil: 'load'});
  return pg;
}
// la couverture, 630 × 500 en double : l'affiche du menu, sans ses boutons, resserrée sur le soldat et le clocher
{
  const pg = await ouvrir(630, 500, 2);
  await pg.addStyleTag({
    content: `.hm,.modes,#pied{display:none!important}.b{animation:none!important}#menu{--v:.78px!important;--dx:0px!important}
      .vil{left:calc(-735*var(--v))!important}.sld{left:calc(120*var(--v))!important}
      #logo{left:30px!important;top:34px!important;width:570px!important;height:auto!important}`
  });
  await pg.waitForTimeout(500);
  await pg.screenshot({path: ici('itch/couverture.png')});
  await pg.close();
}
// des vues du jeu : [x, z, regard, hauteur du regard, nuit, arme, distance d'un ennemi en face]
const VUES = [
  [1, 12, 5, 0, 0, 0, 8],
  [24, -3, 95, 1, 0, 9],
  [9.2, -16, 164, -3, 1, 4],
  [-37, 45, 118, -3, 0, 1]
];
for (const [i, v] of VUES.entries()) {
  const pg = await ouvrir(1600, 900, 1);
  await pg.waitForFunction('window.__g&&__g.SV', null, {timeout: 60000});
  await pg.evaluate(([x, z, y, p, nuit, arme, loin]) => {
    const g = __g,
      m = g.me;
    g.cfg.nuit = nuit;
    g.go('loot');
    g.soft = true;
    m.inv = [arme, -1];
    m.am[arme] = {m: g.W[arme].mag, r: 60};
    g.swap(arme);
    for (const b of g.bots) b.off = 1;
    const e = g.bots[0],
      t = ((y + 7) * Math.PI) / 180;
    for (let k = 0; k < 150; k++) {
      m.p.set(x, g.H(x, z), z);
      m.vel.set(0, 0, 0);
      m.yaw = (y * Math.PI) / 180;
      m.pitch = (p * Math.PI) / 180;
      m.hp = 100;
      g.step(1 / 60);
      if (!loin) continue;
      e.p.set(x - loin * Math.sin(t), 0, z - loin * Math.cos(t));
      e.p.y = g.H(e.p.x, e.p.z);
      e.g.position.copy(e.p);
      e.g.rotation.y = e.yaw = t + Math.PI;
      e.g.visible = true;
      e.anim(1 / 60, 0, 0);
    }
    document.getElementById('tip').style.visibility = 'hidden';
    g.draw();
  }, v);
  await pg.screenshot({path: ici(`itch/ecran-${i + 1}.png`), timeout: 90000});
  await pg.close();
}
await b.close();
rmSync(ici('itch/jeu'), {recursive: true, force: true});
