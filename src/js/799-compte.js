/* ---------- le compte ---------- */
// Facultatif : il relie une adresse mail à un niveau et à un nom. Pas de mot de passe, un code arrive par mail (serveur/compte.js).
// La connexion tient dans un cookie que le jeu ne voit pas : on demande au serveur qui on est.
// su : le serveur a dit qui l'on est ; non : ce serveur n'a pas de comptes ; cherche : on est en train de le demander
const cpt = {su: false, non: false, cherche: false, moi: null, mail: '', occupe: false};
const NON_C = {
  mail: 'Cette adresse n’est pas complète.',
  code: 'Ce code n’est pas le bon, ou il a expiré.',
  trop: 'Trop de demandes : réessayez dans quelques minutes.',
  pris: 'Ce nom est déjà pris.',
  non: 'Choisissez un nom d’au moins deux lettres, autre que « Joueur ».',
  sorti: 'Vous n’êtes plus connecté.',
  panne: 'Le service des comptes ne répond pas. Réessayez plus tard : vous pouvez jouer sans compte.'
};
const direC = t => ($('cDit').textContent = t);
// une demande au serveur ; rien si elle est refusée, et on dit pourquoi
async function auCompte(quoi, corps = {}) {
  if (cpt.occupe) return null;
  cpt.occupe = true;
  try {
    const r = await fetch('/compte/' + quoi, {method: 'POST', body: JSON.stringify(corps), signal: AbortSignal.timeout(12000)}),
      o = await r.json();
    if (r.ok) return o;
    if (o.non === 'sorti') deconnecter();
    direC(NON_C[o.non] || NON_C.panne);
  } catch (e) {
    direC(NON_C.panne);
  } finally {
    cpt.occupe = false;
  }
  return null;
}
function majCompte() {
  const m = cpt.moi;
  // le bouton est toujours là, même si le serveur tarde : il ne s'efface que si l'on sait qu'il n'y a pas de comptes ici
  $('compte').hidden = !enLigne || cpt.non;
  $('cHors').hidden = !!m;
  $('cDans').hidden = !m;
  $('cDemande').hidden = !!cpt.mail;
  $('cSuite').hidden = !cpt.mail;
  $('aNom').disabled = !!(m && m.nom);
  if (!m) return;
  $('cQui').textContent = m.mail;
  if (m.nom) $('aNom').value = m.nom;
}
// prendre un autre niveau que celui d'ici ; ce qu'on a gagné et qui attend encore garde le code du sien
function changerNiveau(code) {
  carnet.code = code;
  carnet.lu = false;
  memoire('ldr-reserve', code);
  lireColl();
  insister(() => allerAuCarnet({})).catch(() => {});
}
function connecter(m) {
  cpt.moi = m;
  cpt.mail = '';
  $('cNom').value = m.nom || $('aNom').value;
  const autre = m.reserve && m.reserve !== carnet.code;
  if (autre) {
    // celle d'ici attend : on la retrouve en se déconnectant
    memoire('ldr-reserve-ici', carnet.code);
    changerNiveau(m.reserve);
  }
  majCompte();
  return autre;
}
// après soi, l'appareil ne garde pas la clé du niveau du compte
function deconnecter() {
  const c = memoire('ldr-reserve-ici');
  memoire(cleC(), '');
  cpt.moi = null;
  $('aNom').value = memoire('ldr-nom') || '';
  memoire('ldr-reserve-ici', '');
  changerNiveau(/^[A-Z]{16}$/.test(c || '') ? c : codeNeuf_());
  effacerDoute();
  majCompte();
}
let confirme = 0; // supprimer son compte : 1, un code est parti
function effacerDoute() {
  confirme = 0;
  $('cPreuve').hidden = true;
  $('cCode2').value = '';
  $('cEffacer').textContent = 'Supprimer mon compte';
}
$('cEnvoyer').onclick = async () => {
  const mail = $('cMail').value.trim();
  if (!$('cMail').checkValidity() || !mail) return direC(NON_C.mail);
  if (!$('cAge').checked) return direC('Le compte est réservé aux 15 ans et plus. Sans lui, tout le jeu reste ouvert.');
  direC('Envoi du code…');
  if (!(await auCompte('code', {mail}))) return;
  cpt.mail = mail;
  majCompte();
  direC(`Un code est parti vers ${mail}. Regardez aussi dans les indésirables.`);
  $('cCode').value = '';
  $('cCode').focus({focusVisible: true});
};
$('cEntrer').onclick = async () => {
  const code = $('cCode').value.replace(/\s/g, '');
  if (!/^\d{6,10}$/.test(code)) return direC('Recopiez tous les chiffres du code.');
  direC('Connexion…');
  const avant = carnet.v > 0,
    r = await auCompte('entrer', {mail: cpt.mail, code, reserve: carnet.code, nom: $('aNom').value});
  if (!r) return;
  const autre = connecter(r.compte);
  direC(
    r.neuf
      ? 'Compte créé. Votre niveau y est relié.'
      : autre && avant
        ? 'Voici le niveau de votre compte. Celui de cet ordinateur vous attend si vous vous déconnectez.'
        : 'Vous êtes connecté.'
  );
};
$('cAutre').onclick = () => {
  cpt.mail = '';
  direC('');
  majCompte();
};
$('cGarder').onclick = async () => {
  const r = await auCompte('nom', {nom: $('cNom').value});
  if (!r) return;
  cpt.moi = r.compte;
  majCompte();
  direC('Nom enregistré.');
};
$('cSortir').onclick = async () => {
  // une caisse ouverte à l'instant n'est peut-être pas encore partie, et cet appareil va l'oublier
  await allerAuCarnet({g: coll}).catch(() => {});
  if (!(await auCompte('sortir'))) return;
  deconnecter();
  direC('Vous êtes déconnecté.');
};
$('cEffacer').onclick = async () => {
  if (!confirme) {
    direC('Envoi du code…');
    if (!(await auCompte('efface'))) return;
    confirme = 1;
    $('cPreuve').hidden = false;
    $('cEffacer').textContent = 'Tout effacer pour de bon';
    $('cCode2').focus({focusVisible: true});
    return direC(`Pour confirmer, recopiez le code envoyé à ${cpt.moi.mail}.`);
  }
  const code = $('cCode2').value.replace(/\s/g, '');
  if (!/^\d{6,10}$/.test(code)) return direC('Recopiez tous les chiffres du code.');
  if (!(await auCompte('efface', {code}))) return;
  deconnecter();
  direC('Votre compte est supprimé.');
};
for (const [champ, bouton] of [
  ['cMail', 'cEnvoyer'],
  ['cCode', 'cEntrer'],
  ['cNom', 'cGarder'],
  ['cCode2', 'cEffacer']
])
  // entre accolades : un « on… » qui rend false annule la touche, et plus rien ne s'écrit
  $(champ).onkeydown = e => {
    if (e.key === 'Enter') $(bouton).click();
  };
