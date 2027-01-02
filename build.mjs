// Assemble src/ dans dist/ : le site complet (index.html et lib/), à ouvrir sur son ordinateur ou à héberger tel quel ; en/, le même en
// anglais, avec les mêmes images ; et contenu.html, le jeu sans son enveloppe, pour la page partagée sur claude.ai qui ajoute la sienne
import {readFileSync, readdirSync, writeFileSync, mkdirSync, copyFileSync} from 'node:fs';
import {transformSync} from 'esbuild';
import {traduireCode, traduirePage, traduireStyle} from './outils/langue.mjs';
import en from './src/langues/en.mjs';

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

// adresse du site : les messageries veulent une adresse complète pour afficher l'image du lien (outils/partage.mjs la refait)
const SITE = 'https://tetrazz.com/',
  // l'adresse écrite dans les mentions légales : elle doit recevoir le courrier (Cloudflare, « Email Routing »)
  CONTACT = 'contact@tetrazz.com';
const {version} = JSON.parse(texte('package.json')),
  fichier = (p, t) => writeFileSync(new URL('dist/' + p, root), t),
  copie = (de, vers) => copyFileSync(new URL(de, root), new URL('dist/' + vers, root));
for (const d of ['lib', 'img', 'polices', 'en']) mkdirSync(new URL(`dist/${d}/`, root), {recursive: true});

/* ---- les deux langues ---- */
// dossier : où vit le site dans cette langue ; racine : pour en remonter ; pages : [adresse, titre, description]
const LANGUES = {
  fr: {
    nom: 'Français',
    dossier: '',
    racine: '',
    locale: 'fr_FR',
    titre: 'Tetrazz, FPS tactique en ligne',
    phrase:
      'Tetrazz est un FPS tactique en ligne, dans le navigateur, seul ou entre amis : arrivez les mains vides, fouillez le village, survivez.',
    image: 'Un soldat de dos dans un champ de blé, face au clocher du village',
    jouer: 'Jouer',
    site: 'Le site',
    retour: 'Tetrazz, revenir au jeu',
    perdu: 'Page introuvable',
    pages: [
      ['a-propos', 'À propos', 'Tetrazz est un FPS tactique en ligne, né avec la hausse du prix des composants pour PC.'],
      ['mentions-legales', 'Mentions légales', 'Éditeur, hébergeur, droits d’auteur et crédits du jeu Tetrazz.'],
      ['vie-privee', 'Vie privée', 'Ce que Tetrazz garde, où, et comment l’effacer.']
    ],
    code: (_, c) => c,
    page: h => h,
    style: c => c
  },
  en: {
    nom: 'English',
    dossier: 'en/',
    racine: '../',
    locale: 'en_US',
    titre: 'Tetrazz, online tactical FPS',
    phrase: 'Tetrazz is an online tactical FPS, in your browser, alone or with friends: arrive empty-handed, search the village, survive.',
    image: 'A soldier seen from behind in a wheat field, facing the village bell tower',
    jouer: 'Play',
    site: 'The site',
    retour: 'Tetrazz, back to the game',
    perdu: 'Page not found',
    pages: [
      ['about', 'About', 'Tetrazz is an online tactical FPS, born when PC parts got more expensive.'],
      ['legal', 'Legal notice', 'Publisher, host, copyright and credits of the game Tetrazz.'],
      ['privacy', 'Privacy', 'What Tetrazz keeps, where, and how to erase it.']
    ],
    code: (n, c) => traduireCode(n, c, en),
    page: h => traduirePage(h, en),
    style: c => traduireStyle(c, en)
  }
};
const icone = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#97402f" d="M1 5 12 2 31 1l-1 17-1 13-17-1L2 31z"/><path fill="#f1ead9" d="M7 7.5 25 6v6.2L15.7 20.5 25.3 20l-.6 6.8L6 27.500V21l9.3-8.2L6.8 13z"/></svg>`;
// la première fois, chacun arrive dans la langue de son navigateur ; ensuite, dans celle qu'il a choisie. Seulement sur notre site :
// ailleurs (itch.io, un dossier sur l'ordinateur), l'autre langue n'est pas à cette adresse. Les moteurs de recherche voient les deux
const aiguiller = (ici, la) =>
  `<script>{let v='';try{v=localStorage.getItem('ldr-langue')}catch{}const n=navigator,w=v||(/^fr/i.test(n.language||'')?'fr':'en');` +
  `if(w!=='${ici}'&&!n.webdriver&&/(^|\\.)tetrazz\\.com$|\\.workers\\.dev$|^localhost$/.test(location.hostname)&&!/bot|crawl|spider|slurp|preview|facebook|whatsapp|discord/i.test(n.userAgent))location.replace('${la}'+location.search+location.hash)}</script>`;

