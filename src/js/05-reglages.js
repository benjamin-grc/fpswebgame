/* ---------- réglages ---------- */
// valeur de départ, minimum, maximum ; ce qui est gardé dans le navigateur est relu à travers ces bornes,
// donc un vieux réglage ou une valeur abîmée ne peut pas empêcher le jeu de démarrer
const BORNES = {
  sens: [1, 0.2, 3],
  fov: [78, 60, 105],
  vol: [0.7, 0, 1],
  pad: [1, 0.3, 2.5],
  aide: [1, 0, 1],
  vib: [1, 0, 1],
  real: [1, 0, 1],
  conf: [1, 0, 1],
  lean: [1, 0, 1],
  map: [0, 0, 1],
  q: [1, 0, 2],
  fps: [0, 0, 1],
  dif: [2, 0, 3],
  out: [0, 0, 3],
  ral: [1, 0, 2]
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
  ['sDif', 'dif', v => ['modérée', 'exigeante', 'réaliste', 'extrême'][v]],
  ['sRal', 'ral', v => ['aucun', 'court', 'long'][v]],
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
    if (k === 'dif') TIR = TIRS[cfg.dif];
  };
}
for (const [id, k] of [
  ['sReal', 'real'],
  ['sConf', 'conf'],
  ['sLean', 'lean'],
  ['sFps', 'fps'],
  ['sAide', 'aide'],
  ['sVib', 'vib']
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