// tout effacer, ici et sur le serveur : il faut appuyer deux fois
let sur_ = 0;
const doute = oui => {
  clearTimeout(sur_);
  sur_ = oui ? setTimeout(() => doute(), 5000) : 0;
  $('sEffacer').textContent = oui ? 'Appuyez encore pour tout perdre' : 'Effacer mon niveau et mes skins';
};
$('sEffacer').onclick = async () => {
  if (!sur_) return doute(true);
  doute();
  try {
    await viderAttente();
    await allerAuCarnet({efface: 1});
    memoire(cleC(), '');
    lireColl();
    direC('Niveau et skins effacés. Vous repartez de zéro.');
  } catch (e) {
    direC(NON_C.panne);
  }
};
// qui est-on ? demandé au chargement, et de nouveau à l'ouverture de la page Compte si le serveur n'a jamais répondu
const CHERCHE = 'Un instant, on cherche votre compte…';
function quiSuisJe() {
  if (!enLigne || cpt.su || cpt.non || cpt.cherche) return;
  cpt.cherche = true;
  insister(async () => {
    const c = new AbortController(),
      t = setTimeout(() => c.abort(), 15000);
    try {
      const r = await fetch('/compte/moi', {method: 'POST', body: '{}', signal: c.signal});
      // pas de serveur derrière cette page
      if (r.status === 404 || r.status === 405) return {ouvert: false};
      if (!r.ok) throw new Error('compte : ' + r.status);
      return await r.json();
    } finally {
      clearTimeout(t);
    }
  })
    .then(r => {
      cpt.non = !r.ouvert;
      cpt.su = !cpt.non;
      // connecté entre-temps avec un code : c'est plus frais que cette réponse
      if (cpt.moi) return;
      if (r.compte && state === 'menu') connecter(r.compte);
      else cpt.moi = r.compte || null;
      if ($('cDit').textContent === CHERCHE) direC('');
    })
    .catch(() => {
      if ($('cDit').textContent === CHERCHE) direC(NON_C.panne);
    })
    .finally(() => {
      cpt.cherche = false;
      majCompte();
    });
}
$('compte').addEventListener('toggle', () => {
  if (!$('compte').open || cpt.su || cpt.moi) return;
  quiSuisJe();
  if (cpt.cherche && !$('cDit').textContent) direC(CHERCHE);
});
addEventListener('online', quiSuisJe);
majCompte();
quiSuisJe();
