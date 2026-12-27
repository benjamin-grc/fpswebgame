// Assemble src/ en une seule page : dist/index.html
import {readFileSync as rd, readdirSync, writeFileSync, mkdirSync} from 'node:fs';
const root = new URL('.', import.meta.url), f = p => rd(new URL(p, root), 'utf8');
const js = readdirSync(new URL('src/js/', root)).filter(n => n.endsWith('.js')).sort().map(n => f('src/js/' + n)).join('');
const glb = rd(new URL('assets/survivant.glb', root)).toString('base64');
const police = rd(new URL('assets/polices/ligne-pixel.woff2', root)).toString('base64');
const sons = {};
for (const n of readdirSync(new URL('assets/sons/', root)).filter(n => n.endsWith('.mp3')).sort()) (sons[n.replace(/-\d+\.mp3$/, '')] ||= []).push(rd(new URL('assets/sons/' + n, root)).toString('base64'));
const html = f('src/page.html')
  .replace('<!-- STYLE -->\n', () => `<style>\n${f('src/style.css').replace('POLICE', () => 'data:font/woff2;base64,' + police)}</style>\n`)
  .replace('<!-- SCRIPT -->\n', () => `<script>\n{\n'use strict';\nconst GLB_SURV='${glb}';\nconst SFX=${JSON.stringify(sons)};\n${js}}\n</script>\n`);
mkdirSync(new URL('dist/', root), {recursive: true});
writeFileSync(new URL('dist/index.html', root), html);
console.log(`dist/index.html : ${(html.length / 1024).toFixed(0)} Ko`);
