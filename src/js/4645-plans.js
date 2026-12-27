/* ---------- plans des maisons du village ---------- */
// ouv : les quatre façades (devant, droite, derrière, gauche), vues de dehors, un signe par panneau de deux mètres :
//   . mur   f fenêtre   P porte   V vitrine
// pieces : [u0, v0, u1, v1, ambiance] ; cloisons : [u0, v0, u1, v1, portes…] ; meubles : [nom, u, v, quart de tour, réglages…]
// L et D : demi-longueur et demi-profondeur, en mètres ; foyer : place de l'âtre ou du poêle, donc de la cheminée. L'escalier longe toujours le mur de droite, départ côté rue.
// Pour les bots : cloisons sur un nombre entier (pair si L ou D est pair), portes au milieu d'un mètre (x,5), et un mètre libre devant.
const PLANS = {
  // couloir traversant, salon sur rue, cuisine sur jardin
  bourg: {
    L: 5,
    D: 4,
    foyer: [-4.2, 2.3],
    ouv: ['f.fP.', 'f...', '.P..f', '.f..'],
    pieces: [
      [-5, 0, 1, 4, 'salon'],
      [-5, -4, 1, 0, 'cuisine'],
      [1, -4, 5, 4, 'hall']
    ],
    cloisons: [
      [1, -4, 1, 4, 1.5, -2.5],
      [-5, 0, 1, 0, -3.5]
    ],
    meubles: [
      ['cheminee', -4.6, 2.3, 1],
      ['tapis', -2.7, 2.4, 1, 1.5, 1.7],
      ['canape', -1, 2.75, 3, 1.6],
      ['tableBasse', -2.75, 2.65, 1],
      ['fauteuil', -3.5, 3.5, 2],
      ['buffet', -1.2, 0.1, 0, 1.4],
      ['tableau', -2.25, 0.1, 0],
      ['tableau', 0.9, 2.9, 3, 0.6, 0.45],
      ['lampe', -2.4, 1.9],
      ['plante', 0.55, 3.25],
      ['evier', -4, -3.6, 0],
      ['plan', -2.95, -3.6, 0, 0.9],
      ['cuisiniere', -2.02, -3.6, 0],
      ['frigo', -1.2, -3.6, 0],
      ['batterie', -2.95, -3.6, 0, 0.9],
      ['table', -1.2, -0.49, 0, 1.4, 0.74],
      ['chaise', -2.15, -0.5, 1],
      ['chaise', -0.25, -0.5, 3],
      ['chaise', -1.2, -1.12, 0],
      ['etagere', -4.6, -2.5, 1, 0.8, 'bocaux'],
      ['lampe', -1.6, -1.6, 0, '#d8cba8'],
      ['tapis', 2, 0, 1, 5, 0.9, '#5f7358', '#c9b78f'],
      ['patere', 1.1, -0.45, 1],
      ['horloge', 1.1, 3.2, 1],
      ['caisse', 4.2, -3.1, 0, 0.6, 2],
      ['balai', 3.4, -3.6, 0]
    ]
  },
  // deux grandes pièces de part et d'autre d'une cheminée, on tourne autour
  longue: {
    L: 6,
    D: 4,
    foyer: [-1.5, 0],
    ouv: ['f..fP.', 'f...', '.Pf..P', '.f.f'],
    pieces: [
      [-6, -4, -2, 4, 'cuisine'],
      [-2, -4, 6, 4, 'salon2']
    ],
    cloisons: [[-2, -4, -2, 4, 2.5, -2.5]],
    meubles: [
      ['cuisiniere', -2.1, 0, 3],
      ['evier', -5.6, -1, 1],
      ['plan', -5.6, 0.45, 1, 0.9],
      ['batterie', -5.6, 0.45, 1, 0.8],
      ['table', -5.15, 1.75, 1, 1.5, 0.75],
      ['chaise', -4.5, 1.4, 3],
      ['chaise', -4.5, 2.15, 3],
      ['etagere', -3.1, 3.6, 2, 1.1, 'bocaux'],
      ['frigo', -3, -3.6, 0],
      ['lampe', -4.2, 0.6, 0, '#d8cba8'],
      ['cheminee', -1.9, 0, 1, 1.7],
      ['tapis', 0.35, 0, 1, 1.9, 1.7, '#5f7358', '#d8c49a'],
      ['canape', 2.4, 0, 3, 1.8, '#5f7358'],
      ['tableBasse', 0.75, 0, 1],
      ['fauteuil', 0.4, 3.3, 2, '#8c5a3a'],
      ['etagere', -0.95, 3.6, 2, 1.2, 'livres'],
      ['table', 1, -2.62, 0, 1.7, 0.85],
      ['chaise', 0.5, -3.3, 0],
      ['chaise', 1.4, -3.3, 0],
      ['chaise', 0.5, -1.98, 2],
      ['chaise', 1.4, -1.98, 2],
      ['buffet', -0.95, -3.6, 0, 1.3, 1],
      ['lampe', 1, -2.6],
      ['lampe', 0.6, 0.6],
      ['tableau', -1.9, 1.35, 1],
      ['commode', 5.6, 3.1, 3, 0.9, 0],
      ['caisse', 5.2, -3.1, 0, 0.6, 1],
      ['plante', 4.3, -3.2]
    ]
  },
  // petite maison : une grande pièce et une chambre
  cottage: {
    L: 4,
    D: 4,
    foyer: [-3.2, 2.2],
    ouv: ['f.P.', 'f...', '.P.f', '..f.'],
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
      ['evier', -3.6, 1.1, 1, 1.1],
      ['cuisiniere', -3.6, 2.2, 1],
      ['plan', -3.6, 3.1, 1, 0.8],
      ['table', -1.4, 3.1, 0, 1.3, 0.75],
      ['chaise', -1.8, 2.5, 0],
      ['chaise', -1, 2.5, 0],
      ['buffet', -0.6, 0.1, 0, 0.9],
      ['lampe', -1, 1.8],
      ['patere', 0.1, -0.9, 1, 0.8],
      ['horloge', 3.3, 3.6, 2],
      ['lit', -3.1, -0.1, 2, 0.95, '#a4553d'],
      ['chevet', -2.35, -0.1, 2],
      ['armoire', -1.35, -3.6, 0, 1.1],
      ['tapis', -1.7, -1.9, 0, 1.2, 1.8, '#7d8f6a'],
      ['caisse', 3.2, -3.1, 0, 0.6, 3],
      ['balai', 2.4, -3.6, 0]
    ]
  },
  // magasin sur toute la façade, réserve derrière
  epicerie: {
    L: 5,
    D: 4,
    foyer: [-4.1, -3],
    ouv: ['VVPV.', 'f...', '.P.f.', '....'],
    pieces: [
      [-5, 0, 3, 4, 'boutique'],
      [3, 0, 5, 4, 'boutique'],
      [-5, -4, 5, 0, 'reserve']
    ],
    cloisons: [[-5, 0, 3, 0, -0.5]],
    meubles: [
      ['etagere', -4.6, 1, 1, 1.4, 'boites'],
      ['etagere', -4.6, 2.6, 1, 1.4, 'bocaux'],
      ['etagere', -3.5, 0.1, 0, 1.6, 'bouteilles'],
      ['etagere', -1.95, 0.1, 0, 1.2, 'boites'],
      ['etal', -4, 3.6, 2, 1.8],
      ['etal', -2, 3.6, 2, 1.8],
      ['comptoir', 2.4, 1.5, 3, 1.7, '#5f7f63'],
      ['caisseEnr', 2.4, 1.9, 3],
      ['etagere', 1.7, 0.1, 0, 1, 'bocaux'],
      ['tonneau', -1.1, 1.0],
      ['lampe', -2.6, 1.9, 0, '#5f7f63'],
      ['lampe', 1, 1.9, 0, '#5f7f63'],
      ['etagere', -4.6, -1.6, 1, 1.5, 'boites'],
      ['etagere', -4.6, -3, 1, 1, 'bouteilles'],
      ['sacs', -3, -3.6, 0, 3],
      ['caisse', -1.9, -3.2, 0, 0.7, 1],
      ['caisse', -1.9, -0.45, 0, 0.6, 4],
      ['caisse', -2.7, -0.45, 0, 0.6, 2],
      ['tonneau', 0.6, -3.2],
      ['bureau', 2.2, -0.1, 2, 1.1],
      ['caisse', 4.2, -3.1, 0, 0.7, 5]
    ]
  },
  // boutique et fournil à gauche, logement du boulanger à droite
  boulangerie: {
    L: 6,
    D: 4,
    foyer: [-4.6, -2],
    ouv: ['VPV.f.', 'f...', '.Pf.f.', '...f'],
    pieces: [
      [-6, 0, 0, 4, 'boutique'],
      [-6, -4, 0, 0, 'fournil'],
      [0, -4, 6, 4, 'cuisine']
    ],
    cloisons: [
      [-6, 0, 0, 0, -1.5],
      [0, -4, 0, 4, 1.5, -1.5]
    ],
    meubles: [
      ['comptoir', -4.2, 1.1, 0, 2.6, '#7a5638'],
      ['caisseEnr', -3.3, 1.1, 0],
      ['etagere', -4.7, 0.1, 0, 1.5, 'pains'],
      ['etagere', -3.1, 0.1, 0, 1.5, 'pains'],
      ['etal', -5, 3.6, 2, 1.2],
      ['etagere', -0.1, 3, 3, 0.9, 'pains'],
      ['lampe', -3, 2, 0, '#d8cba8'],
      ['four', -5.6, -2, 1],
      ['petrin', -1.9, -3.15, 0],
      ['sacs', -3.5, -0.1, 2, 3],
      ['etagere', -0.1, -3, 3, 0.9, 'pains'],
      ['lampe', -2.4, -1.8, 0, '#d8cba8'],
      ['evier', 1, -3.6, 0, 1.2],
      ['cuisiniere', 0.1, -0.1, 1],
      ['table', 2, 3.05, 0, 1.4, 0.8],
      ['chaise', 1.6, 2.42, 0],
      ['chaise', 2.4, 2.42, 0],
      ['buffet', 0.1, 2.9, 1, 1, 1],
      ['lampe', 2, 1],
      ['tapis', 2.4, 0, 1, 1.8, 1.2],
      ['patere', 0.1, -3, 1, 0.8],
      ['caisse', 5.2, -3.1, 0, 0.6, 1]
    ]
  },
  // grande salle, comptoir le long du pignon, arrière-cuisine
  cafe: {
    L: 6,
    D: 4,
    foyer: [2.5, 0.2],
    ouv: ['V.PV.f', 'f...', '.P..f.', '....'],
    pieces: [
      [-6, -4, 2, 4, 'cafe'],
      [2, -4, 6, 4, 'cuisine']
    ],
    cloisons: [[2, -4, 2, 4, [2, 1.9], -2.5]],
    meubles: [
      ['comptoir', -4.5, -0.6, 1, 3.4, '#6f3d2a'],
      ['caisseEnr', -4.5, 0.6, 1],
      ['etagere', -5.6, -1.5, 1, 1.8, 'bouteilles', 2.1],
      ['etagere', -5.6, 0.4, 1, 1.8, 'bouteilles', 2.1],
      ['tabouret', -3.55, -1.6],
      ['tabouret', -3.55, -0.6],
      ['tabouret', -3.55, 0.4],
      ['billard', -0.6, -1.6, 0],
      ['banquette', -2.6, -3.6, 0, 1.8],
      ['gueridon', -2.2, 2.7],
      ['chaise', -2.9, 2.7, 1],
      ['chaise', -1.5, 2.7, 3],
      ['gueridon', 0.7, 2.6],
      ['chaise', 0.7, 3.3, 2],
      ['chaise', 0.7, 1.95, 0],
      ['gueridon', -4.8, 2.7],
      ['chaise', -4.1, 2.7, 3],
      ['jukebox', 1.9, 0.1, 3],
      ['lampe', -0.6, -1.6, 0, '#3f7a4c'],
      ['lampe', -2.4, 1.6],
      ['tableau', -0.8, -3.6, 0, 1, 0.6],
      ['affiches', 1.9, -1.2, 3, 0.9],
      ['evier', 2.75, -3.6, 0, 1.1],
      ['cuisiniere', 2.1, 0.2, 1],
      ['plan', 2.1, -0.8, 1, 0.9],
      ['tonneau', 5.2, -3.2],
      ['tonneau', 4.5, -3.25],
      ['caisse', 5.2, -2.5, 0, 0.6, 1]
    ]
  },
  // salle de classe et couloir
  ecole: {
    L: 6,
    D: 4,
    foyer: [-3.6, -3.2],
    ouv: ['f.f.P.', 'f...', '.P.f.f', '....'],
    pieces: [
      [-6, -4, 2, 4, 'classe'],
      [2, -4, 6, 4, 'hall']
    ],
    cloisons: [[2, -4, 2, 4, 2.5, -2.5]],
    meubles: [
      ['tableauNoir', -5.6, 0, 1, 3],
      ['carte', -5.6, 2.8, 1],
      ['bureau', -4.75, 1.7, 1, 1.3, 0],
      ['globe', -4.4, 2.1],
      ['drapeau', -5.2, -3.2, 0],
      ...[-2.9, -1.8, -0.7].flatMap(u => [-2.5, 0, 2.5].map(v => ['pupitre', u, v, 3])),
      ['etagere', 1.9, 0, 3, 1.6, 'livres'],
      ['poele', -3.6, -3.6, 0],
      ['lampe', -2.4, 0, 0, EMAIL],
      ['lampe', 0.4, 0, 0, EMAIL],
      ['patere', 2.1, 0.9, 1, 1.2],
      ['patere', 2.1, -0.6, 1, 1.2],
      ['banc', 2.35, 0.1, 1, 2.4],
      ['affiches', 5.6, -3.1, 3, 1],
      ['balai', 4.6, -3.6, 0]
    ]
  },
  // attente, salle de soins, consultation, pharmacie
  dispensaire: {
    L: 6,
    D: 4,
    foyer: [-5.1, -3.1],
    ouv: ['f.f.P.', 'f...', '.P...f', '.f..'],
    pieces: [
      [-6, 0, 2, 4, 'soins'],
      [-6, -4, -2, 0, 'soins'],
      [-2, -4, 2, 0, 'soins'],
      [2, -4, 6, 4, 'hall']
    ],
    cloisons: [
      [2, -4, 2, 4, 1.5, -1.5],
      [-6, 0, 2, 0, -3.5],
      [-2, -4, -2, 0, -1.5]
    ],
    meubles: [
      ['litSoins', -5, 3.6, 2],
      ['paravent', -3.9, 2.9, 1, 1.3],
      ['litSoins', -2.9, 3.6, 2, '#cfdfe4'],
      ['paravent', -1.8, 2.9, 1, 1.3],
      ['litSoins', -0.8, 3.6, 2],
      ['pharmacie', -5.6, 0.9, 1],
      ['chevet', 0.2, 3.6, 2, 0],
      ['lampe', -2.4, 1.4, 0, EMAIL],
      ['bureau', -4.2, -2.9, 0, 1.3],
      ['chaise', -4.2, -3.25, 0],
      ['chaise', -4.2, -1.85, 2],
      ['pharmacie', -2.1, -3, 3, 0.9],
      ['affiches', -5.6, -2.8, 1, 0.9],
      ['pharmacie', -1.2, -3.6, 0, 1.3],
      ['etagere', 1.2, -3.6, 0, 1.3, 'linge'],
      ['plan', 0.6, -0.1, 2, 1.8],
      ['caisse', -1.5, -0.45, 0, 0.6],
      ['banc', 2.35, 0, 1, 2],
      ['affiches', 2.1, 3, 1, 1],
      ['plante', 5.1, 3.2],
      ['lampe', 3.2, 1.5, 0, EMAIL],
      ['balai', 4.8, -3.6, 0]
    ]
  },
  // accueil, bureau, deux cellules
  gendarmerie: {
    L: 5,
    D: 6,
    foyer: [4, -5],
    ouv: ['f.P.f', 'f.....', '.P...', '...f..'],
    pieces: [
      [-5, 2, 5, 6, 'bureau'],
      [-5, -2, 1, 2, 'bureau'],
      [-5, -6, 1, -2, 'geole'],
      [1, -6, 5, 2, 'hall']
    ],
    cloisons: [
      [-5, 2, 3, 2, -2.5, [2, 1.9]],
      [1, -6, 1, 2, 0.5, -3.5],
      [-5, -2, 1, -2, -3.5]
    ],
    meubles: [
      ['comptoir', -1.9, 3.7, 1, 2.6, '#51606f'],
      ['bureau', -3.9, 2.9, 0, 1.3],
      ['chaise', -3.9, 4.2, 2],
      ['casiers', -4.6, 4.6, 1, 2],
      ['affiches', 1.2, 2.1, 0, 1.2],
      ['banc', 3.9, 5.4, 0, 1.3],
      ['drapeau', -0.8, 2.6],
      ['lampe', 0, 4, 0, EMAIL],
      ['bureau', -2.2, 0.2, 1, 1.3],
      ['chaise', -2.55, 0.2, 1],
      ['chaise', -0.9, 0.2, 3],
      ['carte', -4.6, -0.95, 1, 1.4, 1],
      ['coffreFort', -4.2, -1.9, 0],
      ['etagere', -0.4, -1.9, 0, 1.4, 'boites'],
      ['lampe', -2, 0],
      ['grille', -2.9, -4, 0, 1.4],
      ['grille', -4.35, -4, 0, 0.6],
      ['grille', -0.4, -4, 0, 1.3],
      ['grille', -2, -4.8, 1, 1.6],
      ['banquette', -3.2, -5.6, 0, 1.8, '#7a766a'],
      ['banquette', -0.6, -5.6, 0, 1.8, '#7a766a'],
      ['tabouret', 0.4, -2.7, 0, 0.45, BOIS],
      ['patere', 1.1, -1.2, 1, 1],
      ['casiers', 4.6, -4.4, 3, 3],
      ['caisse', 4.1, -5.2, 0, 0.7]
    ]
  }
};
/* étages : posés sur n'importe quel rez-de-chaussée de mêmes dimensions */
const ETAGES = {
  '5x4': {
    ouv: ['f.f.f', '...f', '..f.f', '.f..'],
    pieces: [
      [-5, 0, 1, 4, 'bleue'],
      [-5, -4, -1, 0, 'rose'],
      [-1, -4, 1, 0, 'bain'],
      [1, -4, 5, 4, 'hall']
    ],
    cloisons: [
      [1, -4, 1, 4, 1.5, -2.5],
      [-5, 0, 1, 0, -3.5],
      [-1, -4, -1, 0, -1.4]
    ],
    meubles: [
      ['lit', -4.6, 2.2, 1, 1.4, '#6f8a9c'],
      ['chevet', -4.6, 3.3, 1],
      ['armoire', -1.2, 0.1, 0],
      ['commode', -2, 3.6, 2],
      ['tapis', -1.6, 2.1, 1, 1.8, 1.4, '#8f6a4c'],
      ['tableau', -4.6, 2.2, 1, 0.8, 0.5, 1.75],
      ['lampe', -1.8, 1.9, 0, '#efe2c2'],
      ['lit', -4.1, -0.1, 2, 0.9, '#a4553d'],
      ['bureau', -1.75, -3.6, 0, 1.2],
      ['chaise', -1.75, -2.7, 2],
      ['etagere', -2.2, -0.1, 2, 1, 'livres', 1.5],
      ['coffre', -3.1, -3.6, 0, '#5f7f8a'],
      ['baignoire', 0, -3.6, 0],
      ['lavabo', 0.45, -0.1, 2],
      ['wc', -0.5, -0.1, 2],
      ['tapis', 2, 0, 1, 5, 0.9, '#8c3f33', '#c9b78f'],
      ['commode', 1.1, -0.5, 1, 0.9],
      ['etagere', 1.1, 3.15, 1, 0.8, 'linge', 1.5],
      ['plante', 2.6, -3.3],
      ['lampe', 2, 1]
    ]
  },
  '6x4': {
    ouv: ['f.f..f', '...f', '.f.f.f', '.f.f'],
    pieces: [
      [-6, 0, -2, 4, 'bleue'],
      [-2, 0, 2, 4, 'verte'],
      [-6, -4, -2, 0, 'rose'],
      [-2, -4, 2, 0, 'bain'],
      [2, -4, 6, 4, 'hall']
    ],
    cloisons: [
      [2, -4, 2, 4, 1.5, -2.5],
      [-6, 0, 2, 0, -3],
      [-2, 0, -2, 4, 1.2],
      [-2, -4, -2, 0, -1.4]
    ],
    meubles: [
      ['lit', -4.9, 3.6, 2, 1.4, '#6f8a9c'],
      ['chevet', -3.8, 3.6, 2],
      ['armoire', -4.7, 0.1, 0],
      ['tapis', -3.8, 1.6, 0, 1.6, 1.2, '#8f6a4c'],
      ['lampe', -4, 1.6, 0, '#efe2c2'],
      ['lit', 1.9, 2.9, 3, 0.95, '#6d7a3f'],
      ['bureau', -0.3, 0.1, 0, 1.2],
      ['chaise', -0.3, 1, 2],
      ['etagere', -1.9, 2.9, 1, 1, 'livres'],
      ['lampe', 0, 2, 0, '#efe2c2'],
      ['lit', -4.9, -3.6, 0, 1.2, '#a4553d'],
      ['commode', -5.6, -0.7, 1, 0.9, 0],
      ['coffre', -2.7, -3.6, 0],
      ['tapis', -3.7, -1.7, 0, 1.5, 1.2],
      ['baignoire', 0.9, -3.6, 0],
      ['lavabo', 0.9, -0.1, 2],
      ['wc', -0.3, -0.1, 2],
      ['etagere', -1.9, -3, 1, 0.9, 'linge', 1.5],
      ['tapis', 3, 0, 1, 5, 0.9, '#5f7358', '#c9b78f'],
      ['commode', 2.1, -0.5, 1, 0.9],
      ['plante', 5.2, 3.2],
      ['lampe', 3, 1]
    ]
  },
  '5x6': {
    ouv: ['f.f.f', '......', 'f..f.', 'f..f..'],
    pieces: [
      [-5, 2, 5, 6, 'bureau'],
      [-5, -6, 1, 2, 'reserve'],
      [1, -6, 5, 2, 'hall']
    ],
    cloisons: [
      [-5, 2, 3, 2, -2.5, 2],
      [1, -6, 1, 2, 0.5, -4.5]
    ],
    meubles: [
      ['bureau', -3.4, 4.3, 1, 1.5],
      ['chaise', -3.8, 4.3, 1],
      ['fauteuil', -1.2, 3.7, 3],
      ['fauteuil', -1.2, 4.9, 3],
      ['etagere', -4.6, 4.3, 1, 1.4, 'boites'],
      ['carte', 0.4, 2.1, 0, 1.3, 1],
      ['drapeau', -4.3, 2.6],
      ['tapis', -2, 4.3, 0, 2.2, 1.8, '#51606f', '#c9b78f'],
      ['coffreFort', 4.2, 5.5, 2],
      ['lampe', -1, 4, 0, EMAIL],
      ...[-5, -3, -1].map((v, i) => ['lit', -4.6, v, 1, 0.9, ['#5f7358', '#51606f', '#5f7358'][i], FER]),
      ['casiers', 0.9, -2, 3, 4],
      ['table', -0.9, 0.9, 0, 1.3, 0.8, BOIS, 1],
      ['banc', -0.9, 0.2, 0, 1.2],
      ['lampe', -2, -2, 0, EMAIL],
      ['lavabo', 1.1, -2, 1],
      ['armoire', 4.6, -4.4, 3, 1.3, '#51606f'],
      ['caisse', 2.6, -5.2, 0, 0.7]
    ]
  }
};
// sous le toit : de vieilles choses, au centre où l'on tient debout ; e : largeur libre à gauche de l'escalier
const GRENIERS = [
  [
    ['matelas', -3.2, 0.6, 1],
    ['coffre', -1, -1.6, 0],
    ['caisse', 0.4, -1.4, 0, 0.7],
    ['caisse', 0.2, 1.4, 1, 0.6],
    ['fauteuil', -0.8, 1.9, 2, '#8a7a64'],
    ['etagere', -3.4, -2, 0, 1.1, 'boites', 0.95],
    ['miroir', 1.6, -2, 0, 0.6, 1.2, 0]
  ],
  [
    ['coffre', -3, 1.8, 2],
    ['caisse', -1.6, 1.5, 0, 0.8],
    ['caisse', -2.4, -1.5, 1, 0.6],
    ['tonneau', -3.6, -1.4],
    ['foin', 0.6, 1.5, 0, 2],
    ['chaise', -0.6, -1, 1, '#7a6a54'],
    ['tableau', 0.8, -1.7, 0, 0.8, 0.6, 0]
  ],
  [
    ['etagere', -3.2, 2, 2, 1.3, 'bocaux', 0.95],
    ['sacs', -1.2, 1.6, 2, 3],
    ['caisse', -2.6, -1.4, 0, 0.7, 2],
    ['caisse', -1.7, -1.5, 0, 0.6, 4],
    ['matelas', 0.6, -0.9, 0, '#9f8f78'],
    ['coffre', 0.8, 1.9, 2, '#5f7f8a']
  ]
];
// façade vue dans un miroir : gauche et droite échangées
const miroir_ = ([a, b, c, d]) => {
  const r = s => [...s].reverse().join('');
  return [r(a), r(d), r(c), r(b)];
};
