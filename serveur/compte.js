// Les comptes, facultatifs. Supabase envoie un code par mail et dit s'il est bon ; tout le reste est ici : à chaque adresse son objet
// « Compte », qui sait quel nom et quel niveau (sa « réserve ») sont à elle, et quels navigateurs sont connectés. Le jeu ne voit jamais les clés d'une connexion :
// elles sont dans un cookie que seul le serveur lit.
import {DurableObject} from 'cloudflare:workers';

const H = 3600e3,
  AN = 365 * 86400, // durée d'une connexion, en secondes
  APPAREILS = 10, // navigateurs connectés à la fois ; au-delà, le plus ancien est déconnecté
  ENVOIS = 6, // codes envoyés par heure à une même adresse
  ESSAIS = 12, // et codes essayés
  RESERVE = /^[A-Z]{16}$/;

const json = (o, status = 200, cookie) =>
  new Response(JSON.stringify(o), {
    status,
    headers: {'content-type': 'application/json', 'cache-control': 'no-store', ...(cookie !== undefined && {'set-cookie': cookie})}
  });
const biscuit = (v, duree) => `compte=${v}; Path=/; Max-Age=${duree}; HttpOnly; Secure; SameSite=Strict`;
const hacher = async t => {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(h)].map(o => o.toString(16).padStart(2, '0')).join('');
};

// un nom, sans caractères invisibles
export const propre = n =>
  String(n || '')
    .replace(/[\p{C}\p{Z}]+/gu, ' ')
    .trim()
    .slice(0, 14)
    .trim();
// « Léo », « leo » et « L e o » sont le même nom : personne ne se fait passer pour un autre avec un accent
const cleDe = n => {
  const c = n
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
  return /^joueur\d*$/.test(c) || c.length < 2 ? '' : c;
};

// Un nom, et le compte à qui il est
export class Nom extends DurableObject {
  async a() {
    return (await this.ctx.storage.get('a')) || '';
  }
  async prendre(id) {
    const a = await this.a();
    if (!a) await this.ctx.storage.put('a', id);
    return !a || a === id;
  }
  async lacher(id) {
    if ((await this.a()) === id) await this.ctx.storage.deleteAll();
  }
}

export class Compte extends DurableObject {
  // c : {mail, nom, reserve, cree, l : [[clé hachée d'une connexion, dernière visite]]} ; f : heures des derniers envois et essais
  lire() {
    return this.ctx.storage.get('c');
  }
  ecrire(c) {
    return this.ctx.storage.put('c', c);
  }
  vu(c) {
    return c && {mail: c.mail, nom: c.nom, reserve: c.reserve};
  }
  // pas trop de codes envoyés ni essayés pour une même adresse
  async peut(quoi) {
    const ici = Date.now(),
      f = (await this.ctx.storage.get('f')) || {},
      l = (f[quoi] || []).filter(t => ici - t < H);
    if (l.length >= (quoi === 'envoi' ? ENVOIS : ESSAIS)) return false;
    await this.ctx.storage.put('f', {...f, [quoi]: [...l, ici]});
    await this.ctx.storage.setAlarm(ici + H);
    return true;
  }
  // une adresse où personne ne s'est connecté ne laisse rien derrière elle
  async alarm() {
    if (await this.lire()) await this.ctx.storage.delete('f');
    else await this.ctx.storage.deleteAll();
  }
  nomDe(n) {
    const c = cleDe(n);
    return c && this.env.NOMS.get(this.env.NOMS.idFromName(c));
  }
  async entrer(mail, reserve, nom) {
    let c = await this.lire();
    const neuf = !c;
    if (neuf) {
      c = {mail, nom: '', reserve, cree: Date.now(), l: []};
      const n = this.nomDe(nom);
      if (n && (await n.prendre(this.ctx.id.toString()))) c.nom = nom;
    }
    c.reserve ||= reserve;
    const jeton = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
    c.l = [...c.l, [await hacher(jeton), Date.now()]].slice(-APPAREILS);
    await this.ecrire(c);
    return {jeton, neuf, compte: this.vu(c)};
  }
  async trouver(jeton) {
    const c = await this.lire(),
      h = c && (await hacher(jeton)),
      l = c && c.l.find(l => l[0] === h);
    return l && Date.now() - l[1] < AN * 1000 ? [c, l] : [];
  }
  async profil(jeton) {
    const [c, l] = await this.trouver(jeton);
    if (c && Date.now() - l[1] > 24 * H) {
      l[1] = Date.now();
      await this.ecrire(c);
    }
    return this.vu(c) || null;
  }
  async renommer(jeton, nom) {
    const [c] = await this.trouver(jeton);
    if (!c) return null;
    const id = this.ctx.id.toString(),
      n = this.nomDe(nom);
    if (!n) return 'non';
    if (!(await n.prendre(id))) return 'pris';
    if (c.nom && cleDe(c.nom) !== cleDe(nom)) await this.nomDe(c.nom).lacher(id);
    c.nom = nom;
    await this.ecrire(c);
    return this.vu(c);
  }
  async sortir(jeton) {
    const [c, l] = await this.trouver(jeton);
    if (!c) return;
    c.l = c.l.filter(a => a !== l);
    await this.ecrire(c);
  }
  // tout oublier : le nom redevient libre, le niveau est effacé
  async effacer() {
    const c = await this.lire();
    if (!c) return;
    if (c.nom) await this.nomDe(c.nom).lacher(this.ctx.id.toString());
    if (c.reserve) await this.env.RESERVES.get(this.env.RESERVES.idFromName(c.reserve)).oublier();
    await this.ctx.storage.deleteAll();
  }
}

