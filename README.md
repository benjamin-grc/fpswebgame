# Tetrazz

FPS 3D jouable dans le navigateur, avec three.js. (Ancien nom : « Ligne de rupture ». Il reste dans l'adresse du site et dans `wrangler.jsonc` : le changer créerait un autre site, où tout le monde repartirait du premier niveau.) Presque tout est généré par le code ; les quelques modèles externes sont listés dans `assets/CREDITS.md`.

## Modes
- **Dernier debout** (principal) : au village, en ville ou à la station de ski, départ sans arme, armes nues à équiper avec les accessoires trouvés, fouille des maisons étage par étage, zone qui se referme, 14 bots en chacun pour soi. Chaque kill rapporte de l'argent, à dépenser chez les marchands.
- **Entre amis** : six joueurs au plus, avec un lien. Le premier à quinze kills gagne. On fouille et on achète pour s'armer, ou l'on a toutes les armes en main.
- **Stand de tir** : munitions illimitées, tous les accessoires à l'essai (touche Tab), cibles de 10 à 160 m.

Trois cartes : **le village**, **la ville** (gare et ses quais, halles, passage couvert, cinéma, commissariat, chantier, canal, jardin, vieux quartier, piscine, brasserie) et **la station de ski** (place, chalets, télécabine, patinoire, lac gelé, galerie pare-avalanche, pistes et forêt ; on y laisse des traces et on glisse sur la glace). En ville, trois chemins partout : la rue, les toits par des planches, le parking souterrain. On joue **de jour ou de nuit**, sous la pleine lune. Ces deux choix sont en haut du menu, et dans la feuille « Entre amis », où ils valent pour toute la partie que l'on crée.

## Commandes
    npm install && npx playwright install chromium   # une seule fois
    npm run build    # assemble src/ dans dist/index.html, à ouvrir ou à héberger tel quel
    npm run format   # remet le code en forme
    npm run verifie  # noms inconnus, code mort, doublons, mise en forme : quelques secondes
    npm test         # vérifie, assemble, simule des parties complètes et prend des captures
    python3 outils/prepare_tirs.py DOSSIER # redécoupe les coups de feu depuis la banque d'origine
    npm run itch     # prépare le jeu pour itch.io, dans itch/ : le paquet, la couverture, les images et les textes de la page
    npm run test:son # calcule les sons sur 6 voies et vérifie d'où ils sortent, sans les écouter

Ouvrir ensuite `dist/index.html` dans un navigateur.

## Mise en ligne
Le site est servi par Cloudflare Workers : `wrangler.jsonc` dit quoi assembler, quel dossier envoyer (`dist/`) et quel serveur lancer (`serveur/index.js`, pour les parties entre amis).
Cloudflare peut surveiller la branche `main` sur GitHub : tout ce qui y arrive est alors mis en ligne tout seul. Sinon, `npx wrangler deploy` le fait à la main.
On travaille donc sur une autre branche, et on ne fusionne dans `main` que ce qu'on veut montrer. `dist/contenu.html` n'est pas mis en ligne.
Le domaine est branché au site `ligne-de-rupture` par une seule commande, à ne lancer qu'une fois : `npx wrangler deploy --domain tetrazz.com --domain www.tetrazz.com`. Les mises en ligne suivantes n'y touchent plus. `www` renvoie vers l'adresse courte.
Le niveau et les réglages d'un joueur tiennent à l'adresse qu'il ouvre : l'ancienne adresse marche toujours, mais on n'y retrouve pas les mêmes, sauf en se connectant à son compte.
L'image qui accompagne le lien quand on le partage est `assets/partage.jpg` ; `node outils/partage.mjs` la refait. Si l'adresse du site change, la corriger dans `build.mjs` (`SITE`).
Sur itch.io, le jeu est dans un cadre et sans serveur : on y joue seul, et « Entre amis » envoie sur tetrazz.com. À chaque version, `npm run itch`, puis remplacer le fichier sur la page.
Les pages « À propos », « Mentions légales », « Vie privée » et la page d'erreur sont dans `src/site/` ; `build.mjs` leur met le même bandeau et le même pied. L'adresse de contact qu'elles affichent est `CONTACT`, dans `build.mjs` : elle doit vraiment recevoir le courrier. Si le jeu garde ou envoie une nouvelle donnée, le dire dans `vie-privee.html` ; s'il prend un élément à quelqu'un d'autre, le dire dans `mentions-legales.html` et `assets/CREDITS.md`. Le jour où le site rapporte de l'argent (vente, publicité), l'éditeur doit y afficher son nom, son adresse et son numéro d'entreprise.

© 2026-2027 Tetrazz. Tous droits réservés, sauf les éléments d'autres auteurs listés dans `assets/CREDITS.md`.

## Langues
Le jeu et le site existent en français (`/`) et en anglais (`/en/`) ; c'est le même jeu, assemblé deux fois. On écrit toujours le code en français : `build.mjs` remplace les textes à l'assemblage, d'après `src/langues/en.mjs`. Une clé est le texte français exact, où `${1}`, `${2}`… tiennent la place de ce qui change ; quand un même mot a deux sens, la clé montre la ligne : `mot @ morceau de la ligne`. `npm run verifie` s'arrête sur un texte sans traduction ou une traduction qui ne sert plus ; `npm run test:anglais` joue en anglais et cherche ce qui serait resté en français.
À sa première visite, chacun reçoit la langue de son navigateur ; le lien en bas du menu en change, et ce choix est retenu (`localStorage`, `ldr-langue`). Un lien d'ami garde son code en passant d'une langue à l'autre, et l'on joue ensemble quelle que soit la langue.
Les pages du site ont leur version dans `src/site/en/`. Une langue de plus : un dictionnaire, un dossier de pages, une ligne dans `LANGUES` (`build.mjs`).

## Téléphone
Dès que le pointeur principal est un doigt (`isT`), `src/js/86-tactile.js` prend la main ; sur un ordinateur à écran tactile, le premier qui sert, du doigt ou de la souris, l'emporte.
- **Pouce gauche** : le manche naît où l'on pose le doigt ; à fond vers le haut, on court. **Pouce droit** : toute la partie droite de l'écran tourne la tête, boutons de tir, de visée et de saut compris.
- **L'arme tire seule** quand un ennemi à découvert est dans le viseur (réglage « auto », qu'on peut couper), se recharge seule, et l'on ramasse en passant ce qui sert. Le reste (changer d'arme, porte, marchand) passe par un seul bouton, `aFaire`, qui dit ce qu'il fait.
- **Plus doux** : un aimant léger vers l'ennemi (moitié moins entre amis), moins de recul (`DOIGT`), un pistolet au départ, et en solo des ennemis qui visent un peu moins bien.
- **Image** : on compte en points à dessiner (`nettete`), sans lissage, et la qualité baisse d'elle-même si le téléphone peine encore.
- Plein écran et écran couché tout seuls là où le navigateur le permet (Android) ; sur iPhone, ajouter le jeu à l'écran d'accueil (`jeu.webmanifest`). Debout, tout reste jouable : c'est ainsi que s'ouvrent les liens dans TikTok ou Instagram.
- `npm run test:mobile` vérifie sur neuf tailles d'écran que rien ne se chevauche, puis joue avec de vrais gestes.

