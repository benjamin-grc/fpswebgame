// Assemble src/ en une seule page : dist/index.html, à ouvrir ou à héberger telle quelle,
// et dist/contenu.html, la même sans son enveloppe, pour la page partagée sur claude.ai qui ajoute la sienne
import {readFileSync, readdirSync, writeFileSync, mkdirSync} from 'node:fs';
import {transformSync} from 'esbuild';

const root = new URL('.', import.meta.url);
const texte = p => readFileSync(new URL(p, root), 'utf8');
const base64 = p => readFileSync(new URL(p, root)).toString('base64');
const liste = (d, ext) =>
  readdirSync(new URL(d, root))
    .filter(n => n.endsWith(ext))
    .sort();

// plusieurs prises d'un même son : porte-1.mp3, porte-2.mp3… → SFX.porte = [prise 1, prise 2…]
const sons = {};
for (const n of liste('assets/sons/', '.mp3')) (sons[n.replace(/-\d+\.mp3$/, '')] ||= []).push(base64('assets/sons/' + n));

// les noms restent lisibles, pour que les messages d'erreur le soient aussi
const js = transformSync(
  `{\n'use strict';\n${liste('src/js/', '.js')
    .map(n => texte('src/js/' + n))
    .join('')}}`,
  {
    minifyWhitespace: true,
    minifySyntax: true,
    charset: 'utf8'
  }
).code;

const html = texte('src/page.html')
  .replace('<!-- STYLE -->\n', () => {
    const css = texte('src/style.css').replace('POLICE', () => 'data:font/woff2;base64,' + base64('assets/polices/ligne-pixel.woff2'));
    return `<style>\n${css}</style>\n`;
  })
  .replace('<!-- SCRIPT -->\n', () => {
    const donnees = `const GLB_SURV='${base64('assets/survivant.glb')}',SFX=${JSON.stringify(sons)};`;
    return `<script>\n${donnees}\n${js.replaceAll('</script', '<\\/script')}</script>\n`;
  });

mkdirSync(new URL('dist/', root), {recursive: true});
writeFileSync(new URL('dist/contenu.html', root), html);
// le titre et les métadonnées vont dans l'en-tête, le reste dans le corps
const coupe = html.indexOf('<style>'),
  tete = html.slice(0, coupe),
  corps = html.slice(coupe);
writeFileSync(
  new URL('dist/index.html', root),
  `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${tete}</head>
<body>
${corps}</body>
</html>
`
);
console.log(`dist/index.html : ${(html.length / 1024).toFixed(0)} Ko`);
