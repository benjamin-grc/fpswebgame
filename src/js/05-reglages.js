/* ---------- réglages ---------- */
// valeur de départ, minimum, maximum ; ce qui est gardé dans le navigateur est relu à travers ces bornes,
// donc un vieux réglage ou une valeur abîmée ne peut pas empêcher le jeu de démarrer
// un doigt plutôt qu'une souris. Un stylet, un autre appareil branché : c'est le pointeur principal qui compte,
// et si l'on s'est trompé, 86-tactile.js corrige au premier geste
let isT = matchMedia('(pointer:coarse)').matches;
const BORNES = {
  sens: [1, 0.2, 3],
  fov: [isT ? 66 : 78, 55, 105], // de près et en petit, une vue trop large rend tout minuscule
  vol: [0.7, 0, 1],
  pad: [1, 0.3, 2.5],
  aide: [1, 0, 1],
  vib: [1, 0, 1],
  auto: [1, 0, 1], // au doigt : l'arme tire seule quand un ennemi est dans le viseur
  lean: [1, 0, 1],
  q: [1, 0, 2],
  fps: [0, 0, 1],
  out: [0, 0, 3],
  mesure: [1, 0, 1], // compter ses visites, sans nom (798-compteur.js)
  nuit: [0, 0, 1],
  ville: [0, 0, 2] // la carte, par son rang dans CARTES (467-nuit.js) : 0 le village, 1 la ville, 2 la station
};
const cfg = {};
{
  let garde = {};
  try {
    garde = JSON.parse(localStorage.getItem('ldr')) || {};
  } catch (e) {}
  for (const k in BORNES) {
    const [depart, bas, haut] = BORNES[k],
      v = garde[k];
    cfg[k] = typeof v === 'number' && v >= bas && v <= haut ? v : depart;
  }
}
// change un réglage et le garde pour la prochaine fois
function regler(k, v) {
  cfg[k] = v;
  try {
    localStorage.setItem('ldr', JSON.stringify(cfg));
  } catch (e) {}
}
// curseurs, cases à cocher et choix du menu : [élément, réglage, affichage]
for (const [id, k, f] of [
  ['sSens', 'sens', v => v.toFixed(2)],
  ['sFov', 'fov', v => v + '°'],
  ['sPad', 'pad', v => v.toFixed(2)],
  ['sQ', 'q', v => ['bas', 'moyen', 'élevé'][v]],
  ['sVol', 'vol', v => Math.round(v * 100) + ' %']
]) {
  const e = $(id),
    o = e.nextElementSibling;
  e.value = cfg[k];
  o.textContent = f(cfg[k]);
  e.oninput = () => {
    regler(k, +e.value);
    o.textContent = f(cfg[k]);
    if (A.vol) A.vol.gain.value = cfg.vol;
    if (k === 'q') quality();
  };
}
for (const [id, k] of [
  ['sLean', 'lean'],
  ['sFps', 'fps'],
  ['sMesure', 'mesure'],
  ['sAide', 'aide'],
  ['sVib', 'vib'],
  ['sAuto', 'auto']
]) {
  const e = $(id);
  e.checked = !!cfg[k];
  e.onchange = () => regler(k, e.checked ? 1 : 0);
}
function choix(nom, faire) {
  for (const e of document.querySelectorAll(`input[name=${nom}]`)) {
    e.checked = +e.value === cfg[nom];
    e.onchange = () => {
      regler(nom, +e.value);
      faire();
    };
  }
}
