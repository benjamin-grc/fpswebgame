/* ---------- plans des maisons du village ---------- */
// ouv : les quatre façades (devant, droite, derrière, gauche), vues de dehors, un signe par panneau de deux mètres :
//   . mur   f fenêtre   c fenêtre condamnée, volets clos   P porte   V vitrine
//   et, pour les bâtiments sans plan : M moitié d'une grande porte, G baie ouverte, L vitrail
// pieces : [u0, v0, u1, v1, ambiance] ; cloisons : [u0, v0, u1, v1, portes…] ; meubles : [nom, u, v, quart de tour, réglages…]
// L et D : demi-longueur et demi-profondeur, en mètres ; foyer : place de l'âtre ou du poêle, donc de la cheminée.
// L'escalier longe toujours le mur de droite et monte vers le jardin ; esc : où il commence (2,3 par défaut), 4,55 m de long.
// Une porte seulement là où elle sert (chambre, réserve, bain) ; ailleurs un passage ouvert, [milieu, largeur], pour courir sans s'arrêter.
// Règles, contrôlées par tests/plans.mjs :
//   - rien devant une porte, sur 1,2 m de chaque côté, ni au départ et à l'arrivée d'un escalier ;
//   - rien de plus haut que l'appui devant une fenêtre ; aucun meuble dans un autre ; toutes les pièces accessibles à pied ;
//   - pour les bots : cloisons sur un nombre entier (pair si L ou D est pair), portes au milieu d'un mètre (x,5).
// façades l'une sur l'autre (t, du bas vers le haut), cloisons qui les touchent (c, en mètres depuis le milieu) : la place libre d'un
// côté (s) du milieu du panneau i ; puis de combien sa fenêtre se décale vers la droite pour tomber au milieu, et la largeur des volets
const borne_ = (t, c, i, s) => {
    const q = (i - (t[0].length - 1) / 2) * 2;
    return min(
      ...t.map(l => (l[i + s] === undefined || l[i + s] === 'f' ? 1 : l[i + s] === '.' ? 1.9 : l[i + s] === 'c' ? 1.35 : 0.86)),
      ...c.map(p => s * (p - q) - 0.12).filter(d => d > 0)
    );
  },
  // coincée entre une porte et l'angle, elle est un peu plus étroite
  largeur = (t, c, i) => (borne_(t, c, i, 1) + borne_(t, c, i, -1) < 1.95 ? 1 : 1.2),
  // il reste toujours un demi-mètre de mur à l'angle
  calage = (t, c, i) => {
    const n = t[0].length - 1,
      m = 0.5 - largeur(t, c, i) / 2;
    return clamp((borne_(t, c, i, 1) - borne_(t, c, i, -1)) / 2, i ? -0.4 : -m, i < n ? 0.4 : m);
  },
  // dehors, les volets n'ont que faire des cloisons
  volet = (t, c, i) => {
    const d = calage(t, c, i),
      l = min(0.55, min(borne_(t, [], i, 1) - d, borne_(t, [], i, -1) + d) - largeur(t, c, i) / 2 - 0.14);
    return l < 0.3 ? 0 : l;
  },
  // les cloisons d'un étage qui viennent buter contre chaque façade, de gauche à droite vu de dehors
  refends = ({L, D, cloisons}, p = cloisons) => [
    p.filter(([a, , b, d]) => a === b && d === D).map(([a]) => a),
    p.filter(([, a, b, d]) => a === d && b === L).map(([, a]) => -a),
    p.filter(([a, c, b]) => a === b && c === -D).map(([a]) => -a),
    p.filter(([b, a, , d]) => a === d && b === -L).map(([, a]) => a)
  ];
