// Les skins et les caisses d'un joueur, gardés avec son niveau. Le jeu envoie toute sa collection ; aucun de ses nombres ne diminue jamais,
// on garde donc le plus grand de chacun : deux appareils qui ont joué chacun de leur côté s'y retrouvent, quel que soit l'ordre.
// (Le jeu fait la même chose de son côté : src/js/7995-collection.js.) Ce ne sont que des couleurs : tricher ici ne donne aucun avantage.
const entier = (v, max) => (Number.isInteger(v) && v > 0 ? Math.min(v, max) : 0);

export function reunir(...l) {
  const g = {p: 0, w: 0, n: 1, o: {v: 0, m: 0, l: 0}, s: {}, a: {}, e: {}};
  for (const q of l) {
    if (!q || typeof q !== 'object') continue;
    for (const [k, max] of [
      ['p', 1e7],
      ['w', 1e5],
      ['n', 100]
    ])
      g[k] = Math.max(g[k], entier(q[k], max));
    for (const k in g.o) g.o[k] = Math.max(g.o[k], entier(q.o?.[k], 1e6));
    for (const t of ['s', 'a'])
      for (const [c, v] of Object.entries(q[t] || {}))
        if (/^\d{1,2}[a-z]{3}$/.test(c) && entier(v, 1e5) && (g[t][c] || Object.keys(g[t]).length < 2000))
          g[t][c] = Math.max(g[t][c] || 0, entier(v, 1e5));
    for (const [i, v] of Object.entries(q.e || {}))
      if (/^\d{1,2}$/.test(i) && Array.isArray(v) && /^([a-z]{3})?$/.test(v[0]) && entier(v[1], 1e11) > (g.e[i]?.[1] || 0))
        g.e[i] = [v[0], v[1]];
  }
  return g;
}