## Comptes
Facultatifs : on joue sans, et le compte relie une adresse mail à un niveau et à un nom. Supabase envoie un code et le vérifie ; le reste (nom, niveau, connexions) est dans `serveur/compte.js`, chez Cloudflare. Tant que `SUPABASE_URL` et `SUPABASE_KEY` sont vides dans `wrangler.jsonc`, le jeu ne propose pas de compte.
Réglages du projet Supabase, une fois pour toutes :
1. Authentication, Emails : coller `outils/mail-code.html` dans les modèles « Magic link or OTP » **et** « Confirm sign up », avec le sujet « Votre code Tetrazz / Your Tetrazz code ». Le mail est dans les deux langues. Un modèle qui garde un lien n'enverrait pas de code.
2. Authentication, SMTP : Brevo, avec un expéditeur en `@tetrazz.com`.
3. SQL Editor : exécuter `outils/supabase.sql`, sans quoi on ne peut pas supprimer son compte.
4. Settings, API Keys : recopier l'adresse du projet et la clé « publishable » dans `wrangler.jsonc`. Elles sont publiques. La clé « secret » ne sert pas et ne doit jamais être écrite dans le dépôt.

`npm run test:compte` essaie tout le parcours avec un faux Supabase, sans envoyer de mail.

## Compteur de visites
Des totaux par jour, sans rien sur les personnes : `src/js/798-compteur.js` prévient `serveur/compteur.js`, qui ajoute un au total du jour dans la table `passages` de Supabase (créée par `outils/supabase.sql`). On compte `visite` (un navigateur par jour), `nouveau` (sa première visite), `joueur` (au moins une partie dans la journée) et chaque partie lancée (`solo`, `amis`, `stand`), avec la provenance et l'appareil. Une case des réglages permet de refuser.
Pour lire les chiffres, dans le SQL Editor de Supabase :
`select jour, quoi, origine, appareil, n from passages order by jour desc, n desc;`

