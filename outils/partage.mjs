// Refait assets/partage.jpg, l'image qui accompagne le lien du jeu quand on le partage : node build.mjs, puis node outils/partage.mjs
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const root = new URL('..', import.meta.url);
const b = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
});
const pg = await b.newPage({viewport: {width: 1200, height: 630}});
await pg.route('**/*', r => {
  const p = new URL(r.request().url()).pathname;
  if (!/^\/(lib\/\w+(\.min)?\.js)?$/.test(p)) return r.abort();
  return r.fulfill({
    body: readFileSync(new URL('dist' + (p === '/' ? '/index.html' : p), root)),
    contentType: p === '/' ? 'text/html' : 'text/javascript'
  });
});
// l'image est figée : c'est nous qui avançons le temps
await pg.addInitScript('window.requestAnimationFrame=()=>1');
await pg.goto('http://jeu.test/', {waitUntil: 'domcontentloaded'});
await pg.waitForFunction('window.__g&&__g.SV');
await pg.addStyleTag({
  content: `#menu .in>:not(h1){display:none!important}
#menu h1{position:fixed;left:48px;bottom:34px;width:520px;margin:0;font-size:90px!important;line-height:1!important}
#menu{background:linear-gradient(35deg,rgba(16,20,28,.86),rgba(16,20,28,.35) 34%,rgba(16,20,28,0) 52%)!important;overflow:hidden}`
});
await pg.evaluate(() => {
  __g.cfg.q = 2;
  dispatchEvent(new Event('resize'));
  for (let i = 0; i < 90; i++) __g.step(1 / 60);
  __g.draw();
});
await pg.screenshot({path: fileURLToPath(new URL('assets/partage.jpg', root)), type: 'jpeg', quality: 86});
await b.close();
