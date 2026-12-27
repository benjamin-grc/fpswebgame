/* ---------- réglages ---------- */
const cfg = {
  sens: 1,
  fov: 78,
  vol: 0.7,
  pad: 1,
  aide: 1,
  vib: 1,
  real: 1,
  conf: 1,
  lean: 1,
  map: 0,
  q: 1,
  fps: 0,
  dif: 2,
  out: 0,
  ral: 1
};
try {
  Object.assign(cfg, JSON.parse(localStorage.getItem('ldr') || '{}'));
} catch (e) {}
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
  o.textContent = f(+cfg[k]);
  e.oninput = () => {
    cfg[k] = +e.value;
    o.textContent = f(cfg[k]);
    if (A.vol) A.vol.gain.value = cfg.vol;
    if (k === 'q') quality();
    if (k === 'dif') TIR = TIRS[cfg.dif];
    try {
      localStorage.setItem('ldr', JSON.stringify(cfg));
    } catch (_) {}
  };
}
