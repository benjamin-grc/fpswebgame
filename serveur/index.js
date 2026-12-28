// Le serveur du jeu entre amis, chez Cloudflare. Le site lui-même reste servi en fichiers statiques ;
// seule l'adresse /salle/CODE arrive ici, et chaque code a sa propre salle (un « Durable Object »).
import {DurableObject} from 'cloudflare:workers';

const PLACES = 6, // joueurs par salle
  GARDE = 10 * 60e3, // une salle vide se rouvre pendant dix minutes : on peut recharger la page sans perdre ses amis
  MUET = 90e3, // sans nouvelles depuis ce temps, le joueur est parti sans prévenir
  DEBIT = 120, // messages acceptés par seconde et par joueur
  REPIT = 5000, // sans être touché pendant ce temps, on récupère
  REPRISE = 22, // points de vie rendus par seconde
  VICTOIRE = 15, // kills à atteindre pour gagner
  PAUSE = 10e3, // entre deux parties, le temps de lire les scores
  GRENADE = 99, // à la place de l'arme, quand c'est une grenade qui a touché
  ABRI = 1500; // on ne peut pas être touché juste après être revenu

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

// la vie remonte toute seule quand on est resté un moment sans être touché ; le jeu fait le même calcul de son côté
const vieDe = f => Math.min(100, f.vie + (Math.max(0, Date.now() - f.coup - REPIT) / 1000) * REPRISE);

