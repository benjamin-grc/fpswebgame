// Le serveur du jeu entre amis, chez Cloudflare. Le site lui-même reste servi en fichiers statiques ;
// seule l'adresse /salle/CODE arrive ici, et chaque code a sa propre salle (un « Durable Object »).
import {DurableObject} from 'cloudflare:workers';

const PLACES = 6, // joueurs par salle
  GARDE = 10 * 60e3, // une salle vide se rouvre pendant dix minutes : on peut recharger la page sans perdre ses amis
  MUET = 90e3, // sans nouvelles depuis ce temps, le joueur est parti sans prévenir
  DEBIT = 60; // messages acceptés par seconde et par joueur

export default {
  async fetch(req, env) {
    const u = new URL(req.url),
      m = /^\/salle\/([A-Z]{5})$/.exec(u.pathname);
    if (!m) return env.SITE.fetch(req);
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Cette adresse sert au jeu, pas au navigateur.', {status: 426});
    // seul le jeu ouvert sur ce site peut entrer
    let hote = '';
    try {
      hote = new URL(req.headers.get('Origin')).host;
    } catch {}
    if (hote !== u.host) return new Response('Refusé', {status: 403});
    return env.SALLES.get(env.SALLES.idFromName(m[1])).fetch(req);
  }
};

// un nom court, sans caractères invisibles ; le jeu l'affiche toujours comme du texte
const propre = n =>
  String(n || '')
    .replace(/[\p{C}\p{Z}]+/gu, ' ')
    .trim()
    .slice(0, 14)
    .trim() || 'Joueur';

// Messages, tous en listes JSON.
// du jeu : ["e", heure, x, y, z, regard, hauteur du regard, posture et gestes, arme, vitesse x, vitesse z] ; ["p", porte, ouverte] ; ["i", heure]
// vers le jeu : ["bienvenue", id, joueurs, portes] ; ["entre", id, nom] ; ["sort", id] ; ["non", raison] ; ["e", id, …] ; ["p", …] ; ["i", heure]
export class Salle extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.etats = new Map(); // id → dernier état connu, pour montrer tout de suite les autres à celui qui arrive
    this.portes = new Map(); // porte → ouverte ou fermée, si quelqu'un y a touché
    this.debits = new Map(); // connexion → [seconde en cours, messages reçus]
    this.vus = new Map(); // id → dernier message
    this.menage = 0;
    // connexion → fiche du joueur {id, nom, cle, version} ; après une mise en sommeil, on les relit sur les connexions
    this.fiches = new Map();
    for (const w of ctx.getWebSockets()) {
      const f = w.deserializeAttachment();
      if (f) this.fiches.set(w, f);
    }
  }
  async fetch(req) {
    const q = new URL(req.url).searchParams,
      cle = (q.get('cle') || '').slice(0, 40),
      version = (q.get('v') || '').slice(0, 12),
      mode = q.get('mode'),
      [client, ws] = Object.values(new WebSocketPair());
    // lu avant de compter les joueurs : rien ne doit attendre entre ce compte et l'entrée dans la salle
    const vue = (await this.ctx.storage.get('vue')) || 0;
    const la = [...this.fiches],
      ancien = la.find(([, f]) => cle && f.cle === cle),
      autres = la.filter(l => l !== ancien);
    const refus =
      mode === 'creer' && la.length
        ? 'prise'
        : mode === 'rejoindre' && !la.length && Date.now() - vue > GARDE
          ? 'inconnue'
          : autres.length >= PLACES
            ? 'pleine'
            : autres.some(([, f]) => f.version !== version)
              ? 'version'
              : '';
    if (refus) {
      ws.accept();
      ws.send(JSON.stringify(['non', refus]));
      ws.close(4000, refus);
      return new Response(null, {status: 101, webSocket: client});
    }
    if (!la.length) {
      // salle neuve, ou restée vide : on repart d'un village rangé
      this.etats.clear();
      this.portes.clear();
    }
    let id = 0,
      nom = propre(q.get('nom'));
    if (ancien) {
      // le même joueur, dont la connexion avait lâché : il reprend sa place sans que les autres le voient partir
      ({id, nom} = ancien[1]);
      this.fiches.delete(ancien[0]);
      try {
        ancien[0].close(4001, 'remplacé');
      } catch {}
    } else {
      while (autres.some(([, f]) => f.id === id)) id++;
      const base = nom;
      for (let k = 2; autres.some(([, f]) => f.nom === nom); k++) nom = `${base.slice(0, 12)} ${k}`;
      this.etats.delete(id);
    }
    this.ctx.acceptWebSocket(ws);
    const fiche = {id, nom, cle, version};
    ws.serializeAttachment(fiche);
    this.fiches.set(ws, fiche);
    this.vus.set(id, Date.now());
    ws.send(JSON.stringify(['bienvenue', id, autres.map(([, f]) => [f.id, f.nom, this.etats.get(f.id) || null]), [...this.portes]]));
    if (!ancien) this.dire(['entre', id, nom], id);
    this.ctx.waitUntil(this.ctx.storage.put('vue', Date.now()));
    return new Response(null, {status: 101, webSocket: client});
  }
  // à tout le monde, sauf à celui qui parle
  dire(m, sauf = -1) {
    const t = JSON.stringify(m);
    for (const [w, f] of this.fiches)
      if (f.id !== sauf)
        try {
          w.send(t);
        } catch {}
  }
  webSocketMessage(ws, t) {
    const f = this.fiches.get(ws),
      ici = Date.now();
    if (!f || typeof t !== 'string' || t.length > 200) return;
    const s = Math.floor(ici / 1000),
      d = this.debits.get(ws);
    if (!d || d[0] !== s) this.debits.set(ws, [s, 1]);
    else if (++d[1] > DEBIT) return;
    this.vus.set(f.id, ici);
    let m;
    try {
      m = JSON.parse(t);
    } catch {
      return;
    }
    if (!Array.isArray(m) || !m.slice(1).every(Number.isFinite)) return;
    if (m[0] === 'e' && m.length === 11) {
      this.etats.set(f.id, m.slice(1));
      this.dire(['e', f.id, ...m.slice(1)], f.id);
    } else if (m[0] === 'p' && m.length === 3 && Number.isInteger(m[1]) && m[1] >= 0 && m[1] < 500) {
      this.portes.set(m[1], m[2] ? 1 : 0);
      this.dire(['p', m[1], m[2] ? 1 : 0], f.id);
    } else if (m[0] === 'i' && m.length === 2) ws.send(t);
    if (ici - this.menage > 5000) {
      this.menage = ici;
      for (const [w, q] of this.fiches) {
        // après un réveil de la salle, on ne sait plus : le compte repart de maintenant
        if (!this.vus.has(q.id)) this.vus.set(q.id, ici);
        else if (ici - this.vus.get(q.id) > MUET) this.partir(w, 4002);
      }
    }
  }
  partir(ws, code) {
    const f = this.fiches.get(ws);
    this.debits.delete(ws);
    if (f) {
      this.fiches.delete(ws);
      this.etats.delete(f.id);
      this.vus.delete(f.id);
      this.dire(['sort', f.id]);
      this.ctx.waitUntil(this.ctx.storage.put('vue', Date.now()));
    }
    try {
      ws.close(code);
    } catch {}
  }
  webSocketClose(ws) {
    this.partir(ws, 1000);
  }
  webSocketError(ws) {
    this.partir(ws, 1011);
  }
}