const PLANS = {
  // couloir traversant ; salon sur rue, canapé face à l'âtre ; cuisine sur jardin
  bourg: {
    L: 5,
    D: 4,
    foyer: [-1, 0.3],
    ouv: ['f.fPf', 'f..c', 'cPc.f', '.fc.'],
    pieces: [
      [-5, 0, 1, 4, 'salon'],
      [-5, -4, 1, 0, 'cuisine'],
      [1, -4, 5, 4, 'hall']
    ],
    cloisons: [
      [1, -4, 1, 4, [1.5, 1.8], -2.5],
      [-5, 0, 1, 0, [-3.5, 1.6]]
    ],
    meubles: [
      ['cheminee', -1.05, 0.1, 0, 1.4],
      ['tapis', -1.4, 1.85, 0, 2.3, 1.5],
      ['canape', -1.5, 3.6, 2, 1.7],
      ['tableBasse', -1.5, 2.2, 0],
      ['fauteuil', -4.6, 2.75, 1],
      ['chevet', -4.6, 2.05, 1],
      ['etagere', -4.6, 1.05, 1, 1.2, 'livres'],
      ['buffet', 0.9, 2.95, 3, 1.1],
      ['tableau', 0.9, 2.95, 3, 0.7, 0.5],
      ['tableau', -2.05, 3.6, 2, 0.8, 0.5],
      ['plante', -2.8, 3.3],
      ['lampe', -1.5, 1.9],
      ['evier', -4, -3.6, 0],
      ['plan', -2.95, -3.6, 0, 0.9],
      ['cuisiniere', -2.03, -3.6, 0],
      ['frigo', -1.2, -3.6, 0],
      ['batterie', -2.62, -3.6, 0, 0.5],
      ['table', -1.5, -1.2, 0, 1.4, 0.75],
      ['chaise', -1.85, -0.52, 2],
      ['chaise', -1.15, -0.52, 2],
      ['chaise', -1.5, -1.9, 0],
      ['etagere', 0.9, -1.05, 3, 0.9, 'bocaux'],
      ['lampe', -1.5, -1.3, 0, '#d8cba8'],
      ['tapis', 2, 0, 1, 5, 0.9, '#5f7358', '#c9b78f'],
      ['horloge', 1.1, 0.35, 1],
      ['patere', 1.1, -0.65, 1],
      ['caisse', 4.2, -3.1, 0, 0.6, 2],
      ['balai', 4.6, -2.45, 3]
    ]
  },
  // cuisine à gauche, grand séjour autour de la cheminée ; deux portes, on tourne
  longue: {
    L: 6,
    D: 4,
    foyer: [-1.5, 0],
    ouv: ['f.f.Pf', 'f..c', 'cPf.Pf', '.ff.'],
    pieces: [
      [-6, -4, -2, 4, 'cuisine'],
      [-2, -4, 6, 4, 'salon2']
    ],
    cloisons: [[-2, -4, -2, 4, [2.5, 1.8], -1.5]],
    meubles: [
      ['cuisiniere', -2.1, 0, 3],
      ['frigo', -2.1, 0.85, 3],
      ['evier', -5.6, -1.1, 1, 1.2],
      ['plan', -5.6, -0.03, 1, 0.9],
      ['table', -5.2, 2.6, 1, 1.5, 0.75],
      ['chaise', -4.5, 2.2, 3],
      ['chaise', -4.5, 3, 3],
      ['chaise', -5.2, 1.55, 0],
      ['etagere', -5.6, -2.52, 1, 0.9, 'bocaux'],
      ['lampe', -4.2, 1.2, 0, '#d8cba8'],
      ['cheminee', -1.9, 0, 1, 1.3],
      ['tapis', 0.4, 0, 1, 1.9, 1.8, '#5f7358', '#d8c49a'],
      ['canape', 2.2, 0, 3, 1.8, '#5f7358'],
      ['tableBasse', 0.7, 0, 1],
      ['bureau', -0.25, 3.6, 2, 1],
      ['chaise', -0.25, 2.72, 0],
      ['etagere', 0.95, 3.6, 2, 0.9, 'livres'],
      ['table', 0.38, -3.2, 0, 1.4, 0.75],
      ['chaise', 0.05, -2.5, 2],
      ['chaise', 0.75, -2.5, 2],
      ['buffet', -1.1, -3.6, 0, 1.3, 1],
      ['lampe', 0.4, -2.9],
      ['lampe', 0.8, 0.8],
      ['tableau', -1.9, 1.35, 1],
      ['patere', 5.2, -3.6, 0, 0.7],
      ['caisse', 5.2, -2.6, 0, 0.6, 1],
      ['plante', 2.1, 1.3]
    ]
  },
  // petite maison : cuisine et table devant, chambre au fond
  cottage: {
    L: 4,
    D: 4,
    foyer: [-3.3, 2.5],
    ouv: ['f.Pf', 'f..c', 'cP.f', '.cf.'],
    pieces: [
      [-4, 0, 4, 4, 'cuisine'],
      [0, -4, 4, 0, 'cuisine'],
      [-4, -4, 0, 0, 'verte']
    ],
    cloisons: [
      [-4, 0, 0, 0, -1.5],
      [0, -4, 0, 0, -2.5]
    ],
    meubles: [
      ['evier', -3.6, 1.25, 1, 1.5],
      ['cuisiniere', -3.6, 2.48, 1],
      ['plan', -3.6, 3.27, 1, 0.6],
      ['table', -1.45, 2.7, 0, 1.2, 0.75],
      ['chaise', -1.45, 3.33, 2],
      ['chaise', -2.25, 2.7, 1],
      ['chaise', -0.75, 2.55, 3],
      ['buffet', -0.37, 0.1, 0, 0.7],
      ['lampe', -1.45, 2.4],
      ['patere', 0.1, -0.9, 1, 0.8],
      ['lit', -3.6, -2.15, 1, 1.2, '#a4553d'],
      ['chevet', -3.6, -1.2, 1],
      ['armoire', -2.95, -0.1, 2, 1.1],
      ['commode', -1.9, -3.6, 0, 0.6, 0],
      ['tapis', -1, -2.1, 1, 1.3, 0.9, '#7d8f6a'],
      ['lampe', -1.8, -1.8, 0, '#efe2c2'],
      ['caisse', 3.2, -3.1, 0, 0.6, 3],
      ['balai', 3.6, -2.45, 3]
    ]
  },
  // magasin sur toute la façade, réserve derrière
  epicerie: {
    L: 5,
    D: 4,
    foyer: [-1, 0.3],
    ouv: ['VVPVf', 'f..c', 'cPf.f', '.cc.'],
    pieces: [
      [-5, 0, 3, 4, 'boutique'],
      [3, 0, 5, 4, 'boutique'],
      [-5, -4, 5, 0, 'reserve']
    ],
    cloisons: [[-5, 0, 3, 0, [-3.5, 1.6], [0.5, 1.8]]],
    meubles: [
      ['poteau', 2.9, 0],
      ['etagere', -4.6, 2.2, 1, 1.5, 'boites'],
      ['etagere', -1.55, 0.1, 0, 1.8, 'bouteilles'],
      ['etal', -3.95, 3.6, 2, 1.2],
      ['etal', -2.5, 3.6, 2, 1.3],
      ['comptoir', 2.35, 1.2, 3, 1.7, '#5f7f63'],
      ['caisseEnr', 2.35, 1.5, 3],
      ['lampe', -2.6, 1.9, 0, '#5f7f63'],
      ['lampe', 1, 1.9, 0, '#5f7f63'],
      ['etagere', -4.6, -2, 1, 1.3, 'boites'],
      ['caisse', -4.2, -3.2, 0, 0.7, 4],
      ['etagere', -1.55, -0.1, 2, 1.8, 'bocaux'],
      ['sacs', -2.4, -3.6, 0, 3],
      ['caisse', -1.1, -3.25, 0, 0.7, 1],
      ['caisse', -0.3, -3.25, 0, 0.6, 3],
      ['tonneau', 4.25, -2.3],
      ['bureau', 2.35, -0.1, 2, 1.1],
      ['chaise', 2.35, -1, 0],
      ['lampe', 0, -1.9, 0, '#d8cba8'],
      ['caisse', 4.2, -3.1, 0, 0.7, 5]
    ]
  },
  // boutique et fournil à gauche, logement du boulanger à droite
  boulangerie: {
    L: 6,
    D: 4,
    foyer: [-4.6, -2],
    ouv: ['VPV.f.', 'f..c', 'cPf.f.', 'c..f'],
    pieces: [
      [-6, 0, 0, 4, 'boutique'],
      [-6, -4, 0, 0, 'fournil'],
      [0, -4, 6, 4, 'cuisine']
    ],
    cloisons: [
      [-6, 0, 0, 0, [-1.5, 1.6]],
      [0, -4, 0, 4, 1.5, [-1.5, 1.6]]
    ],
    meubles: [
      ['comptoir', -4.2, 1.3, 0, 2.6, '#7a5638'],
      ['caisseEnr', -3.3, 1.3, 0],
      ['etagere', -4.85, 0.1, 0, 1.4, 'pains'],
      ['etagere', -3.4, 0.1, 0, 1.4, 'pains'],
      ['etal', -5, 3.6, 2, 1.1],
      ['etal', -1, 3.6, 2, 1.5],
      ['lampe', -3, 2.2, 0, '#d8cba8'],
      ['four', -5.6, -2, 1],
      ['petrin', -2.4, -3.1, 0],
      ['sacs', -3.5, -0.1, 2, 3],
      ['etagere', -0.1, -3, 3, 1, 'pains'],
      ['lampe', -2.4, -1.8, 0, '#d8cba8'],
      ['evier', 1.05, -3.6, 0, 1.2],
      ['cuisiniere', 0.1, 0, 1],
      ['frigo', 0.1, 3.1, 1],
      ['buffet', 1.45, 3.6, 2, 1, 1],
      ['table', 2.1, 0, 1, 1.4, 0.8],
      ['chaise', 2.1, 0.98, 2],
      ['chaise', 2.1, -0.98, 0],
      ['chaise', 2.8, 0, 3],
      ['lampe', 2.1, 0],
      ['patere', 0.1, -3, 1, 0.8],
      ['caisse', 5.2, -3.1, 0, 0.6, 1]
    ]
  },
  // grande salle, comptoir le long du pignon, arrière-cuisine
  cafe: {
    L: 6,
    D: 4,
    foyer: [2.4, -0.35],
    ouv: ['VVPV.f', 'f..c', 'cP.f.f', '.cc.'],
    pieces: [
      [-6, -4, 2, 4, 'cafe'],
      [2, -4, 6, 4, 'cuisine']
    ],
    cloisons: [[2, -4, 2, 4, [2.5, 1.8], [-2.5, 1.6]]],
    meubles: [
      ['comptoir', -4.5, -0.6, 1, 3.4, '#6f3d2a'],
      ['caisseEnr', -4.5, 0.6, 1],
      ['etagere', -5.6, -1.5, 1, 1.8, 'bouteilles', 2.1],
      ['etagere', -5.6, 0.4, 1, 1.8, 'bouteilles', 2.1],
      ['tabouret', -3.55, -1.6],
      ['tabouret', -3.55, -0.6],
      ['tabouret', -3.55, 0.4],
      ['billard', -0.95, -1.65, 0],
      ['banquette', -2.7, -3.6, 0, 1.8],
      ['gueridon', -4.7, 2.75],
      ['chaise', -5.3, 2.75, 1],
      ['chaise', -4.1, 2.75, 3],
      ['gueridon', -3.2, 2.8],
      ['chaise', -3.2, 3.38, 2],
      ['chaise', -3.2, 2.2, 0],
      ['jukebox', 1.9, 0.1, 3],
      ['affiches', 1.9, -1, 3, 0.9],
      ['tableau', -2.9, -3.6, 0, 1, 0.6],
      ['lampe', -0.95, -1.65, 0, '#3f7a4c'],
      ['lampe', -2.4, 1.6],
      ['evier', 2.1, 0.55, 1, 0.9],
      ['cuisiniere', 2.1, -0.37, 1],
      ['plan', 2.1, -1.3, 1, 0.9],
      ['batterie', 2.1, -1.3, 1, 0.8],
      ['lampe', 3.2, 0, 0, '#d8cba8'],
      ['tonneau', 5.25, -3.25],
      ['tonneau', 5.25, -2.6],
      ['caisse', 5.2, -1.9, 0, 0.6, 1]
    ]
  },
  // salle de classe tournée vers le tableau, couloir aux patères
  ecole: {
    L: 6,
    D: 4,
    foyer: [-3.6, -3.2],
    ouv: ['f.f.Pf', 'f..c', 'cP.f.f', '.cc.'],
    pieces: [
      [-6, -4, 2, 4, 'classe'],
      [2, -4, 6, 4, 'hall']
    ],
    cloisons: [[2, -4, 2, 4, 2.5, [-2.5, 1.8]]],
    meubles: [
      ['tableauNoir', -5.6, 0, 1, 3],
      ['carte', -5.6, 2.7, 1],
      ['bureau', -4.75, 1.7, 1, 1.3, 0],
      ['chaise', -5.05, 1.7, 1],
      ['globe', -4.4, 2.1],
      ['drapeau', -5.2, -2.6],
      ...[-2.9, -1.8, -0.7].flatMap(u => [-2.5, 0, 2.5].map(v => ['pupitre', u, v, 3])),
      ['etagere', 1.9, 0, 3, 1.6, 'livres'],
      ['poele', -3.6, -3.6, 0],
      ['lampe', -2.4, 0, 0, EMAIL],
      ['lampe', 0.4, 0, 0, EMAIL],
      ['patere', 2.1, 0.9, 1, 1.2],
      ['patere', 2.1, -0.6, 1, 1.2],
      ['banc', 2.4, 0.1, 1, 2.4],
      ['affiches', 5.6, -3.1, 3, 1],
      ['balai', 5.2, -3.6, 0]
    ]
  },
  // attente dans le couloir, salle de soins devant, consultation et pharmacie derrière
  dispensaire: {
    L: 6,
    D: 4,
    foyer: [-5.1, -3.1],
    ouv: ['f.f.Pf', 'f..c', 'cP.c.f', '.fc.'],
    pieces: [
      [-6, 0, 2, 4, 'soins'],
      [-6, -4, -2, 0, 'soins'],
      [-2, -4, 2, 0, 'soins'],
      [2, -4, 6, 4, 'hall']
    ],
    cloisons: [
      [2, -4, 2, 4, [1.5, 1.8], -1.5],
      [-6, 0, 2, 0, [-3.5, 1.6]],
      [-2, -4, -2, 0, -1.5]
    ],
    meubles: [
      ['litSoins', -5.1, 3.6, 2],
      ['paravent', -3.9, 2.85, 1, 1.3],
      ['litSoins', -3.15, 3.6, 2, '#cfdfe4'],
      ['paravent', -2.15, 2.85, 1, 1.3],
      ['litSoins', -0.95, 3.6, 2],
      ['chevet', 0.1, 3.6, 2, 0],
      ['pharmacie', -5.6, 0.75, 1, 1],
      ['lampe', -2.4, 1.4, 0, EMAIL],
      ['bureau', -4.1, -2.95, 0, 1.3],
      ['chaise', -4.1, -3.3, 0],
      ['chaise', -4.1, -1.95, 2],
      ['litSoins', -5.1, -0.15, 2],
      ['pharmacie', -2.1, -3, 3, 0.9],
      ['pharmacie', -1.2, -3.6, 0, 1.3],
      ['etagere', 0.3, -3.6, 0, 1.4, 'linge'],
      ['plan', 0, -0.1, 2, 1.8],
      ['caisse', 1.45, -3.2, 0, 0.6],
      ['banc', 2.4, -0.1, 1, 1.3],
      ['affiches', 2.1, -0.1, 1, 1],
      ['plante', 5.2, -2.7],
      ['lampe', 3.2, 0, 0, EMAIL],
      ['balai', 5.2, -3.6, 0]
    ]
  },
  // on entre dans un grand accueil ouvert : l'escalier est en face à droite, le couloir file jusqu'à la porte de derrière.
  // Bureau et cellule forment une deuxième boucle : on n'est jamais coincé au fond
  gendarmerie: {
    L: 5,
    D: 6,
    esc: 1.6,
    foyer: [4, -4.6],
    ouv: ['f.P.f', 'f.cc.c', 'cPc.c', 'c.cf.f'],
    pieces: [
      [-5, 2, 5, 6, 'poste'],
      [1, -6, 5, 2, 'poste'],
      [-5, -2, 1, 2, 'bureau'],
      [-5, -6, 1, -2, 'geole']
    ],
    cloisons: [
      [-5, 2, 1, 2, [-3.5, 1.8]],
      [1, -6, 1, 2, [0.5, 1.8], [-3.5, 1.6]],
      [-5, -2, 1, -2, -0.5]
    ],
    meubles: [
      ['poteau', 1, 2],
      ['comptoir', -1.95, 3.78, 1, 1.9, '#51606f'],
      ['bureau', -3.9, 4.5, 1, 1.3],
      ['chaise', -4.25, 4.5, 1],
      ['affiches', -1.1, 2.1, 0, 1.3],
      ['drapeau', -2.2, 2.4],
      ['banc', 4.35, 4.5, 3, 1.5],
      ['plante', 2.6, 5.2],
      ['lampe', 0.6, 4, 0, EMAIL],
      ['lampe', -3.2, 4, 0, EMAIL],
      ['patere', 1.1, -1.7, 1, 1],
      ['casiers', 4.6, -4.6, 3, 3],
      ['caisse', 4.2, -3.2, 0, 0.7],
      ['lampe', 2, -2, 0, EMAIL],
      ['bureau', -2.4, 0.12, 1, 1.3],
      ['chaise', -2.75, 0.12, 1],
      ['chaise', -1.3, 0.12, 3],
      ['etagere', -1.5, 1.9, 2, 1.4, 'boites'],
      ['casiers', -4.6, -0.95, 1, 3],
      ['carte', -2.6, -1.9, 0, 1.3, 1],
      ['lampe', -1.8, 0],
      // une grande cellule derrière ses barreaux, la grille ouverte
      ['grille', -2, -2.65, 1, 1.1],
      ['grille', -2, -5.2, 1, 0.8],
      ['banquette', -4.6, -3.7, 1, 2.1, '#7a766a'],
      ['wc', -2.8, -5.6, 0],
      ['coffreFort', 0.4, -5.6, 0],
      ['tabouret', -0.9, -5.1, 0, 0.45, BOIS],
      ['lampe', -0.6, -4, 0, EMAIL]
    ]
  }
};
/* étages : posés sur n'importe quel rez-de-chaussée de mêmes dimensions */
const ETAGES = {
  // chambre des parents, chambre d'enfant, salle de bain entre l'enfant et le couloir
  '5x4': {
    ouv: ['f.f.f', 'f..f', 'c.f.f', '.ff.'],
    pieces: [
      [-5, 0, 1, 4, 'bleue'],
      [-5, -4, -1, 0, 'rose'],
      [-1, -4, 1, 0, 'bain'],
      [1, -4, 5, 4, 'hall']
    ],
    cloisons: [
      [1, -4, 1, 4, 1.5, -1.5],
      [-5, 0, 1, 0, -3.5],
      [-1, -4, -1, 0, -1.5]
    ],
    meubles: [
      ['conduit', -1.05, 0.1, 0],
      ['lit', -4.6, 2.5, 1, 1.4, '#6f8a9c'],
      ['chevet', -4.6, 1.52, 1],
      ['armoire', -2.2, 0.1, 0, 1.05],
      ['commode', -2, 3.6, 2, 1],
      ['tapis', -1.4, 2.1, 1, 1.8, 1.4, '#8f6a4c'],
      ['fauteuil', 0.9, 3.18, 3, '#8c5a3a'],
      ['tableau', -4.6, 2.75, 1, 0.8, 0.5, 1.75],
      ['lampe', -1.6, 1.9, 0, '#efe2c2'],
      ['lit', -4.1, -3.6, 0, 0.9, '#a4553d'],
      ['bureau', -2.85, -3.6, 0, 1.1],
      ['chaise', -2.85, -2.68, 2],
      ['etagere', -2.05, -0.1, 2, 0.9, 'livres', 1.5],
      ['tapis', -3, -1.9, 0, 1, 1.2, '#5f7f8a'],
      ['lampe', -3, -2, 0, '#efe2c2'],
      ['baignoire', 0, -3.6, 0],
      ['lavabo', 0.45, -0.1, 2],
      ['wc', -0.5, -0.1, 2],
      ['tapis', 2, 0, 1, 5, 0.9, '#8c3f33', '#c9b78f'],
      ['commode', 1.1, 0, 1, 0.9],
      ['etagere', 1.1, 3.1, 1, 0.8, 'linge', 1.5],
      ['plante', 1.5, -3.2],
      ['lampe', 2, 1]
    ]
  },
  // trois chambres et une grande salle de bain
  '6x4': {
    ouv: ['f.ff.f', 'f..f', 'f.ff.f', '.fc.'],
    pieces: [
      [-6, 0, -2, 4, 'bleue'],
      [-2, 0, 2, 4, 'verte'],
      [-6, -4, -2, 0, 'rose'],
      [-2, -4, 2, 0, 'bain'],
      [2, -4, 6, 4, 'hall']
    ],
    cloisons: [
      [2, -4, 2, 4, 1.5, -1.5],
      [-6, 0, 2, 0, -3.5],
      [-2, 0, -2, 4, 1.5],
      [-2, -4, -2, 0, -1.5]
    ],
    meubles: [
      ['lit', -5.6, 2.75, 1, 1.4, '#6f8a9c'],
      ['chevet', -5.6, 1.77, 1],
      ['armoire', -4.95, 0.1, 0, 1.1],
      ['commode', -2.8, 3.6, 2, 0.9],
      ['tapis', -3, 2.6, 1, 1.2, 0.9, '#8f6a4c'],
      ['lampe', -4, 1.6, 0, '#efe2c2'],
      ['lit', 1.9, 3.08, 3, 0.9, '#6d7a3f'],
      ['bureau', -1.2, 3.6, 2, 1.1],
      ['chaise', -1.15, 2.8, 0],
      ['etagere', 0.1, 0.1, 0, 1.2, 'livres'],
      ['coffre', -1.3, 0.1, 0, '#5f7f8a'],
      ['lampe', 0, 2, 0, '#efe2c2'],
      ['lit', -4.9, -3.6, 0, 1.2, '#a4553d'],
      ['commode', -2.95, -3.6, 0, 0.9],
      ['coffre', -4.95, -0.1, 2],
      ['tapis', -3.4, -2, 0, 1.2, 1.2],
      ['lampe', -3.8, -2, 0, '#efe2c2'],
      ['baignoire', 0.95, -3.6, 0],
      ['lavabo', -1, -0.1, 2],
      ['etagere', 0.1, -0.1, 2, 0.9, 'linge', 1.5],
      ['wc', 1.2, -0.1, 2],
      ['lampe', 0, -1.8, 0, EMAIL],
      ['conduit', 2.1, -0.35, 1],
      ['tapis', 3, 0, 1, 5, 0.9, '#5f7358', '#c9b78f'],
      ['tableau', 2.1, 3, 1],
      ['plante', 3, -3.3],
      ['lampe', 3, 1]
    ]
  },
  // galerie d'une façade à l'autre ; bureau du capitaine sur rue, dortoir derrière, reliés entre eux
  '5x6': {
    ouv: ['f.f.f', 'f.cc.f', 'f.f.f', 'f.ff.c'],
    pieces: [
      [-5, 2, 1, 6, 'bureau'],
      [-5, -6, 1, 2, 'reserve'],
      [1, -6, 5, 6, 'poste']
    ],
    cloisons: [
      [-5, 2, 1, 2, -2.5],
      [1, -6, 1, 6, 3.5, [0.5, 1.6], [-4.5, 1.6]]
    ],
    meubles: [
      ['bureau', -3.4, 4.5, 1, 1.5],
      ['chaise', -3.8, 4.5, 1],
      ['fauteuil', -1.3, 4.1, 3],
      ['fauteuil', -1.3, 5.05, 3],
      ['etagere', -4.6, 4.1, 1, 1.4, 'boites'],
      ['carte', -0.6, 2.1, 0, 1.3, 1],
      ['drapeau', -2.3, 5.5],
      ['tapis', -2.4, 4.5, 0, 2.2, 1.8, '#51606f', '#c9b78f'],
      ['coffreFort', 0.4, 5.6, 2],
      ['lampe', -1.6, 4, 0, EMAIL],
      ...[-5, -3, -1].map((v, i) => ['lit', -4.6, v, 1, 0.9, ['#5f7358', '#51606f', '#5f7358'][i], FER]),
      ['casiers', 0.9, -2.1, 3, 4],
      ['table', -1.2, -0.9, 1, 1.2, 0.7, BOIS, 1],
      ['banc', -1.8, -0.9, 1, 1.2],
      ['lampe', -2, -2, 0, EMAIL],
      ['banc', 3.2, 5.55, 2, 1.5],
      ['plante', 4.2, 5.2],
      ['lavabo', 1.1, -2, 1],
      ['caisse', 2.6, -5.2, 0, 0.7],
      ['lampe', 2, 3.4, 0, EMAIL],
      ['lampe', 2, -2.6, 0, EMAIL]
    ]
  }
};
// sous le toit : de vieilles choses, rangées le long des pentes ; le milieu reste libre, là où l'on tient debout
const GRENIERS = [
  [
    ['matelas', -2.5, -1.75, 1],
    ['coffre', -0.6, -2.5, 0],
    ['caisse', 0.5, -2.2, 0, 0.7],
    ['fauteuil', -2.3, 2.5, 2, '#8a7a64'],
    ['etagere', -0.8, 2.5, 2, 1.1, 'boites', 0.95],
    ['caisse', 0.4, 2.1, 1, 0.6]
  ],
  [
    ['coffre', -2.2, 2.5, 2],
    ['caisse', -1.05, 2.1, 0, 0.8],
    ['caisse', -0.1, 2.15, 1, 0.6],
    ['tonneau', -3, -2.05],
    ['foin', -1.6, -2.1, 0, 2],
    ['tonneau', -0.4, -2.1],
    ['chaise', 0.4, -2, 0, '#7a6a54']
  ],
  [
    ['etagere', -2, 2.5, 2, 1.2, 'bocaux', 0.95],
    ['sacs', -0.6, 2.5, 2, 3],
    ['coffre', 0.55, 2.5, 2, '#5f7f8a'],
    ['caisse', -2.8, -2, 0, 0.7, 2],
    ['caisse', -2, -2, 0, 0.6, 4],
    ['matelas', -0.4, -1.95, 1, '#9f8f78']
  ]
];
// façade vue dans un miroir : gauche et droite échangées
const miroir_ = ([a, b, c, d]) => {
  const r = s => (typeof s === 'string' ? [...s].reverse().join('') : s.map(p => -p));
  return [r(a), r(d), r(c), r(b)];
};
