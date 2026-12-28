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
const SITE = 'https://tetrazz.com/';
const {version} = JSON.parse(texte('package.json'));
const html = texte('src/page.html')
  .replace('NUMERO', version)
  .replace('ADRESSE', SITE)
  .replace('<!-- STYLE -->\n', () => {
    const police = n => () => 'data:font/woff2;base64,' + base64(`assets/polices/${n}.woff2`),
      css = texte('src/style.css')
        .replace('POLICE', police('sofia-sans'))
        .replace('GASOEK', police('gasoek-one'))
        .replace('JOST', police('jost'));
    return `<style>\n${css}</style>\n`;
  })
  .replace('<!-- SCRIPT -->\n', () => {
    const donnees = `const GLB_SURV='${base64('assets/survivant.glb')}',SFX=${JSON.stringify(sons)},VERSION='${version}';`;
    return `<script>\n${donnees}\n${js.replaceAll('</script', '<\\/script')}</script>\n`;
  });

mkdirSync(new URL('dist/lib/', root), {recursive: true});
mkdirSync(new URL('dist/img/', root), {recursive: true});
// les images de l'accueil : dans la page partagée, elles sont dedans ; sur le site, à part, et l'accueil s'affiche sans attendre le reste
const IMAGE = /IMAGE\(([\w.-]+)\)/g,
  contenu = html.replace(IMAGE, (_, f) => `data:image/${f.split('.').pop()};base64,${base64('assets/menu/' + f)}`);
writeFileSync(new URL('dist/contenu.html', root), contenu);
// le site a sa propre copie de three.js : il ne dépend de personne d'autre, et marche même sans connexion
const CDN = /https:\/\/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\/([\w./]+)/g;
const site = html
  .replace(CDN, (_, f) => {
    const nom = 'lib/' + f.split('/').pop();
    copyFileSync(new URL('node_modules/three/' + f, root), new URL('dist/' + nom, root));
    return nom;
  })
  .replace(IMAGE, (_, f) => {
    copyFileSync(new URL('assets/menu/' + f, root), new URL('dist/img/' + f, root));
    return 'img/' + f;
  });
// ce que Cloudflare ne doit pas mettre en ligne, et quelques en-têtes de prudence
writeFileSync(new URL('dist/.assetsignore', root), 'contenu.html\n');
writeFileSync(
  new URL('dist/_headers', root),
  '/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n'
);
copyFileSync(new URL('assets/partage.jpg', root), new URL('dist/partage.jpg', root));
const phrase = 'Un jeu de tir en 3D dans le navigateur : arrivez les mains vides, fouillez le village, survivez aux quatorze autres.',
  icone = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#97402f" d="M1 5 12 2 31 1l-1 17-1 13-17-1L2 31z"/><path fill="#f1ead9" d="M7 7.5 25 6v6.2L15.7 20.5 25.3 20l-.6 6.8L6 27.500V21l9.3-8.2L6.8 13z"/></svg>`;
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
<script>if (location.hostname.startsWith('www.')) location.replace(location.href.replace('//www.', '//'));</script>
${tete}<meta name="description" content="${phrase}">
<meta property="og:title" content="Tetrazz">
<meta property="og:description" content="${phrase}">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}">
<meta property="og:locale" content="fr_FR">
<meta property="og:image" content="${SITE}partage.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Un soldat de dos dans un champ de blé, face au clocher du village">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#93ada7">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(icone)}">
</head>
<body>
${corps}</body>
</html>
`
);
console.log(`dist/index.html : ${(html.length / 1024).toFixed(0)} Ko`);
