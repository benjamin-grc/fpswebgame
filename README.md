# Ligne de rupture

FPS 3D jouable dans le navigateur, avec three.js. Presque tout est généré par le code ; les quelques modèles externes sont listés dans `assets/CREDITS.md`.

## Modes
- **Dernier debout** (principal) : au village ou en centre-ville, départ sans arme, armes nues à équiper avec les accessoires trouvés, fouille des immeubles étage par étage, zone qui se referme, 14 bots en chacun pour soi.
- **Conquête** : trois drapeaux, 6 alliés contre 8 ennemis.
- **Stand de tir** : munitions illimitées, tous les accessoires à l'essai (touche Tab), cibles de 10 à 160 m.

## Commandes
    npm run build    # assemble src/ dans dist/index.html (Node suffit, rien à installer)
    npm install && npx playwright install chromium
    npm test         # simule des parties complètes et prend des captures
    python3 outils/prepare_tirs.py DOSSIER # redécoupe les coups de feu depuis la banque d'origine
    npm run test:son # calcule les sons sur 6 voies et vérifie d'où ils sortent, sans les écouter

Ouvrir ensuite `dist/index.html` dans un navigateur (connexion nécessaire pour charger three.js).

## Organisation
| Fichier | Contenu |
|---|---|
| `src/page.html`, `src/style.css` | menu, HUD, commandes tactiles |
| `src/js/10-audio.js`, `assets/sons/` | **son** : sortie 5.1, casque 3D ou stéréo, échos selon le lieu, murs qui étouffent, pas selon le sol, ambiance. Mélange d'enregistrements libres (voir `assets/CREDITS.md`) et de sons calculés |
| `src/js/20-terrain.js`, `25-decor.js` | relief, bâtiments, fermes, destruction |
| `src/js/46-ville.js` | **centre-ville** du mode Dernier debout : trame des rues, plan des îlots (`PLAN`), immeubles |
| `src/js/465-village.js` | **village** : relief, maisons, église, moulin, ferme, lac, souterrain, blé |
| `src/js/63-survivant.js`, `assets/` | personnage animé, crédits des modèles |
| `src/js/14-styles.js`, `16-style.js`, `17-encre.js`, `64-corps.js`, `88-appliquer-style.js` | **styles graphiques** : cartoon (par défaut : trait fin, fin d'après-midi, brume et rais de lumière, matières usées), rond et blocs, interchangeables en direct ; lumière, image, corps, chapeaux, arbres et blé de chacun |
| `src/js/73-armes-bots.js`, `89-parade.js` | vraie arme dans les mains des bots ; vignettes d'armes et soldats qui posent dans le menu |
| `src/js/30-navigation.js`, `35-physique.js` | trajets des bots, collisions, rayons |
| `src/js/44-arsenal.js` | modèles des six armes ajoutées en v0.4 |
| `src/js/45-armes.js` | modèles et **réglages des armes** (tableau `W`) |
| `src/js/12-audio-tir.js`, `47-tir-realiste.js` | **tir réaliste** : son des coups (tableau `SHOTS`), recul et inertie (tableau `RL`), **difficulté du tir** (tableau `TIRS`, un jeu de valeurs par niveau ; `paral` règle la parallaxe en visée) |
| `src/js/455-accessoires.js`, `53-laser.js` | **accessoires** : viseurs, poignées, lasers, canon, chargeurs (tableau `PIECES` : effets ; `MONT` : ce qui va sur quelle arme et où) ; point et faisceau du laser |
| `src/js/74-inventaire.js` | **inventaire** : sac en grille, armes et leurs emplacements, objets à terre, glisser-déposer, manette |
| `src/js/48-pencher.js` | inclinaison automatique en visant près d'un bord |
| `src/js/52-allonge.js` | s'allonger, ramper, plonger ; place au-dessus de la tête ; discrétion face aux ennemis |
| `src/js/50-joueur.js`, `75-maj-joueur.js` | tir, recul, caméra, animations |
| `src/js/60-soldats.js` | bots et leurs armes (tableau `BW`) |
| `src/js/87-manette.js` | DualSense : sticks, aide à la visée, vibrations, menu |
| `src/js/62-reactions.js` | impacts sur les ennemis, chutes, confirmations, cibles d'acier |
| `src/js/72-butin.js` | mode loot : objets, zone (tableau `PH`), largage |
| `src/js/80-partie.js`, `90-boucle.js` | débuts et fins de partie, boucle principale |

Les fichiers de `src/js` sont mis bout à bout dans l'ordre de leur numéro et partagent la même portée :
ce ne sont pas des modules ES. Une constante doit être déclarée dans un fichier de numéro inférieur
à celui qui l'utilise au chargement.

## Branches
`main` reste jouable. Une branche par fonctionnalité, fusionnée quand `npm test` passe, puis une étiquette de version.
