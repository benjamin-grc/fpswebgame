# Modèles externes

- `survivant.glb` : personnage « Adventurer » animé de **Quaternius** (https://quaternius.com), licence CC0 1.0 (domaine public).
  Récupéré via le paquet npm `@netforge/asset-library-files` 0.2.0, qui documente la source et la licence.
  Modifié ici : maillages fusionnés, couleurs par sommet, animations réduites.

Le reste des modèles (armes, bâtiments, véhicules, textures) est généré par le code du jeu.

# Enregistrements sonores

Tous sous licence CC0 1.0 (domaine public).

## Coups de feu

**The Free Firearm Sound Library**, créée et enregistrée par **Ben Jaszczak, Brian Nelson, Kevin Heras et Matthew Nanney** (https://opengameart.org/content/the-free-firearm-sound-library).
Découpée, compressée et renforcée dans les graves par `outils/prepare_tirs.py` : `tir_*` (coup proche), `echo_*` (écho naturel du lieu), `loin_*` (détonation à distance).

| Arme du jeu | Arme enregistrée |
|---|---|
| Fusil MR-7 | AR-15, 5.56 |
| Fusil de précision L-90 | Mosin-Nagant, 7.62x54R |
| Pistolet P-11 | Walther PPQ, 9 mm |
| Fusil à pompe T-12 | Benelli Nova, calibre 12 |
| PM K-5 | Carl Gustav M45, 9 mm |
| Fusil KR-762 | AK-47, 7.62x39 |
| Mitrailleuse LX-8 | SKS, 7.62x39 |
| Fusil d'élite DM-4 | Tikka T3, .30-06 |
| Revolver R-44 | Smith & Wesson 642, .38 Special |
| Canon scié C-2 | Winchester Model 12, calibre 12 |
| Fusil compact BP-5 | AR-15, 5.56, relu un peu plus vite |
| Mini-PM V-10 | Walther PPQ, 9 mm, relu plus vite |
| Carabine à levier W-94 | Mosin-Nagant, 7.62x54R, relu un peu plus vite |
| Fusil lourd H-50 | Mosin-Nagant, 7.62x54R, relu plus lentement |
| Fusil à tambour S-12 | Winchester Model 12, calibre 12 |
| Pistolet lourd D-50 | Smith & Wesson 642, .38 Special |
| Carabine silencieuse VS-9 | son calculé (la banque n'a pas d'arme avec silencieux) |

## Le reste

Récupéré via le paquet npm `game-sound-effects` 0.2.6, qui liste l'origine de chaque fichier.
Découpés, renommés et parfois raccourcis ici.

- **Kenney** (https://kenney.nl), packs Impact Sounds, RPG Audio et Sci-fi Sounds : pas (`herbe`, `bois`, `pierre`, `terre`), `choc_*`, `cloche_acier`, `clic`, `sangle`, `tissu`, `metal_tombe`, `explosion`, `grave`.
- **pauliuw**, « Forest bird sounds » (https://opengameart.org/content/forest-bird-sounds) : `oiseau`.
- **Freesound** via FSD50K : `douille` (Anthousai 337234 et 337235, Yin_Yang_Jake007 406091), `coq` (jsbarrett 200339, signorvaso 154957), `poule` et `canard-1` (JarredGibb 233093, 233092, 233103), `canard-0` (DrMaysta 418509), `goutte` (Spring_Tide 259499).

Vent, blé, cloche, eau, moulin, échos et tout le reste sont calculés par le jeu.

# Images des menus

`menu/village.webp` et `menu/soldat.webp` sont des vues du jeu lui-même, repeintes comme une affiche ; `menu/ble*.webp` et `menu/grain.png` sont dessinés par un programme. Le titre découpé est un tracé de `src/page.html`.

# Polices

`polices/sofia-sans.woff2` est **Sofia Sans Semi Condensed**, de Lettersoup (https://github.com/lettersoup/Sofia-Sans), licence SIL OFL 1.1 (texte dans `polices/OFL.txt`), sous-ensemble latin fourni par `@fontsource-variable/sofia-sans-semi-condensed`.

Dans les menus : `polices/gasoek-one.woff2` est **Gasoek One**, de JAMO Typeface (https://github.com/JAMO-TYPEFACE/Gasoek), et `polices/jost.woff2` est **Jost**, d'indestructible type* (https://github.com/indestructible-type/Jost). Toutes deux sous licence SIL OFL 1.1, sous-ensembles latins fournis par `@fontsource/gasoek-one` et `@fontsource-variable/jost`.
