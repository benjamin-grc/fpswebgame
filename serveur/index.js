// Le serveur du jeu entre amis, chez Cloudflare. Le site lui-même reste servi en fichiers statiques ;
// arrivent ici les adresses /salle/CODE, une salle par code de partie, /reserve/CODE, le niveau d'un joueur (deux « Durable Objects »),
// /compte/…, les comptes (compte.js), et /compteur, le nombre de visites (compteur.js).
import {DurableObject} from 'cloudflare:workers';
import {compte, nomEnPartie, propre} from './compte.js';
import {compteur} from './compteur.js';
import {reunir} from './collection.js';
export {Compte, Nom} from './compte.js';

const PLACES = 6, // joueurs par salle
  GARDE = 10 * 60e3, // une salle vide se rouvre pendant dix minutes : on peut recharger la page sans perdre ses amis
  MUET = 90e3, // sans nouvelles depuis ce temps, le joueur est parti sans prévenir
  DEBIT = 120, // messages acceptés par seconde et par joueur
  REPIT = 5000, // sans être touché pendant ce temps, on récupère
  REPRISE = 22, // points de vie rendus par seconde
  VICTOIRE = 15, // kills à atteindre pour gagner
  PAUSE = 10e3, // entre deux parties, le temps de lire les scores
  GRENADE = 99, // à la place de l'arme, quand c'est une grenade qui a touché
  NEUFS = 10000, // numéros des objets posés par les joueurs ; en dessous, ceux que le village avait au départ
  SOL = 300, // objets posés gardés au sol ; au-delà, le plus ancien disparaît
  ABRI = 1500; // on ne peut pas être touché juste après être revenu

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url),
      m = /^\/salle\/([A-Z]{5})$/.exec(u.pathname),
      r = /^\/reserve\/([A-Z]{16})$/.exec(u.pathname),
      c = /^\/compte\/([a-z]+)$/.exec(u.pathname),
      n = u.pathname === '/compteur';
    if (!m && !r && !c && !n) return env.SITE.fetch(req);
    if (m && req.headers.get('Upgrade') !== 'websocket')
      return new Response('Cette adresse sert au jeu, pas au navigateur.', {status: 426});
    // seul le jeu ouvert sur ce site peut entrer, ou toucher au niveau de quelqu'un
    let hote = '';
    try {
      hote = new URL(req.headers.get('Origin')).host;
    } catch {}
    if (hote !== u.host) return new Response('Refusé', {status: 403});
    if (n) return compteur(req, env, ctx);
    if (c) return compte(req, env, c[1]);
    if (r) return env.RESERVES.get(env.RESERVES.idFromName(r[1])).fetch(req);
    const [nom, change] = await nomEnPartie(req, env, u.searchParams.get('nom'));
    u.searchParams.set('nom', nom);
    u.searchParams.set('change', change ? 1 : 0);
    return env.SALLES.get(env.SALLES.idFromName(m[1])).fetch(new Request(u, req));
  }
};

// la vie remonte toute seule quand on est resté un moment sans être touché, sauf au butin, où il faut se soigner ; le jeu fait le même calcul de son côté
const vieDe = (f, butin) => (butin ? f.vie : Math.min(100, f.vie + (Math.max(0, Date.now() - f.coup - REPIT) / 1000) * REPRISE)),
  hasard = () => 1 + Math.floor(Math.random() * 2e9),
  json = (o, status = 200) =>
    new Response(JSON.stringify(o), {status, headers: {'content-type': 'application/json', 'cache-control': 'no-store'}});

// Ce qu'on garde d'un joueur d'une partie à l'autre : son expérience, ses skins et ses caisses. Pas besoin de compte : qui connaît le code de seize lettres y a accès.
// (Ces objets s'appellent « Reserve » depuis l'ancien mode Extraction. Ce que les joueurs y avaient rangé est toujours là, sans servir.)
// Toujours en POST, et la réponse est toujours {v : numéro de cet état, x : expérience, g : collection, s'il y en a une}.
//   {} : la lire
//   {efface : 1} : tout oublier
//   {op, x} : ce qu'on vient de gagner ; op : numéro tiré par le jeu. Une demande répétée, faute de réponse, ne compte qu'une fois
//   {g} : ma collection (collection.js) ; on la réunit à celle d'ici
export class Reserve extends DurableObject {
  oublier() {
    return this.ctx.storage.deleteAll();
  }
  async fetch(req) {
    if (req.method !== 'POST') return json({}, 405);
    let q;
    try {
      const t = await req.text();
      q = t.length < 40000 && JSON.parse(t);
    } catch {}
    if (!q || typeof q !== 'object') return json({}, 400);
    if (q.efface) await this.oublier();
    const r = {v: 0, x: 0, ops: [], ...(await this.ctx.storage.get('r'))},
      rend = () => json({v: r.v, x: r.x, ...(r.g && {g: r.g})});
    if (q.g && typeof q.g === 'object') {
      const g = reunir(r.g, q.g);
      if (JSON.stringify(g) !== JSON.stringify(r.g)) {
        r.g = g;
        await this.ctx.storage.put('r', r);
      }
    }
    if (q.x === undefined) return rend();
    if (!Number.isFinite(q.x) || q.x < 0 || q.x > 1e4 || typeof q.op !== 'string' || !q.op || q.op.length > 40) return json({}, 400);
    if (r.ops.includes(q.op)) return rend();
    r.x = Math.round(r.x + q.x);
    r.v++;
    r.ops = [...r.ops, q.op].slice(-20);
    await this.ctx.storage.put('r', r);
    return rend();
  }
}