// le jeu, entier, dans une page : ce qui suit n'est pas encore rangé à sa place sur le site
function assembler(L, autre) {
  // les noms restent lisibles, pour que les messages d'erreur le soient aussi
  const js = transformSync(
    `{\n'use strict';\n${liste('src/js/', '.js')
      .map(n => L.code(n, texte('src/js/' + n)))
      .join('')}}`,
    {
      minifyWhitespace: true,
      minifySyntax: true,
      charset: 'utf8'
    }
  ).code;
  let page = L.page(texte('src/page.html'));
  // les pages du site ont une adresse dans chaque langue
  LANGUES.fr.pages.forEach(([n], i) => (page = page.replaceAll(`href="${n}.html"`, `href="${L.pages[i][0]}.html"`)));
  return page
    .replace('NUMERO', version)
    .replace('ADRESSE', SITE + L.dossier)
    .replace(
      '<!-- LANGUE -->',
      `<a id="langue" href="${L.racine}${autre.dossier || (L.racine ? '' : './')}" hreflang="${autre.code_}" lang="${autre.code_}">${autre.nom}</a>`
    )
    .replace('<!-- STYLE -->\n', () => {
      const police = n => () => 'data:font/woff2;base64,' + base64(`assets/polices/${n}.woff2`),
        css = L.style(texte('src/style.css')).replace('GASOEK', police('gasoek-one')).replace('JOST', police('jost'));
      return `<style>\n${css}</style>\n`;
    })
    .replace('<!-- SCRIPT -->\n', () => {
      const donnees = `const GLB_SURV='${base64('assets/survivant.glb')}',SFX=${JSON.stringify(sons)},VERSION='${version}';`;
      return `<script>\n${donnees}\n${js.replaceAll('</script', '<\\/script')}</script>\n`;
    });
}
LANGUES.fr.code_ = 'fr';
LANGUES.en.code_ = 'en';

const IMAGE = /IMAGE\(([\w.-]+)\)/g,
  // le site a sa propre copie de three.js : il ne dépend de personne d'autre, et marche même sans connexion
  CDN = /https:\/\/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\/([\w./]+)/g,
  // la même page dans chaque langue, pour les moteurs de recherche
  alternes = (fr, en_) =>
    `<link rel="alternate" hreflang="fr" href="${SITE}${fr}">\n<link rel="alternate" hreflang="en" href="${SITE}en/${en_}">\n<link rel="alternate" hreflang="x-default" href="${SITE}en/${en_}">\n`;
