/* ---------- le niveau d'un joueur, gardé d'une partie à l'autre ---------- */
// L'expérience est sur le serveur (classe Reserve de serveur/index.js), sous un code de seize lettres rangé dans ce navigateur ;
// un compte (799-compte.js) retrouve ce code ailleurs. Combien rapporte quoi : 715-valeurs.js.
const LETTRES = 'BCDFGHJKLMNPQRST';
const carnet = {
  code: '',
  v: 0, // numéro de l'état lu sur le serveur
  x: 0, // expérience
  lu: false, // le serveur a répondu au moins une fois
  attente: [] // ce qu'on a gagné et que le serveur n'a pas encore noté : {code, op, x}
};
const memoire = (k, v) => {
  try {
    if (v === undefined) return localStorage.getItem(k);
    localStorage.setItem(k, v);
  } catch (e) {}
  return null;
};
const codeNeuf_ = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), v => LETTRES[v % 16]).join('');
{
  const c = memoire('ldr-reserve');
  carnet.code = /^[A-Z]{16}$/.test(c || '') ? c : codeNeuf_();
  if (c !== carnet.code) memoire('ldr-reserve', carnet.code);
  try {
    // l'expérience rapportée par l'ancien mode Extraction, si elle attendait encore, était dans g
    carnet.attente = (JSON.parse(memoire('ldr-a-ranger')) || [])
      .map(a => ({code: a.code, op: a.op, x: a.x ?? (a.g && a.g.x)}))
      .filter(a => a.code && a.op && a.x > 0);
  } catch (e) {}
}
// une demande au serveur ; erreur s'il ne répond pas
async function allerAuCarnet(corps, code = carnet.code) {
  const c = new AbortController(),
    t = setTimeout(() => c.abort(), 8000);
  try {
    const r = await fetch('/reserve/' + code, {method: 'POST', body: JSON.stringify(corps), signal: c.signal});
    if (!r.ok) throw Object.assign(new Error('niveau : ' + r.status), {refus: r.status === 400});
    const vu = await r.json();
    if (code === carnet.code) {
      const {g, ...n} = vu;
      Object.assign(carnet, n, {lu: true});
      majProfil();
      if (!corps.efface) recevoirColl(g);
    }
  } finally {
    clearTimeout(t);
  }
}
// redemande jusqu'à ce que le serveur réponde : au chargement, un téléphone est si occupé à bâtir la carte qu'il entend la réponse
// trop tard, et une coupure arrive à tout le monde. Un refus net (e.refus) ne se redemande pas
async function insister(f) {
  for (const s of [2, 4, 8, 20, 45, 90, 0])
    try {
      return await f();
    } catch (e) {
      if (e.refus || !s) throw e;
      await new Promise(r => setTimeout(r, s * 1000));
    }
}
// ce qu'on a gagné est noté ici tant que le serveur ne l'a pas : ni coupure ni page fermée ne le fait perdre
let vidage = null;
const noterAttente = () => memoire('ldr-a-ranger', JSON.stringify(carnet.attente));
async function vider_() {
  while (carnet.attente.length) {
    const {code, ...corps} = carnet.attente[0];
    try {
      await allerAuCarnet(corps, code);
    } catch (e) {
      // refusé pour de bon : le garder bloquerait tous les suivants
      if (!e.refus) throw e;
    }
    carnet.attente.shift();
    noterAttente();
  }
}
// une seule à la fois : la suivante attend la même
const viderAttente = () => (vidage ||= vider_().finally(() => (vidage = null)));
// x : expérience gagnée ; rend de quoi le dire
function progresser(x) {
  if (!enLigne || !x) return '';
  const a = niveauDe(carnet.x),
    b = niveauDe(carnet.x + x);
  carnet.attente.push({code: carnet.code, op: Date.now().toString(36) + Math.random().toString(36).slice(2, 10), x});
  noterAttente();
  viderAttente().catch(() => {});
  return `+${x} XP${carnet.lu && b > a ? `, niveau ${b} : ${gradeDe(b)}` : ''}`;
}
const direNiveau = () => carnet.lu && envoyer(['z', niveauDe(carnet.x)]);
let niv_ = 0;
function majProfil() {
  if (!carnet.lu) return;
  const n = niveauDe(carnet.x);
  $('mProfil').hidden = false;
  $('mProfil').textContent = `Niveau ${n}, ${gradeDe(n)}`;
  niveauVu(n);
  if (n === niv_) return;
  niv_ = n;
  direNiveau();
  majAmis();
}
if (enLigne)
  insister(async () => {
    await viderAttente();
    await allerAuCarnet({g: coll});
  }).catch(() => {});