// à qui est ce navigateur : [son compte, la clé de sa connexion]
function connexion(req, env) {
  const m = /(?:^|; )compte=([0-9a-f]{64})\.([\w-]{43})(?:;|$)/.exec(req.headers.get('Cookie') || '');
  if (!m) return [];
  try {
    return [env.COMPTES.get(env.COMPTES.idFromString(m[1])), m[2], m[1]];
  } catch {
    return [];
  }
}

// le nom sous lequel on entre dans une partie : celui de son compte, ou un nom qui n'est à personne ; [nom, vrai s'il a fallu en changer]
export async function nomEnPartie(req, env, nom) {
  nom = propre(nom);
  if (!env.SUPABASE_URL) return [nom, false];
  const [moi, jeton] = connexion(req, env),
    p = moi && (await moi.profil(jeton));
  if (p && p.nom) return [p.nom, false];
  const c = cleDe(nom);
  if (c && (await env.NOMS.get(env.NOMS.idFromName(c)).a())) return ['Joueur', true];
  return [nom, false];
}

// ce qu'on demande à Supabase ; sa réponse, ou un nombre si elle est mauvaise
export async function supabase(env, chemin, corps, jeton) {
  try {
    const r = await fetch(env.SUPABASE_URL.replace(/\/+$/, '') + chemin, {
      method: 'POST',
      headers: {apikey: env.SUPABASE_KEY, 'content-type': 'application/json', ...(jeton && {authorization: 'Bearer ' + jeton})},
      body: JSON.stringify(corps),
      signal: AbortSignal.timeout(9000)
    });
    if (!r.ok) {
      console.log('supabase', chemin, r.status, (await r.text()).slice(0, 300));
      return r.status;
    }
    return await r.json().catch(() => ({}));
  } catch (e) {
    console.log('supabase', chemin, String(e));
    return 503;
  }
}
// un code reçu par mail : ce que Supabase sait de celui qui l'a, ou la réponse à donner au jeu
async function verifier(env, compte, mail, code) {
  if (!(await compte.peut('essai'))) return json({non: 'trop'}, 429);
  const r = await supabase(env, '/auth/v1/verify', {type: 'email', email: mail, token: code});
  if (typeof r === 'number') return json({non: r >= 400 && r < 500 && r !== 429 ? 'code' : 'panne'}, r >= 500 ? 502 : 400);
  if (!r.access_token || String(r.user?.email || '').toLowerCase() !== mail) return json({non: 'code'}, 400);
  return r;
}