// Messages, tous en listes JSON.
// du jeu :
//   ["e", heure, x, y, z, regard, hauteur du regard, posture et gestes, arme, vitesse x, vitesse z] : où j'en suis
//   ["t", arme, silencieux, x, y, z, dx, dy, dz] : je tire, d'ici, dans cette direction
//   ["h", cible, dégâts, tête, arme, distance] : ma balle a touché ; arme 99 : ma grenade ; ["a", dégâts, 1 si c'est ma grenade] : je me suis fait mal tout seul
//   ["g", sorte, x, y, z, vx, vy, vz] : je lance une grenade ; ["b", sorte, x, y, z] : elle éclate ici. Sortes : 0 explosive, 1 fumigène, 2 flash
//   ["r"] : je reviens dans la partie ; ["c", objet, objet...] : j'ai cassé ça ; ["p", porte, ouverte] ; ["i", heure] : pour mesurer le trajet
// vers le jeu :
//   ["bienvenue", id, joueurs, portes, casse, moi, partie], chaque joueur : [id, nom, état, kills, morts, à terre] ; moi : [kills, morts, vie, à terre]
//     partie : [kills à atteindre, tour, fin], fin : 0, ou [id du gagnant, son nom, temps avant la suivante]
//   ["entre", id, nom] ; ["sort", id] ; ["non", raison] ; "e", "t", "g", "b", "c", "p", "r" d'un autre joueur, avec son id en premier (sauf "c" et "p")
//   ["v", id, vie, auteur, tête, arme] : quelqu'un est touché ; ["m", id, auteur, tête, arme, distance, kills de l'auteur, morts de la victime]
//   ["f", id, nom, temps] : quelqu'un a gagné, la partie suivante commence dans ce temps ; ["n", tour] : elle commence
export class Salle extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.etats = new Map(); // id → dernier état connu, pour montrer tout de suite les autres à celui qui arrive
    this.portes = new Map(); // porte → ouverte ou fermée, si quelqu'un y a touché
    this.casse = new Set(); // objets détruits
    this.tour = 0; // numéro de la partie
    this.fin = null; // entre deux parties : {id, nom, a : heure de la suivante}
    this.debits = new Map(); // connexion → [seconde en cours, messages reçus]
    this.vus = new Map(); // id → dernier message
    this.menage = 0;
    // connexion → fiche du joueur {id, nom, cle, version, vie, coup : heure du dernier, abri : intouchable jusque-là, mort : heure ou 0, k, d} ; après une mise en sommeil, on les relit sur les connexions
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
      this.casse.clear();
      this.fin = null;
    }
    let id = 0,
      nom = propre(q.get('nom')),
      fiche;
    if (ancien) {
      // le même joueur, dont la connexion avait lâché : il reprend sa place, sa vie et son score sans que les autres le voient partir
      fiche = ancien[1];
      ({id, nom} = fiche);
      this.fiches.delete(ancien[0]);
      try {
        ancien[0].close(4001, 'remplacé');
      } catch {}
    } else {
      while (autres.some(([, f]) => f.id === id)) id++;
      const base = nom;
      for (let k = 2; autres.some(([, f]) => f.nom === nom); k++) nom = `${base.slice(0, 12)} ${k}`;
      this.etats.delete(id);
      fiche = {id, nom, cle, version, vie: 100, coup: 0, abri: 0, mort: 0, k: 0, d: 0};
    }
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment(fiche);
    this.fiches.set(ws, fiche);
    this.vus.set(id, Date.now());
    ws.send(
      JSON.stringify([
        'bienvenue',
        id,
        autres.map(([, f]) => [f.id, f.nom, this.etats.get(f.id) || null, f.k, f.d, f.mort ? 1 : 0]),
        [...this.portes],
        [...this.casse],
        [fiche.k, fiche.d, vieDe(fiche), fiche.mort ? 1 : 0],
        [VICTOIRE, this.tour, this.fin ? [this.fin.id, this.fin.nom, Math.max(0, this.fin.a - Date.now())] : 0]
      ])
    );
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
    if (!f || typeof t !== 'string' || t.length > 400) return;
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
    const [quoi, ...a] = m,
      numero = (n, max) => Number.isInteger(n) && n >= 0 && n < max;
    if (quoi === 'e' && a.length === 10) {
      this.etats.set(f.id, a);
      this.dire(['e', f.id, ...a], f.id);
    } else if (quoi === 't' && a.length === 8) {
      if (!f.mort) this.dire(['t', f.id, ...a], f.id);
    } else if (quoi === 'h' && a.length === 5) {
      const [cible, degats, tete, arme, dist] = a;
      // une balle partie juste avant de tomber compte encore, et une grenade éclate après son lanceur
      if (cible !== f.id && (!f.mort || ici - f.mort < (arme === GRENADE ? 4000 : 1000)))
        this.toucher(cible, degats, f, tete ? 1 : 0, arme, dist);
    } else if (quoi === 'a' && a.length === 2) this.toucher(f.id, a[0], f, 0, a[1] ? GRENADE : -1, 0);
    else if (quoi === 'g' && a.length === 7 && numero(a[0], 3)) {
      if (!f.mort || ici - f.mort < 1000) this.dire(['g', f.id, ...a], f.id);
    } else if (quoi === 'b' && a.length === 4 && numero(a[0], 3)) this.dire(['b', f.id, ...a], f.id);
    else if (quoi === 'r' && !a.length) {
      f.vie = 100;
      f.mort = 0;
      f.abri = ici + ABRI;
      this.dire(['r', f.id], f.id);
    } else if (quoi === 'c' && a.every(n => numero(n, 1e5)) && this.casse.size < 5000) {
      const neufs = [...new Set(a)].filter(n => !this.casse.has(n));
      if (neufs.length) this.dire(['c', ...neufs], f.id);
      for (const n of neufs) this.casse.add(n);
    } else if (quoi === 'p' && a.length === 2 && numero(a[0], 500)) {
      this.portes.set(a[0], a[1] ? 1 : 0);
      this.dire(['p', a[0], a[1] ? 1 : 0], f.id);
    } else if (quoi === 'i' && a.length === 1) ws.send(t);
    if (ici - this.menage > 5000) {
      this.menage = ici;
      for (const [w, q] of this.fiches) {
        // après un réveil de la salle, on ne sait plus : le compte repart de maintenant
        if (!this.vus.has(q.id)) this.vus.set(q.id, ici);
        else if (ici - this.vus.get(q.id) > MUET) this.partir(w, 4002);
      }
    }
  }
  // le serveur seul retire de la vie : deux tireurs ne peuvent pas compter la même victime
  toucher(cible, degats, auteur, tete, arme, dist) {
    const ici = Date.now(),
      l = [...this.fiches].find(([, q]) => q.id === cible);
    if (!l || this.fin || !(degats > 0) || degats > 600) return;
    const v = l[1];
    if (v.mort || ici < v.abri) return;
    v.vie = vieDe(v) - degats;
    v.coup = ici;
    if (v.vie > 0) {
      this.dire(['v', v.id, Math.round(v.vie * 10) / 10, auteur.id, tete, arme]);
      return;
    }
    v.vie = 0;
    v.mort = ici;
    v.d++;
    if (auteur !== v) auteur.k++;
    this.dire(['m', v.id, auteur.id, tete, arme, dist, auteur.k, v.d]);
    for (const [w, q] of this.fiches) if (q === v || q === auteur) w.serializeAttachment(q);
    if (auteur.k >= VICTOIRE) {
      this.fin = {id: auteur.id, nom: auteur.nom, a: ici + PAUSE};
      this.dire(['f', auteur.id, auteur.nom, PAUSE]);
      setTimeout(() => this.relancer(), PAUSE);
    }
  }
  // tout le monde repart de zéro, dans un village rangé
  relancer() {
    if (!this.fin) return;
    this.fin = null;
    this.tour++;
    this.portes.clear();
    this.casse.clear();
    for (const [w, f] of this.fiches) {
      Object.assign(f, {vie: 100, coup: 0, mort: 0, abri: Date.now() + ABRI, k: 0, d: 0});
      w.serializeAttachment(f);
    }
    this.dire(['n', this.tour]);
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
