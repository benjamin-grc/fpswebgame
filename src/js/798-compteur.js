/* ---------- combien de monde ---------- */
// Des totaux par jour, sans savoir qui (serveur/compteur.js). Pour ne compter qu'une fois par jour, le navigateur garde la date de sa
// dernière visite ; elle ne part jamais. Rien n'est compté si on l'a refusé dans les réglages ou demandé à son navigateur.
const veutBien = () => !!cfg.mesure && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1';
function compter(quoi) {
  let de = '';
  try {
    de = document.referrer && new URL(document.referrer).hostname;
  } catch (e) {}
  if (de === location.hostname) de = '';
  fetch('/compteur', {
    method: 'POST',
    keepalive: true,
    body: JSON.stringify({quoi, de, tel: isT ? 1 : 0})
  }).catch(() => {});
}
// vrai la première fois de la journée ; k : ce qu'on retient dans le navigateur
function premier(k) {
  const d = new Date(),
    jour = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  if (memoire(k) === jour) return false;
  memoire(k, jour);
  return true;
}
function compterVisite() {
  if (!enLigne || !veutBien()) return;
  const neuf = !memoire('ldr-vu');
  if (premier('ldr-vu')) compter(neuf ? ['visite', 'nouveau'] : ['visite']);
}
function compterPartie(m) {
  if (!enLigne || !veutBien()) return;
  const quoi = [m.stand ? 'stand' : m.multi ? 'amis' : m.equipe ? 'equipe' : 'solo'];
  if (premier('ldr-joue')) quoi.push('joueur');
  compter(quoi);
}
