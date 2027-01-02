// Traduire le jeu au moment de l'assembler : chaque texte français du code et de la page est remplacé par celui du dictionnaire
// (src/langues/en.mjs). Le code, lui, reste écrit en français. outils/verifie.mjs s'en sert pour dire ce qui manque.
import {createRequire} from 'node:module';
const {parse} = createRequire(import.meta.url)('acorn');

// ce que lit un joueur : des mots accentués, plusieurs mots, ou un mot qui commence par une majuscule…
const visible = t =>
  !/gl_|diffuseColor|sampler2D|smoothstep|<span class|\bvec[234]\b|#include|uniform |varying |void main|<\/?(path|svg|rect|g|circle)\b/.test(
    t
  ) &&
  (/[àâçéèêëîïôûùœÀÉÈÊÎÔ’«»…]/.test(t) || /[A-Za-zÀ-ÿ]{2,} [a-zà-ÿ]{1,}/.test(t) || /^[A-ZÀÉÈ][a-zà-ÿ]{2,}/.test(t));
// … sauf ce qui ne sert qu'au code : touches du clavier, os du squelette, sélecteurs, couleurs, enseignes peintes, messages pour moi
const INTERNE = [
  /^(Key[A-Z]?|Digit\d?|Mouse\d?|Wheel(Down|Up)|Space|Tab|Escape|Enter|(Shift|Control|Alt|Meta)(Left|Right)|Option|Ctrl|Alt|Alt Gr|Pause|Laser|Direction|Rare|Grenade|Flash|Centre)$/,
  /^(Index1|Middle1|Ring1|Pinky1|Thumb1|Death|Idle_Gun|Abdomen|Torso|Head|Foot[LR]?|(Upper|Lower)(Arm|Leg)[LR]?|Wrist|Chest|Hips|BufferGeometry)$/,
  /^(Morel|Fabre|Lenoir|Garnier|Roussel|Blanc|Volk|Dragan|Kessler|Orlov|Varga|Steiner|Novak|Reiss|DualSense|Explosion|Zone)$/,
  /^[#.][\w-]+[ []|^(obj|ar|kr|li|ck|dec|arme) [a-z]+$|^button,|^([0-9a-f]{6} )+|^rgba?\(|px |^\d+ \d+/,
  /^[^a-zà-ÿ]*$/,
  /^(three\.js|sorte de sol inconnue|modèle$|Erreur audio)/,
  /^(…)$/
];
const enClair = t => visible(t) && !INTERNE.some(r => r.test(t));

const cle = n => n.quasis.map((q, i) => q.value.cooked + (i < n.quasis.length - 1 ? '${' + (i + 1) + '}' : '')).join('');
// rend le code traduit ; manque(texte, ligne) : un texte sans traduction ; servi : les clés employées
export function traduireCode(fichier, source, dico, manque = () => {}, servi = new Set()) {
  const D = dico.code[fichier] || {},
    lignes = source.split('\n'),
    arbre = parse(source, {ecmaVersion: 2022, locations: true}),
    // les clés précises d'abord : « mot @ extrait de la ligne »
    precises = Object.keys(D)
      .filter(k => k.includes(' @ '))
      .map(k => [k, ...k.split(' @ ')]),
    chercher = (t, l) => {
      for (const [k, mot, extrait] of precises)
        if (mot === t && lignes[l - 1].includes(extrait)) {
          servi.add(fichier + '|' + k);
          return D[k];
        }
      if (!Object.hasOwn(D, t)) return;
      servi.add(fichier + '|' + t);
      return D[t];
    };
  // le texte du nœud, une fois traduit tout ce qu'il contient
  const ecrire = n => {
    const coupes = [];
    const visiter = (m, parent, ou) => {
      if (Array.isArray(m)) return m.forEach(e => visiter(e, parent, ou));
      if (!m || typeof m.type !== 'string') return;
      if (m !== n || n.type === 'Program') {
        const texte = m.type === 'Literal' && typeof m.value === 'string' ? m.value : m.type === 'TemplateLiteral' ? cle(m) : null;
        // le nom d'une propriété n'est pas un texte
        if (texte !== null && !(parent && parent.type === 'Property' && ou === 'key' && !parent.computed)) {
          const t = chercher(texte, m.loc.start.line);
          if (t !== undefined) {
            coupes.push([m.start, m.end, m.type === 'Literal' ? JSON.stringify(t) : gabarit(m, t)]);
            return;
          }
          if (enClair(texte)) manque(texte, m.loc.start.line);
        }
      }
      for (const k in m) if (k !== 'loc') visiter(m[k], m, k);
    };
    visiter(n, null, '');
    let s = source.slice(n.start, n.end);
    for (const [a, b, t] of coupes.sort((p, q) => q[0] - p[0])) s = s.slice(0, a - n.start) + t + s.slice(b - n.start);
    return s;
  };
  // un littéral au bout d'une expression `${…}` est lui-même à traduire
  const expression = e => {
    if (e.type === 'Literal' || e.type === 'TemplateLiteral') {
      const texte = e.type === 'Literal' ? e.value : cle(e),
        t = typeof texte === 'string' ? chercher(texte, e.loc.start.line) : undefined;
      if (t !== undefined) return e.type === 'Literal' ? JSON.stringify(t) : gabarit(e, t);
    }
    return ecrire(e);
  };
  const gabarit = (m, t) =>
    '`' +
    t
      .split(/(\$\{\d+\})/)
      .map(p => {
        const q = /^\$\{(\d+)\}$/.exec(p);
        return q ? '${' + expression(m.expressions[q[1] - 1]) + '}' : p.replace(/[\\`]/g, '\\$&').replace(/\$\{/g, '\\${');
      })
      .join('') +
    '`';
  return ecrire(arbre);
}
// la page : ses textes, et ceux de quelques attributs
export function traduirePage(html, dico, manque = () => {}, servi = new Set()) {
  const dire = t => {
    const c = t.trim().replace(/\s+/g, ' ');
    if (!/[A-Za-zÀ-ÿ]{2}/.test(c)) return t;
    if (!Object.hasOwn(dico.page, c)) {
      manque(c, 0);
      return t;
    }
    servi.add('page|' + c);
    return t.replace(t.trim(), () => dico.page[c]);
  };
  const tete = html.indexOf('<!-- STYLE -->');
  return (
    html.slice(0, tete) +
    html
      .slice(tete)
      .replace(/(<script[^]*?<\/script>|<!--[^]*?-->|<svg[^]*?<\/svg>)|(?<=>)([^<]+)(?=<)/g, (q, saut, t) => (saut ? q : dire(t)))
      .replace(/ (placeholder|aria-label|title)="([^"]+)"/g, (q, a, t) => ` ${a}="${dire(t)}"`)
  );
}
export function traduireStyle(css, dico, servi = new Set()) {
  for (const [f, e] of Object.entries(dico.style))
    if (css.includes(`"${f}"`)) {
      servi.add('style|' + f);
      css = css.replaceAll(`"${f}"`, () => `"${e}"`);
    }
  return css;
}
// ce qui manque au dictionnaire, et ce qui n'y sert plus
export function bilan(dico, page, style, fichiers) {
  const pb = [],
    servi = new Set();
  traduirePage(page, dico, t => pb.push(`src/page.html : sans traduction « ${t} »`), servi);
  traduireStyle(style, dico, servi);
  for (const [f, s] of fichiers) traduireCode(f, s, dico, (t, l) => pb.push(`src/js/${f}:${l} sans traduction « ${t} »`), servi);
  const voir = (ou, l) =>
    Object.keys(l).forEach(k => servi.has(ou + '|' + k) || pb.push(`src/langues/en.mjs : ne sert plus, ${ou} « ${k} »`));
  voir('page', dico.page);
  voir('style', dico.style);
  for (const f in dico.code) voir(f, dico.code[f]);
  return pb;
}