let poids = 0;
for (const [code, L] of Object.entries(LANGUES)) {
  const autre = LANGUES[code === 'fr' ? 'en' : 'fr'],
    html = assembler(L, autre),
    ici = SITE + L.dossier;
  poids ||= html.length;
  // les images de l'accueil : dans la page partagée, elles sont dedans ; sur le site, à part, et l'accueil s'affiche sans attendre le reste
  if (code === 'fr')
    fichier(
      'contenu.html',
      html
        .replace(IMAGE, (_, f) => `data:image/${f.split('.').pop()};base64,${base64('assets/menu/' + f)}`)
        .replace(/href="([a-z-]+)\.html"/g, `href="${SITE}$1" target="_blank" rel="noopener"`)
        .replace('href="en/"', `href="${SITE}en/" target="_blank" rel="noopener"`)
    );
  const site = html
    .replace(CDN, (_, f) => {
      const nom = 'lib/' + f.split('/').pop();
      copie('node_modules/three/' + f, nom);
      return L.racine + nom;
    })
    .replace(IMAGE, (_, f) => {
      copie('assets/menu/' + f, 'img/' + f);
      return L.racine + 'img/' + f;
    });
  // le titre et les métadonnées vont dans l'en-tête, le reste dans le corps
  const coupe = site.indexOf('<style>'),
    tete = site
      .slice(0, coupe)
      .replace(/<meta name="claude:[^\n]*\n/g, '')
      .replace('<title>Tetrazz</title>', `<title>${L.titre}</title>`),
    corps = site.slice(coupe);
  fichier(
    L.dossier + 'index.html',
    `<!doctype html>
<html lang="${code}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<script>if (location.hostname.startsWith('www.')) location.replace(location.href.replace('//www.', '//'));</script>
${aiguiller(code, code === 'fr' ? 'en/' : '../')}
${tete}<meta name="description" content="${L.phrase}">
<meta property="og:title" content="Tetrazz">
<meta property="og:description" content="${L.phrase}">
<meta property="og:type" content="website">
<meta property="og:url" content="${ici}">
<meta property="og:locale" content="${L.locale}">
<meta property="og:locale:alternate" content="${autre.locale}">
<meta property="og:image" content="${SITE}partage.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${L.image}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#93ada7">
<link rel="canonical" href="${ici}">
${alternes('', '')}<link rel="icon" type="image/svg+xml" href="${L.racine}icone.svg">
<link rel="apple-touch-icon" href="${L.racine}icone.png">
<link rel="manifest" href="jeu.webmanifest">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Tetrazz">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
</head>
<body>
${corps}</body>
</html>
`
  );
  // posé sur l'écran d'accueil d'un téléphone, le jeu s'ouvre en plein écran, comme une application
  fichier(
    L.dossier + 'jeu.webmanifest',
    JSON.stringify({
      name: 'Tetrazz',
      short_name: 'Tetrazz',
      description: L.phrase,
      lang: code,
      start_url: './',
      scope: './',
      display: 'fullscreen',
      orientation: 'landscape',
      background_color: '#93ada7',
      theme_color: '#93ada7',
      icons: [
        {src: L.racine + 'icone.svg', sizes: 'any', type: 'image/svg+xml'},
        {src: L.racine + 'icone.png', sizes: '180x180', type: 'image/png'}
      ]
    })
  );
  // Les autres pages du site : de simples pages, qui s'ouvrent sans charger le jeu
  const logo = /<svg id="logo"[^]*?<\/svg>/.exec(html)[0].replace(' id="logo"', ''),
    // la page d'erreur peut s'afficher à n'importe quelle adresse : ses liens partent de la racine
    page = (rang, nom, titre, dit) => {
      const perdu = rang < 0,
        base = perdu ? '/' : L.racine,
        la = perdu ? '/' + L.dossier : '',
        liens = L.pages.map(([n, t]) => `<a href="${la}${n}.html"${n === nom ? ' aria-current="page"' : ''}>${t}</a>`).join(''),
        // la même page dans l'autre langue
        autrement = `${base}${autre.dossier}${perdu ? '' : autre.pages[rang][0] + '.html'}`,
        source = `src/site/${L.dossier}${nom}.html`;
      return `<!doctype html>
<html lang="${code}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${titre} - Tetrazz</title>
${perdu ? '<meta name="robots" content="noindex">' : `<meta name="description" content="${dit}">\n<link rel="canonical" href="${ici}${nom}">\n${alternes(LANGUES.fr.pages[rang][0], LANGUES.en.pages[rang][0])}`.trimEnd()}
<meta name="theme-color" content="#93ada7">
<link rel="icon" type="image/svg+xml" href="${base}icone.svg">
<link rel="apple-touch-icon" href="${base}icone.png">
<style>
${texte('src/site/site.css').replaceAll('BASE', base)}</style>
</head>
<body>
<header><nav aria-label="${L.site}"><a href="${la || 'index.html'}">${L.jouer}</a>${liens}<a href="${autrement}" hreflang="${autre.code_}" lang="${autre.code_}" onclick="try{localStorage.setItem('ldr-langue','${autre.code_}')}catch{}">${autre.nom}</a></nav>
<a class="marque" href="${la || 'index.html'}" aria-label="${L.retour}">${logo}</a></header>
<main>
${texte(source).replaceAll('CONTACT', CONTACT)}</main>
<footer><span>© 2026-2027 Tetrazz</span></footer>
</body>
</html>
`;
    };
  L.pages.forEach((p, i) => fichier(`${L.dossier}${p[0]}.html`, page(i, ...p)));
  fichier(L.dossier + '404.html', page(-1, '404', L.perdu, ''));
}
// ce que Cloudflare ne doit pas mettre en ligne, et quelques en-têtes de prudence
fichier('.assetsignore', 'contenu.html\n');
fichier('_headers', '/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n');
copie('assets/partage.jpg', 'partage.jpg');
for (const f of ['gasoek-one.woff2', 'jost.woff2', 'OFL.txt']) copie('assets/polices/' + f, 'polices/' + f);
copie('node_modules/three/LICENSE', 'lib/LICENCE-three.txt');
fichier('icone.svg', icone);
copie('assets/icone.png', 'icone.png');
// pour les moteurs de recherche
fichier('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
fichier(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.values(LANGUES)
  .flatMap(L => ['', ...L.pages.map(p => p[0])].map(n => `<url><loc>${SITE}${L.dossier}${n}</loc></url>`))
  .join('\n')}
</urlset>
`
);
console.log(
  `dist/index.html : ${(poids / 1024).toFixed(0)} Ko, la même en anglais dans dist/en/, et ${LANGUES.fr.pages.length} pages dans chaque langue`
);