// les adresses /compte/…, toutes en POST, réponses en JSON ; « non » dit pourquoi c'est refusé
//   moi : {ouvert, compte} ; ouvert faux si Supabase n'est pas réglé
//   code {mail} : envoyer un code ; entrer {mail, code, reserve, nom} : se connecter, et créer le compte la première fois
//   nom {nom} ; sortir ; efface {} : envoyer un code, puis efface {code} : tout supprimer
export async function compte(req, env, quoi) {
  if (req.method !== 'POST') return json({}, 405);
  if (!env.SUPABASE_URL || !env.SUPABASE_KEY) return json({ouvert: false});
  let q;
  try {
    const t = await req.text();
    q = t.length < 1000 && JSON.parse(t);
  } catch {}
  if (!q || typeof q !== 'object') return json({}, 400);
  const [moi, jeton, id] = connexion(req, env);
  if (quoi === 'moi') {
    const p = moi && (await moi.profil(jeton));
    // chaque visite prolonge la connexion ; une connexion qui n'existe plus s'oublie
    return json({ouvert: true, compte: p || null}, 200, moi && (p ? biscuit(`${id}.${jeton}`, AN) : biscuit('', 0)));
  }
  if (quoi === 'sortir') {
    if (moi) await moi.sortir(jeton);
    return json({}, 200, biscuit('', 0));
  }
  if (quoi === 'nom') {
    const nom = propre(q.nom),
      p = moi && (await moi.renommer(jeton, nom));
    if (!p) return json({non: 'sorti'}, 401);
    return typeof p === 'string' ? json({non: p}, 409) : json({compte: p});
  }
  // le reste fait partir des mails ou essaie des codes : pas plus de quelques fois par minute depuis un même endroit
  const {success} = await env.FREIN.limit({key: req.headers.get('CF-Connecting-IP') || 'ici'});
  if (!success) return json({non: 'trop'}, 429);
  const code = String(q.code || '').replace(/\s/g, ''),
    bon = /^\d{6,10}$/.test(code),
    envoyer = async (c, mail) => {
      if (!(await c.peut('envoi'))) return json({non: 'trop'}, 429);
      const r = await supabase(env, '/auth/v1/otp', {email: mail, create_user: true, data: {}});
      return typeof r === 'number' ? json({non: r === 429 ? 'trop' : 'panne'}, r === 429 ? 429 : 502) : json({});
    };
  if (quoi === 'efface') {
    const p = moi && (await moi.profil(jeton));
    if (!p) return json({non: 'sorti'}, 401);
    if (!code) return envoyer(moi, p.mail);
    if (!bon) return json({non: 'code'}, 400);
    const r = await verifier(env, moi, p.mail, code);
    if (r instanceof Response) return r;
    if (typeof (await supabase(env, '/rest/v1/rpc/supprimer_mon_compte', {}, r.access_token)) === 'number')
      return json({non: 'panne'}, 502);
    await moi.effacer();
    return json({}, 200, biscuit('', 0));
  }
  const mail = String(q.mail || '')
    .trim()
    .toLowerCase();
  if (mail.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) return json({non: 'mail'}, 400);
  const lui = env.COMPTES.idFromName(mail),
    c = env.COMPTES.get(lui);
  if (quoi === 'code') return envoyer(c, mail);
  if (quoi !== 'entrer') return json({}, 404);
  if (!bon) return json({non: 'code'}, 400);
  const r = await verifier(env, c, mail, code);
  if (r instanceof Response) return r;
  const e = await c.entrer(mail, RESERVE.test(q.reserve) ? q.reserve : '', propre(q.nom));
  return json({compte: e.compte, neuf: e.neuf}, 200, biscuit(`${lui}.${e.jeton}`, AN));
}
