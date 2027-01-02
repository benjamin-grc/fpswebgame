/* ---------- ce qui a de la valeur : niveaux, argent, prix ---------- */
// Tout se règle ici. L'expérience d'un joueur est gardée par le serveur (797-niveau.js) ; l'argent ne vaut que le temps d'une partie (795-marchand.js).
const NIVEAU_MAX = 30,
  // expérience à réunir en tout pour atteindre le niveau n : 150 pour le deuxième, puis 50 de plus à chaque marche
  xpPour = n => 150 * (n - 1) + 25 * (n - 1) * (n - 2),
  niveauDe = x => {
    let n = 1;
    while (n < NIVEAU_MAX && x >= xpPour(n + 1)) n++;
    return n;
  },
  GRADES = [
    'Égaré',
    'Glaneur',
    'Maraudeur',
    'Éclaireur',
    'Passeur',
    'Contrebandier',
    'Franc-tireur',
    'Vétéran',
    'Fantôme',
    'Légende du village'
  ],
  gradeDe = n => GRADES[min(GRADES.length - 1, floor((n - 1) / 3))];
// expérience gagnée : contre l'ordinateur (par kill, premier, deuxième et troisième), entre amis (par kill, premier, les autres), puis en
// 5 contre 5 (gagner, perdre, et par manche gagnée)
const XP = {bot: 10, victoire: 150, podium: 50, ami: 15, gagne: 100, fini: 20, equipe: 80, battu: 20, manche: 10};
// argent gagné à chaque kill, et en plus pour une balle dans la tête
const GAIN = {kill: 150, tete: 50};
// en 5 contre 5 : par kill, puis ce que touche chacun au début, et à la fin de chaque manche ; perdre plusieurs fois de suite rapporte un
// peu plus, pour qu'une équipe menée puisse revenir
const GAIN_EQ = {kill: 100, tete: 30},
  PAIE = {depart: 250, victoire: 300, defaite: [210, 270, 330], drapeau: 80, clutch: 100, plafond: 1000};
// prix des armes, dans l'ordre de W
const PRIX = [320, 620, 90, 200, 220, 400, 700, 480, 380, 240, 140, 360, 160, 240, 950, 420, 260];
// accessoires et le reste
const TARIF = {
  rouge: 60,
  vert: 50,
  courte: 50,
  lrouge: 70,
  incl: 80,
  holo: 90,
  x2: 140,
  lvert: 130,
  comp: 150,
  grand: 170,
  linfra: 180,
  x3: 220,
  bipied: 160,
  sil: 320,
  vari: 420,
  x6: 400,
  soin: 40,
  gren: 60,
  fumi: 30,
  flash: 40,
  fusee: 110,
  p: 80
};
// une boîte de balles, comme le marchand les vend : deux chargeurs
const deuxCharg = i => max(10, W[i].mag * 2),
  prix = it =>
    it.k === 'w'
      ? PRIX[it.i]
      : it.k === 'a'
        ? max(10, Math.round(PRIX[it.i] / 100) * 10)
        : TARIF[it.k === 'x' ? it.id : PARK[it.k] || it.k];