## Parties entre amis
`npm run serveur` lance le site et son serveur sur l'ordinateur ; on ouvre l'adresse affichée dans deux fenêtres côte à côte pour jouer à deux tout seul.
Pour essayer à distance sans toucher au vrai site : `npx wrangler deploy --name ligne-de-rupture-essai` crée un second site, à part.

- `serveur/index.js` : une salle par code (un « Durable Object »), six joueurs au plus. Il donne les places, passe les messages, garde l'état des portes, et rend sa place à celui dont la connexion a lâché. Quand plus personne ne joue pendant quelques secondes, Cloudflare endort la salle : la partie est donc notée de temps en temps, et la salle se réveille telle qu'elle était.
- `src/js/78-reseau.js` : connexion, menu, corps des autres joueurs. Chacun envoie sa position vingt fois par seconde ; on montre les autres avec un dixième de seconde de retard, un peu plus si la liaison est irrégulière, pour qu'ils glissent au lieu de sauter.
- Les tirs : chacun décide de ce qu'il touche, sur son écran, et l'annonce ; le serveur seul retire de la vie, compte les kills et les morts, et protège un instant celui qui revient. La balle d'un ami vole aussi chez les autres, mais elle n'y blesse et n'y casse rien. Ce que l'un casse est cassé pour tous.
- Les grenades (deux explosives, un fumigène et un flash par vie) : elles volent chez tout le monde, mais c'est chez celui qui l'a lancée qu'une grenade éclate ; il annonce l'endroit exact, qui elle a touché et ce qu'elle a cassé. Le nuage de fumée a la même forme pour tous, et chacun calcule son propre éblouissement.
- Deux sortes de parties, au choix de celui qui la crée : avec butin (mode `fouille`) ou toutes les armes en main (mode `multi`).
- `src/js/79-butin-commun.js`, le butin partagé : le serveur tire un nombre au hasard, et chaque jeu sème le même village à partir de lui ; on n'échange ensuite que ce qui change. Pour ramasser, on demande au serveur, qui sert le premier. On part avec un pistolet et une trousse (`kitDeBase`), et celui qui tombe ou s'en va laisse sur place tout ce qu'il portait (`viderPoches`). Le serveur tient aussi l'armure et les soins ; la vie ne revient pas toute seule.
- `src/js/795-marchand.js`, le marchand, entre amis comme en « Dernier debout » : cinq étals par carte (`cur.etals`, posés avec le décor), les mêmes pour tous. Un kill rapporte `GAIN` ; l'argent reste après une mort et repart de zéro à chaque partie. Tous les prix sont dans `715-valeurs.js`. On achète sans pause, dans l'écran du sac (`chez` : l'étal où l'on est) : un clic choisit et le bouton paie ; à la manette, Croix paie directement. Avec toutes les armes en main, il ne vend que des grenades et du blindage.
- Le niveau d'un joueur est gardé par le serveur (classe `Reserve`, du nom de l'ancien mode Extraction ; une par joueur, adresse `/reserve/CODE`). Pas de compte obligatoire : un code de seize lettres, tiré au hasard et retenu par le navigateur, en est la clé. Chaque gain porte un numéro : répété, il ne compte qu'une fois. Un gain qui n'a pas pu partir attend dans le navigateur. Ce que les joueurs avaient rangé en Extraction est resté dans ces objets, sans servir.
- Les skins et les caisses voyagent avec le niveau : même objet `Reserve`, même code (`serveur/collection.js`, et en face `src/js/7995-collection.js`). Aucun de leurs nombres ne diminue jamais (caisses gagnées et caisses ouvertes, pas celles qui restent) ; réunir deux collections, c'est garder le plus grand de chaque nombre, et deux appareils se remettent toujours d'accord. Entre amis, chacun annonce les skins de ses armes par le message `k`.
- Comme les tirs, l'argent, les achats et l'expérience sont annoncés par le jeu de chacun : le serveur ne les vérifie pas. C'est assez entre amis, pas pour des inconnus.
- Le premier à quinze kills gagne (`VICTOIRE`, en tête de `serveur/index.js`) ; dix secondes plus tard, le serveur remet tout à zéro et relance une partie.
- La liste des messages est en tête de la classe `Salle`. Deux versions différentes du jeu ne se mélangent pas dans une salle : changer le numéro de version dans `package.json` à chaque mise en ligne.
- Fait : se voir, portes et objets cassés, tirs, scores, grenades, butin, marchand. À venir : les bots entre amis.

