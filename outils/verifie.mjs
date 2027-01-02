// Cherche les erreurs sans lancer le jeu : noms inconnus, code jamais utilisé, doublons, fautes de forme.
// Tous les fichiers de src/js partagent la même portée : on les vérifie donc ensemble, puis on retrouve la ligne d'origine.
import {readFileSync, readdirSync} from 'node:fs';
import {Linter} from 'eslint';
import globals from 'globals';
import prettier from 'prettier';
import {bilan} from './langue.mjs';
import en from '../src/langues/en.mjs';

const dir = new URL('../src/js/', import.meta.url);
const noms = readdirSync(dir)
  .filter(n => n.endsWith('.js'))
  .sort();
const reglages = JSON.parse(readFileSync(new URL('../.prettierrc.json', import.meta.url), 'utf8'));
const debuts = [];
let code = "(() => {\n'use strict';\nconst GLB_SURV = '', SFX = {}, VERSION = '';\n",
  ligne = 4,
  erreurs = 0;
const dire = t => {
  erreurs++;
  console.log(t);
};
for (const n of noms) {
  const c = readFileSync(new URL(n, dir), 'utf8');
  debuts.push([ligne, n]);
  ligne += c.split('\n').length - 1;
  code += c;
  if (!(await prettier.check(c, {...reglages, parser: 'babel'}))) dire(`src/js/${n} : mise en forme à refaire (npm run format)`);
}
code += '})();\n';
const ou = l => {
  const [d, n] = debuts.findLast(([d]) => d <= l) || [0, '?'];
  return `src/js/${n}:${l - d + 1}`;
};
const regles = {
  'no-redeclare': 'error',
  'no-undef': 2,
  'no-unused-vars': [2, {args: 'after-used', caughtErrors: 'none', varsIgnorePattern: '^GLB_SURV$|^SFX$|^VERSION$'}],
  'no-dupe-keys': 2,
  'no-dupe-else-if': 2,
  'no-unreachable': 2,
  'no-const-assign': 2,
  'no-func-assign': 2,
  'no-self-assign': 2,
  'no-constant-condition': [2, {checkLoops: false}],
  'no-duplicate-case': 2,
  'no-fallthrough': 2,
  'use-isnan': 2,
  'valid-typeof': 2,
  'no-shadow-restricted-names': 2,
  'no-useless-assignment': 2
};
const messages = new Linter().verify(code, {
  languageOptions: {ecmaVersion: 2023, sourceType: 'script', globals: {...globals.browser, THREE: 'readonly'}},
  rules: regles
});
for (const m of messages) dire(`${ou(m.line)} ${m.message}`);
// la version anglaise : rien d'oublié, rien de trop
{
  const lire = p => readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');
  for (const t of bilan(
    en,
    lire('page.html'),
    lire('style.css'),
    noms.map(n => [n, readFileSync(new URL(n, dir), 'utf8')])
  ))
    dire(t);
}
// le serveur, lui, est fait de modules à part
for (const n of readdirSync(new URL('../serveur/', import.meta.url))) {
  const s = readFileSync(new URL('../serveur/' + n, import.meta.url), 'utf8');
  if (!(await prettier.check(s, {...reglages, parser: 'babel'}))) dire(`serveur/${n} : mise en forme à refaire (npm run format)`);
  for (const m of new Linter().verify(s, {
    languageOptions: {ecmaVersion: 2023, sourceType: 'module', globals: {...globals.serviceworker, WebSocketPair: 'readonly'}},
    rules: regles
  }))
    dire(`serveur/${n}:${m.line} ${m.message}`);
}
console.log(erreurs ? `${erreurs} problème(s)` : `OK, ${noms.length} fichiers, ${ligne - 4} lignes`);
process.exit(erreurs ? 1 : 0);
