// Assemble src/ dans dist/ : le site complet (index.html et lib/), à ouvrir sur son ordinateur ou à héberger tel quel,
// et contenu.html, le jeu sans son enveloppe, pour la page partagée sur claude.ai qui ajoute la sienne
import {readFileSync, readdirSync, writeFileSync, mkdirSync, copyFileSync} from 'node:fs';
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

// adresse du site : les messageries veulent une adresse complète pour afficher l'image du lien (outils/partage.mjs la refait)
const SITE = 'https://ligne-de-rupture.garcia31benjamin03.workers.dev/';
const {version} = JSON.parse(texte('package.json'));
const html = texte('src/page.html')
  .replace('NUMERO', version)
  .replace('ADRESSE', SITE)
  .replace('<!-- STYLE -->\n', () => {
    const css = texte('src/style.css').replace('POLICE', () => 'data:font/woff2;base64,' + base64('assets/polices/ligne-pixel.woff2'));
    return `<style>\n${css}</style>\n`;
  })
  .replace('<!-- SCRIPT -->\n', () => {
    const donnees = `const GLB_SURV='${base64('assets/survivant.glb')}',SFX=${JSON.stringify(sons)},VERSION='${version}';`;
    return `<script>\n${donnees}\n${js.replaceAll('</script', '<\\/script')}</script>\n`;
  });

mkdirSync(new URL('dist/lib/', root), {recursive: true});
writeFileSync(new URL('dist/contenu.html', root), html);
// le site a sa propre copie de three.js : il ne dépend de personne d'autre, et marche même sans connexion
const CDN = /https:\/\/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\/([\w./]+)/g;
const site = html.replace(CDN, (_, f) => {
  const nom = 'lib/' + f.split('/').pop();
  copyFileSync(new URL('node_modules/three/' + f, root), new URL('dist/' + nom, root));
  return nom;
});
// ce que Cloudflare ne doit pas mettre en ligne, et quelques en-têtes de prudence
writeFileSync(new URL('dist/.assetsignore', root), 'contenu.html\n');
writeFileSync(
  new URL('dist/_headers', root),
  '/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n'
);
copyFileSync(new URL('assets/partage.jpg', root), new URL('dist/partage.jpg', root));
const phrase = 'Un jeu de tir en 3D dans le navigateur : arrivez les mains vides, fouillez le village, survivez aux quatorze autres.',
  icone = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#21252d"/><path d="M4 21h7l4-10 4 13 3-8h6" fill="none" stroke="#d9a94f" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
// le titre et les métadonnées vont dans l'en-tête, le reste dans le corps
const coupe = site.indexOf('<style>'),
  tete = site.slice(0, coupe).replace(/<meta name="claude:[^\n]*\n/g, ''),
  corps = site.slice(coupe);
writeFileSync(
  new URL('dist/index.html', root),
  `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${tete}<meta name="description" content="${phrase}">
<meta property="og:title" content="Ligne de rupture">
<meta property="og:description" content="${phrase}">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}">
<meta property="og:locale" content="fr_FR">
<meta property="og:image" content="${SITE}partage.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Six joueurs armés devant l'église du village">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#21252d">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(icone)}">
</head>
<body>
${corps}</body>
</html>
`
);
console.log(`dist/index.html : ${(html.length / 1024).toFixed(0)} Ko`);