// Messages, tous en listes JSON.
// du jeu :
//   ["e", heure, x, y, z, regard, hauteur du regard, posture et gestes, arme, vitesse x, vitesse z] : où j'en suis
//   ["t", arme, silencieux, x, y, z, dx, dy, dz] : je tire, d'ici, dans cette direction
//   ["h", cible, dégâts, tête, arme, distance] : ma balle a touché ; arme 99 : ma grenade ; ["a", dégâts, 1 si c'est ma grenade] : je me suis fait mal tout seul
//   ["g", sorte, x, y, z, vx, vy, vz] : je lance une grenade ; ["b", sorte, x, y, z] : elle éclate ici. Sortes : 0 explosive, 1 fumigène, 2 flash, 3 fusée éclairante
//   ["z", niveau] : mon niveau ; ["r"] : je reviens dans la partie ; ["c", objet, objet...] : j'ai cassé ça ; ["p", porte, ouverte] ; ["i", heure] : pour mesurer le trajet
//   au butin : ["q", numéro] : je veux cet objet ; ["o", sorte, objet, balles, rareté, x, y, z, déjà servi, accessoires...] : je pose ça ; ["s", 0] : je me suis soigné
//   ["s", 1] : j'ai mis une plaque de blindage
//   ["k", arme, motif, arme, motif...] : les skins de mes armes, toutes celles qui en portent un
// vers le jeu :
//   ["bienvenue", id, joueurs, portes, casse, moi, partie, sol], chaque joueur : [id, nom, état, kills, morts, à terre, niveau, skins] ; moi : [kills, morts, vie, à terre, armure]
//     partie : [kills à atteindre, tour, fin, sorte, graine du butin, nuit, ville], sorte : 0 toutes les armes, 1 avec butin
//     fin : 0, ou [id du gagnant, son nom, temps avant la suivante]
//     sol : [numéros déjà pris, objets posés], chaque objet posé : [numéro, ...comme dans "o"]
//   ["q", numéro, id] : ce joueur a l'objet (-1 : personne, il a disparu) ; ["o", numéro, id, ...] : il a posé celui-ci ; ["s", vie, armure] : où j'en suis après un soin
//   ["nom", nom] : le nom demandé appartient à un compte, on joue sous celui-ci
//   ["k", id, arme, motif...] : ses skins ; ["z", id, niveau] : il a monté de niveau ; ["entre", id, nom] ; ["sort", id] ; ["non", raison] ; "e", "t", "g", "b", "c", "p", "r" d'un autre joueur, avec son id en premier (sauf "c" et "p")
//   ["v", id, vie, auteur, tête, arme, armure] : quelqu'un est touché ; ["m", id, auteur, tête, arme, distance, kills de l'auteur, morts de la victime]
//   ["f", id, nom, temps] : quelqu'un a gagné, la partie suivante commence dans ce temps ; ["n", tour, graine] : elle commence
export class Salle extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.etats = new Map(); // id → dernier état connu, pour montrer tout de suite les autres à celui qui arrive
    this.portes = new Map(); // porte → ouverte ou fermée, si quelqu'un y a touché
    this.casse = new Set(); // objets détruits
    this.tour = 0; // numéro de la partie
    this.fin = null; // entre deux parties : {id, nom, a : heure de la suivante}
    this.butin = 0; // sorte de partie : 0 toutes les armes en main, 1 on fouille pour s'armer
    this.nuit = 0; // 1 : la partie se joue au clair de lune
    this.ville = 0; // où elle se joue : 0 au village, 1 en ville, 2 à la station de ski
    this.graine = hasard(); // d'où chaque jeu tire le butin du village, le même pour tous
    this.pris = new Set(); // objets du départ déjà ramassés
    this.poses = new Map(); // objets posés par les joueurs, du plus ancien au plus récent
    this.num = NEUFS;
    this.debits = new Map(); // connexion → [seconde en cours, messages reçus]
    this.vus = new Map(); // id → dernier message
    this.menage = 0;
    // connexion → fiche du joueur {id, nom, cle, version, vie, coup : heure du dernier, abri : intouchable jusque-là, mort : heure ou 0, ar : armure, k, d, niv : niveau} ; après une mise en sommeil, on les relit sur les connexions
    this.fiches = new Map();
    for (const w of ctx.getWebSockets()) {
      const f = w.deserializeAttachment();
      if (f) this.fiches.set(w, f);
    }
    // des joueurs sont déjà là : Cloudflare avait endormi la salle faute de messages. On reprend la partie où elle en était
    if (this.fiches.size) ctx.blockConcurrencyWhile(async () => this.reprendre(await ctx.storage.get('monde')));
  }
  // la partie en cours, gardée un moment après chaque changement. Tant que ce rappel attend, la salle ne peut pas être endormie
  garder() {
    this.rappel ||= setTimeout(() => {
      this.rappel = 0;
      // sans cette option, tous les messages aux joueurs attendraient que l'écriture soit finie : la partie aurait un hoquet
      this.ctx.waitUntil(this.ctx.storage.put('monde', this.monde(), {allowUnconfirmed: true}));
    }, 15e3);
  }
  monde() {
    const {butin, nuit, ville, graine, tour, num} = this;
    return {
      ...{butin, nuit, ville, graine, tour, num},
      portes: [...this.portes],
      casse: [...this.casse],
      pris: [...this.pris],
      poses: [...this.poses]
    };
  }
  reprendre(m) {
    if (!m) return;
    const {portes, casse, pris, poses, ...o} = m;
    Object.assign(this, o, {portes: new Map(portes), casse: new Set(casse), pris: new Set(pris), poses: new Map(poses)});
  }
  async fetch(req) {
    const q = new URL(req.url).searchParams,
      cle = (q.get('cle') || '').slice(0, 40),
      version = (q.get('v') || '').slice(0, 12),
      mode = q.get('mode'),
      [client, ws] = Object.values(new WebSocketPair());
    // lu avant de compter les joueurs : rien ne doit attendre entre ce compte et l'entrée dans la salle
    const garde = await this.ctx.storage.get(['vue', 'butin', 'nuit', 'ville']),
      vue = garde.get('vue') || 0;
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
      this.butin = mode === 'creer' ? +(q.get('butin') === '1') : +!!garde.get('butin');
      this.nuit = +(mode === 'creer' ? q.get('nuit') === '1' : !!garde.get('nuit'));
      this.ville = Math.max(0, ['0', '1', '2'].indexOf(String(mode === 'creer' ? q.get('ville') : +garde.get('ville'))));
      this.ramener();
    }
    let id = 0,
      nom = propre(q.get('nom')) || 'Joueur', // le jeu l'affiche toujours comme du texte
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
      fiche = {
        id,
        nom,
        cle,
        version,
        vie: 100,
        coup: 0,
        abri: 0,
        mort: 0,
        ar: 0,
        k: 0,
        d: 0,
        niv: 0
      };
    }
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment(fiche);
    this.fiches.set(ws, fiche);
    this.vus.set(id, Date.now());
    ws.send(
      JSON.stringify([
        'bienvenue',
        id,
        autres.map(([, f]) => [f.id, f.nom, this.etats.get(f.id) || null, f.k, f.d, f.mort ? 1 : 0, f.niv, f.hab || []]),
        [...this.portes],
        [...this.casse],
        [fiche.k, fiche.d, vieDe(fiche, this.butin), fiche.mort ? 1 : 0, fiche.ar],
        [
          VICTOIRE,
          this.tour,
          this.fin ? [this.fin.id, this.fin.nom, Math.max(0, this.fin.a - Date.now())] : 0,
          this.butin,
          this.graine,
          this.nuit,
          this.ville
        ],
        [[...this.pris], [...this.poses].map(([n, o]) => [n, ...o])]
      ])
    );
    // le nom demandé est à quelqu'un d'autre : on dit sous lequel on joue
    if (q.get('change') === '1') ws.send(JSON.stringify(['nom', nom]));
    if (!ancien) this.dire(['entre', id, nom], id);
    this.ctx.waitUntil(
      this.ctx.storage.put({
        vue: Date.now(),
        butin: this.butin,
        nuit: this.nuit,
        ville: this.ville,
        ...(!la.length && {monde: this.monde()})
      })
    );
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
    else if (quoi === 'g' && a.length === 7 && numero(a[0], 4)) {
      if (!f.mort || ici - f.mort < 1000) this.dire(['g', f.id, ...a], f.id);
    } else if (quoi === 'b' && a.length === 4 && numero(a[0], 4)) this.dire(['b', f.id, ...a], f.id);
    else if (quoi === 'r' && !a.length) {
      f.vie = 100;
      f.mort = f.ar = 0;
      f.abri = ici + ABRI;
      ws.serializeAttachment(f);
      this.dire(['r', f.id], f.id);
    } else if (quoi === 'c' && a.every(n => numero(n, 1e5)) && this.casse.size < 5000) {
      const neufs = [...new Set(a)].filter(n => !this.casse.has(n));
      if (neufs.length) this.dire(['c', ...neufs], f.id);
      for (const n of neufs) this.casse.add(n);
      this.garder();
    } else if (quoi === 'p' && a.length === 2 && numero(a[0], 500)) {
      this.portes.set(a[0], a[1] ? 1 : 0);
      this.dire(['p', a[0], a[1] ? 1 : 0], f.id);
      this.garder();
    } else if (quoi === 'i' && a.length === 1) ws.send(t);
    else if (quoi === 'z' && a.length === 1 && numero(a[0], 100)) {
      if (f.niv === a[0]) return;
      f.niv = a[0];
      ws.serializeAttachment(f);
      this.dire(['z', f.id, f.niv], f.id);
    } else if (quoi === 'k' && a.length <= 60 && !(a.length % 2) && a.every(n => numero(n, 200))) {
      f.hab = a;
      ws.serializeAttachment(f);
      this.dire(['k', f.id, ...a], f.id);
    } else if (quoi === 's' && a.length === 1 && !f.mort) {
      if (a[0]) f.ar = Math.min(100, f.ar + 50);
      else if (this.butin) f.vie = Math.min(100, f.vie + 50);
      ws.serializeAttachment(f);
      ws.send(JSON.stringify(['s', vieDe(f, this.butin), f.ar]));
    } else if (this.butin) this.objets(f, quoi, a);
    if (ici - this.menage > 5000) {
      this.menage = ici;
      for (const [w, q] of this.fiches) {
        // après un réveil de la salle, on ne sait plus : le compte repart de maintenant
        if (!this.vus.has(q.id)) this.vus.set(q.id, ici);
        else if (ici - this.vus.get(q.id) > MUET) this.partir(w, 4002);
      }
    }
  }
  // le premier qui demande un objet l'a, les autres le voient partir
  objets(f, quoi, a) {
    if (quoi === 'q' && a.length === 1 && Number.isInteger(a[0]) && a[0] >= 0 && !f.mort) {
      const [n] = a;
      if (n < NEUFS ? this.pris.has(n) : !this.poses.delete(n)) return;
      if (n < NEUFS) this.pris.add(n);
      this.dire(['q', n, f.id]);
      this.garder();
    } else if (quoi === 'o' && a.length >= 8 && a.length <= 16) {
      if (this.poses.size >= SOL) {
        const [n] = this.poses.keys();
        this.poses.delete(n);
        this.dire(['q', n, -1]);
      }
      this.poses.set(this.num, a);
      this.dire(['o', this.num++, f.id, ...a]);
      this.garder();
    }
  }
  // un village où personne n'a encore rien pris
  ramener() {
    this.graine = hasard();
    this.pris.clear();
    this.poses.clear();
    this.num = NEUFS;
  }
  // le serveur seul retire de la vie : deux tireurs ne peuvent pas compter la même victime
  toucher(cible, degats, auteur, tete, arme, dist) {
    const ici = Date.now(),
      l = [...this.fiches].find(([, q]) => q.id === cible);
    if (!l || this.fin || !(degats > 0) || degats > 600) return;
    const v = l[1];
    if (v.mort || ici < v.abri) return;
    // l'armure prend les deux tiers du coup, tant qu'il en reste
    const pare = Math.min(v.ar, degats * 0.65);
    v.ar -= pare;
    v.vie = vieDe(v, this.butin) - degats + pare;
    v.coup = ici;
    if (v.vie > 0) {
      l[0].serializeAttachment(v);
      this.dire(['v', v.id, Math.round(v.vie * 10) / 10, auteur.id, tete, arme, Math.round(v.ar * 10) / 10]);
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
    this.ramener();
    this.garder();
    for (const [w, f] of this.fiches) {
      Object.assign(f, {vie: 100, coup: 0, mort: 0, abri: Date.now() + ABRI, ar: 0, k: 0, d: 0});
      w.serializeAttachment(f);
    }
    this.dire(['n', this.tour, this.graine]);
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