## Organisation
| Fichier | Contenu |
|---|---|
| `src/page.html`, `src/style.css` | **interface**, une seule famille : encre et papier, formes découpées aux ciseaux, ocre pour ce qui est choisi ou ce qui nous concerne, brique pour l'action principale et le danger. En jeu, de petites bandes sombres (`--h1`, `--h2`) qui laissent voir l'image. Dans les menus, une affiche à l'échelle de 1440 sur 810 (`--p` ; `--v` pour le décor) aux grandes découpes (`--f1` à `--f4`). Les couleurs sont en tête de `style.css`. Chaque `details` du menu ouvre un volet |
| `serveur/compteur.js`, `src/js/798-compteur.js` | **compteur** de visites et de parties, sans rien sur les personnes |
| `serveur/compte.js`, `src/js/799-compte.js` | **comptes** : code par mail, nom réservé, niveau relié, suppression |
| `src/site/` | **pages du site** à côté du jeu, sans le charger : À propos, Mentions légales, Vie privée, page d'erreur |
| `assets/menu/` | **image d'accueil** en couches : village, soldat, trois bandes de blé qui se raccordent, chacune en deux versions, jour et nuit (`outils/affiche_nuit.py` peint la nuit d'après le jour). Le site les sert à part (`dist/img/`), la page partagée les contient |
| `src/js/70-degats.js` | dégâts, affichage en jeu (`hud`, `astuce`) et journal des éliminations (`journal` : les deux noms, et entre eux la silhouette de l'arme, que `89-parade.js` tire de sa photo) |
| `src/js/10-audio.js`, `assets/sons/` | **son** : sortie 5.1, casque 3D ou stéréo, échos selon le lieu, murs qui étouffent, pas selon le sol, ambiance. Mélange d'enregistrements libres (voir `assets/CREDITS.md`) et de sons calculés |
| `src/js/20-terrain.js`, `25-decor.js` | relief, bâtiments, fermes, destruction |
| `src/js/46-cartes.js` | les **cartes** (`MA` : stand de tir, `MC` : village, `MV` : ville, `MS` : station), toutes faites par `nouvelleCarte`, et `useMap`, qui passe de l'une à l'autre. Le reste du jeu ne connaît que `cur`, la carte du moment : `cur.lac`, `cur.dep`, `cur.pas`, `cur.etals`… ; `surface(x, z)` : la rue, même au-dessus d'un sous-sol |
| `src/js/4648-chantier.js` | **le chantier**, commun aux cartes habitées : `chantier(carte)` rend `logis` et `maison` (les maisons où l'on entre), `deco`, `panneau`… En ville, `maison` accepte en plus un toit-terrasse, des murs mitoyens, des étages fermés au-dessus |
| `src/js/465-village.js` | **village** : relief, rues, murs et toits des maisons, place, église, moulin, ferme, lac, souterrain, blé. Une façade est une suite de signes (`. f c P V G M`, expliqués au-dessus de `maison`), un par panneau ; `calage`, `largeur` et `volet` écartent les fenêtres des angles et des cloisons. Le souterrain est éclairé d'avance, dans les couleurs de ses murs : allumer et éteindre de vraies lumières fige le jeu |
| `src/js/4650-sol-ville.js` à `4656-quartiers3.js` | **ville** : `Sol`, le sol par cases de cinquante centimètres (sortes, hauteurs, sous-sols, rampes), d'où viennent le dessin des rues et des quais et les murs invisibles des falaises ; `immeubles`, ceux où l'on n'entre pas ; les meubles de rue ; `batirVille`, puis un fichier de quartiers après l'autre. Elle n'est bâtie que la première fois qu'on la choisit (une seconde). Ses fers fins (`MV.fins`) ne se dessinent que de près |
| `src/js/4657-neige.js`, `4658-mobilier-neige.js` | **neige** : épaisseur sur les toits (`manteau`), relief lu par les matières (`peindreRelief` : dessous des toits et hauteur du sol, pour que la neige ne tombe pas à l'abri), flocons, sapins, traces de pas (`empreinte`), glace (`surGlace`) ; les meubles de montagne |
| `src/js/4659-station.js`, `46595-station-lieux.js` | **station de ski** : terrain en pente, routes et pistes (`SOLS_MS`), sommets au loin, `batirStation` ; puis les lieux un par un. Une maison en hauteur se bâtit à zéro puis se soulève : `maison(…, {y})`, et `b.base` garde sa hauteur |
| `src/langues/en.mjs`, `outils/langue.mjs` | **anglais** (voir plus haut) |
| `src/js/4647-tours.js` | **clocher et moulin** : leurs murs, leurs étages et leurs escaliers, montés marche par marche (`npm test` les fait gravir et redescendre) |
| `src/js/4643-dehors.js` | **meubles de dehors** : potagers, clôtures, cabanons, tonnelles, poulailler, stalles, forge… ; ils se placent dans `465-village.js`, comme les autres meubles |
| `src/js/463-portes.js` | **portes** : gonds, ouverture par le joueur et les bots, balles et explosions |
| `src/js/4645-plans.js` | **plans des maisons** (tableau `PLANS`) : façades, pièces, cloisons, meubles ; étages (`ETAGES`) et greniers |
| `src/js/464-interieurs.js` | **meubles** (tableau `MEUBLES`), papiers peints et sols (`PIECES_`), et l'atelier qui réunit tout l'intérieur d'une maison en un seul maillage |
| `src/js/63-survivant.js`, `assets/` | personnage animé, crédits des modèles |
| `src/js/13-eclairage.js` | **calcul de la lumière** allégé, à image égale : ombres lues par la carte graphique, rien à calculer dos au soleil, lampes éteintes ignorées |
| `src/js/14-matieres.js`, `15-rendu.js`, `16-image.js`, `17-encre.js` | **image** : matières usées, ciel, lumière en aplats, trait d'encre, ombres de contact, brume et rais de lumière |
| `src/js/245-lots.js` | **vitesse d'affichage** : objets détaillés de près et simples au loin (`Lot`), herbe et blé posés autour de la caméra (`Tapis`), sols découpés pour ne dessiner que ce qu'on regarde ; `souder` et `jumeler` réunissent sommets et matières identiques, `alleger` et `aDistance` donnent une version simple pour le lointain et pour les ombres, `quartiers` range les petits objets par endroit |
| `src/js/466-arbres.js`, `64-corps.js` | feuillages du village ; tenue et chapeau des soldats, cousus en un seul maillage |
| `src/js/73-armes-bots.js`, `89-parade.js` | vraie arme dans les mains des bots ; vignettes d'armes, tirées dans les encres des menus (`ENCRES`) ; derrière l'affiche, quelques secondes de rendu qui préparent la carte graphique |
| `src/js/30-navigation.js`, `35-physique.js` | trajets des bots, collisions, rayons |
| `src/js/435-pieces.js` | **atelier des armes** : `Forge` découpe des pièces de profil, en millimètres, aux arêtes cassées |
| `src/js/44-arsenal.js`, `445-arsenal2.js` | modèles des dix-sept armes |
| `src/js/45-armes.js` | **réglages des armes** (tableau `W`) |
| `src/js/452-mains.js`, `755-gestes.js` | **mains** articulées (mitaines et doigts nus, une seule paire pour toutes les armes) et leurs prises ; **animations** : `PARTITIONS` (rechargement), `VERROU`, `VERIF`, grenade, soin ; `LIEUX` : où vont les mains ; en bas, une ligne de repères par arme |
| `src/js/12-audio-tir.js`, `47-tir-realiste.js` | **tir réaliste** : son des coups (tableau `SHOTS`), recul et inertie (tableau `RL`), **difficulté du tir** (table `TIR`, la même pour tout le monde : c'est le niveau « exigeant » ; `paral` règle la parallaxe en visée, à garder petite : au-delà de 0,5 elle agace) |
| `src/js/455-accessoires.js`, `53-laser.js` | **accessoires** : viseurs, poignées, lasers, canon, chargeurs (tableau `PIECES` : effets ; `MONT` : ce qui va sur quelle arme et où) ; point et faisceau du laser |
| `src/js/165-oculaire.js` | **lunettes** : quand on épaule, le monde est dessiné une seconde fois, en petit et de très près, et posé sur le verre de l'oculaire ; tout autour, la vue reste entière. Réticules (`RETI`). La balle part au milieu de cette image (`axeLunette`) |
| `src/js/447-lames.js`, `757-couteau.js` | **couteau** : toujours sur soi, à la dernière place de `W` (`FIST`). Un coup suffit, à moins de 2,15 m (`ALLONGE`), et l'on court un quart plus vite qu'avec un fusil (`vite` dans sa fiche). Les modèles et leurs skins (`LAMES`) ; les coups (`COUPS`, et `GRIFFES` pour une lame tenue en bas), la sortie, l'examen, la traînée |
| `src/js/446-motifs.js`, `456-skins.js` | **skins** : les motifs (tableau `MOTIFS`), des carreaux qui se raccordent, dessinés au pinceau du navigateur ; la matière qui les pose sur une arme (`etoffe`, `vetir`), la même pour tous : en changer ne fige pas l'image |
| `src/js/7995-collection.js` | **caisses** : ce qu'on gagne en jouant, chances (`CAISSES`), copeaux, tirage |
| `src/js/7997-vitrine.js`, `79975-ouverture.js`, `7998-inventaire.js`, `125-audio-caisse.js` | **menu Inventaire** : la scène (trois feuilles de papier : le ciel, le blé à l'horizon, le champ où la caisse est posée), l'ouverture d'une caisse, les pages Skins et Caisses, leurs sons (rien que des enregistrements ralentis, aucune note de synthèse) |
| `src/js/74-inventaire.js` | **sac** : sac en grille, armes et leurs emplacements, objets à terre, glisser-déposer, manette ; `jauges` : dégâts, recul, chargeur |
| `src/js/48-pencher.js` | inclinaison automatique en visant près d'un bord |
| `src/js/52-allonge.js` | s'allonger, ramper, plonger ; place au-dessus de la tête ; discrétion face aux ennemis |
| `src/js/50-joueur.js`, `75-maj-joueur.js` | tir, recul, caméra, animations |
| `src/js/51-grenades.js` | **grenades** (tableau `GREN`) : explosive, fumigène, flash, et la roue pour les choisir. La fumée est une liste de boules, dessinée dans `16-image.js` et lue par les ennemis avec `voile(a, b)` |
| `src/js/467-nuit.js`, `135-lueur.js` | **la nuit** : ciel, lune, étoiles et réglage des lumières (`eclairer`), choix au menu (`choisirHeure`). La lumière des lampes (`FEUX`, déclarées par les meubles et le décor) est peinte une fois dans une image du village vu de dessus (`peindreLumieres`), que toutes les matières lisent (`lueur_`) : pas une vraie lumière de plus. `clarte(p)` dit si un endroit est éclairé ; dans le noir, les bots voient moins loin |
| `src/js/515-fusee.js` | **pistolet éclairant** : la fusée et son parachute, qui est dessous (`sousFusee`), les repères montrés au tireur et l'avertissement donné aux autres |
| `src/js/60-soldats.js` | bots et leurs armes (tableau `BW`) |
| `src/js/87-manette.js` | DualSense : sticks, aide à la visée, vibrations, menu |
| `src/js/62-reactions.js` | impacts sur les ennemis, chutes, ralenti après un kill ; entre amis, où le temps ne ralentit pas, `abattu` : le corps tombe au ralenti, l'image se resserre, un carton annonce qui et comment ; cibles d'acier |
| `src/js/72-butin.js` | mode loot : objets, zone (tableau `PH`), largage |
| `src/js/79-butin-commun.js` | butin partagé entre amis (voir plus haut) |
| `src/js/715-valeurs.js`, `795-marchand.js` | **marchand** : argent gagné, prix ; étals, personnages, écran d'achat |
| `src/js/797-niveau.js` | **niveau** d'un joueur, gardé par le serveur |
| `src/js/05-reglages.js` | réglages gardés dans le navigateur, relus entre des bornes |
| `src/js/06-touches.js` | **touches** : actions et touches d'origine (tables `CLAVIER` et `MANETTE`), menu pour les changer, noms affichés (`K('agit')` donne la touche à montrer) |
| `src/js/86-tactile.js` | **jouer au doigt** (voir « Téléphone ») : manche, regard, tir automatique, aimant, ramassage, première leçon |
| `src/js/85-commandes.js` | clavier, souris, plein écran ; ce que fait chaque action (tables `APPUI` et `RELACHE`) |
| `src/js/80-partie.js`, `90-boucle.js` | **modes de jeu** (tableau `MODES`), débuts et fins de partie, boucle principale ; `cadence` : la taille à laquelle le décor est calculé suit la machine, pour rester fluide |

Les fichiers de `src/js` sont mis bout à bout dans l'ordre de leur numéro et partagent la même portée :
ce ne sont pas des modules ES. Une constante doit être déclarée dans un fichier de numéro inférieur
à celui qui l'utilise au chargement.

## Règles à garder
- **Un nouveau mode** : une ligne dans `MODES` (`80-partie.js`), un bouton dans `page.html`. Le reste du code demande `jeu.butin` ou `jeu.stand`, jamais le nom du mode.
- **Les cartes sont identiques chez tout le monde** : tout hasard de construction passe par `R()`, relancé par `graine(…)` au début de chaque partie de la carte. `Math.random` est réservé à ce qui bouge pendant le jeu. `npm test` compare deux chargements.
- **Ennemis ou amis** : une seule fonction en décide, `foe(a, b)` dans `50-joueur.js`.
- **Rien ne confirme une balle à l'écran** : ni croix, ni chiffre, ni repère sur la carte ou au-dessus de la tête, ni flèche vers celui qui nous touche, ni pseudo au-dessus des joueurs. On se fie à la poussière, au son et à la réaction du corps. Un kill, lui, se voit au ralenti (ou au carton, entre amis), au compteur et à la liste en haut à droite. Seule la fusée éclairante montre quelqu'un, et elle le prévient.
- **L'affichage n'écrit que ce qui change** : `inscrire`, `montre`, `habit_` et `styler` (`00-base.js`), jamais `textContent` ou `style` à chaque image.
- **Un lot d'objets** (`InstancedMesh`) passe par `paquets` ou `Lot` : three.js ne sait pas l'écarter quand il est hors champ.
- **Un effet différé** passe par `apres(secondes, fonction)`, pas par `setTimeout` : il suit la pause et le ralenti.
- **Une maison de plus en ville** : une ligne `maisonDeVille(V_, x, z, côté de la rue, 'plan', {F: étages ouverts, plus: étages fermés, mit: côtés collés aux voisins})` dans un des fichiers de quartiers, ou `immeuble(x0, z0, x1, z1, {n: étages, f: côtés sur rue})` si l'on n'y entre pas. `tests/ville.mjs` parcourt à pied les rues, les toits, le parking et les quais.
- **Une carte de plus** : une ligne dans `CARTES` (`467-nuit.js`), sa fonction qui bâtit, un bouton dans la feuille « Entre amis », et son numéro dans ce qu'accepte `serveur/index.js`.
- **Un texte de plus** : l'écrire en français dans le code, puis en anglais dans `src/langues/en.mjs` ; `npm run verifie` dit lequel manque.
- **Une maison de plus au village** : une ligne `logis(x, z, côté de la rue, 'plan', …)` dans `465-village.js`, à des coordonnées entières. Un nouveau plan se décrit dans `4645-plans.js` ; `npm test` vérifie que les entrées, les fenêtres et les escaliers sont dégagés (`tests/plans.mjs`), que les bots y circulent et que l'escalier se monte. Pour que ça se joue bien : deux sorties par pièce, un passage ouvert plutôt qu'une porte là où l'on court, le pied de l'escalier visible depuis l'entrée.
- **Une nouvelle arme ou un nouvel accessoire se vend** : lui donner un prix dans `715-valeurs.js` (`PRIX`, dans l'ordre de `W`, ou `TARIF`).
- **Un skin de plus** : une fiche dans `MOTIFS` (`446-motifs.js`), avec trois lettres à lui qui ne changeront jamais. On ajoute, on ne retire pas : des joueurs l'ont peut-être. Pas de dessin d'une marque ou d'un personnage connu.
- **Les caisses ne se vendent pas** : on les gagne en jouant, leurs chances sont affichées et `npm test` vérifie que ce sont les vraies. Les vendre ferait tomber le jeu sous les règles des jeux d'argent dans plusieurs pays.
- **Un couteau de plus** : une fiche dans `LAMES` (`447-lames.js`), avec trois lettres qu'aucun motif ne porte. Un couteau ne se repeint pas : chaque skin a son propre modèle, fait avec `Forge` et `lame(…)` (le dos, le fil, et l'émoulu entre les deux), le manche centré sur l'origine. `inv` le fait tenir lame en bas, `tour` le fait tourner sur le doigt. `npm test` vérifie que toutes les formes sont différentes.
- **Une nouvelle arme** : une fiche dans `W` avant le couteau, un modèle fait avec `Forge`, puis une ligne à la même place dans chaque tableau cité au-dessus de `W` (`45-armes.js`). `npm test` signale celle qui manque. Les pièces que les gestes font bouger portent toujours le même nom : `g.mag` (chargeur), `g.bolt` (culasse), `g.lvr` (levier d'armement), `g.lev`, `g.cyl`, `g.cap`.
- **Rien ne parle de touches ni de souris sur téléphone** : tout texte d'aide a sa version `isT`, ou se tait ; un bouton de plus s'ajoute dans `#touch` (`page.html`), avec son icône, et `tests/mobile.mjs` dit s'il gêne.
- **Une action de plus** : une ligne dans `CLAVIER` (et dans `MANETTE` si elle a un bouton), son effet dans `APPUI`. Le code demande `key.avance` ou `press('agit')`, jamais une touche ; un texte à l'écran passe par `K('agit')`.
- **Une grenade de plus** : une ligne dans `GREN`, un modèle dans `LM` (`72-butin.js`), son effet dans `upNades`, sa place sur la roue (`ANG`), et le nombre de sortes accepté par `serveur/index.js`.
- **Ce que voient les ennemis** passe par `los` (murs) et `voile` (fumée) : toute nouvelle façon de repérer quelqu'un doit demander les deux.
- **Un nouveau meuble** : une fonction dans `MEUBLES` ; `so(…)` pose la boîte qui arrête les balles, le reste n'est que dessin.
- **Budget d'une image** : moins de 700 objets et 1,5 million de triangles, vérifié par `npm test`. Ce qui se répète plus de cent fois passe par `245-lots.js`.

## Branches
`main` reste jouable. Une branche par fonctionnalité, fusionnée quand `npm test` passe, puis une étiquette de version.
