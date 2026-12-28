// Refait assets/partage.jpg, l'image qui accompagne le lien du jeu quand on le partage : node build.mjs, puis node outils/partage.mjs
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const root = new URL('..', import.meta.url);
const b = await chromium.launch();
const pg = await b.newPage({viewport: {width: 1200, height: 630}});
await pg.route('**/*', r => {
  const p = new URL(r.request().url()).pathname;
  if (p === '/') return r.fulfill({body: readFileSync(new URL('dist/index.html', root)), contentType: 'text/html'});
  if (/^\/(img|lib)\/[\w.-]+$/.test(p)) return r.fulfill({body: readFileSync(new URL('dist' + p, root))});
  return r.abort();
});
await pg.goto('http://jeu.test/', {waitUntil: 'load'});
// l'affiche de l'accueil, sans ses boutons
await pg.addStyleTag({content: '.hm,.modes{display:none!important}.b{animation:none!important}'});
await pg.waitForTimeout(500);
await pg.screenshot({path: fileURLToPath(new URL('assets/partage.jpg', root)), type: 'jpeg', quality: 86});
await b.close();
