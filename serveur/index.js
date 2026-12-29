// Le serveur du jeu entre amis, chez Cloudflare. Le site lui-même reste servi en fichiers statiques ;
// arrivent ici les adresses /salle/CODE, une salle par code de partie, /reserve/CODE, la réserve d'un joueur (deux « Durable Objects »),
// et /compte/…, les comptes (compte.js).
import {DurableObject} from 'cloudflare:workers';
import {compte, nomEnPartie, propre} from './compte.js';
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
  SORTIES = 5, // points de sortie de l'extraction (795-extraction.js), dont deux ouverts à la fois
  OUVERTES = 4 * 60e3, // pendant ce temps, puis deux autres
  REPOUSSE = 4 * 60e3, // un objet du village revient après ce temps, si personne n'est tout près
  RESERVE = 400, // objets au plus dans une réserve
  ABRI = 1500; // on ne peut pas être touché juste après être revenu

export default {
  async fetch(req, env) {
    const u = new URL(req.url),
      m = /^\/salle\/([A-Z]{5})$/.exec(u.pathname),
      r = /^\/reserve\/([A-Z]{16})$/.exec(u.pathname),
      c = /^\/compte\/([a-z]+)$/.exec(u.pathname);
    if (!m && !r && !c) return env.SITE.fetch(req);
    if (m && req.headers.get('Upgrade') !== 'websocket')
      return new Response('Cette adresse sert au jeu, pas au navigateur.', {status: 426});
    // seul le jeu ouvert sur ce site peut entrer, ou toucher à une réserve
    let hote = '';
    try {
      hote = new URL(req.headers.get('Origin')).host;
    } catch {}
    if (hote !== u.host) return new Response('Refusé', {status: 403});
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

// La réserve d'un joueur : ce qu'il a sorti vivant du village, et sa carrière. Pas de compte : qui connaît le code de seize lettres y a accès.
// Toujours en POST, et la réponse est toujours {v : numéro de cet état, l : objets, j : jetons, x : expérience, md : médailles,
// c : avancée des missions, f : missions finies et payées, s : quelques totaux}.
// Un objet : ["w", arme, balles, rareté, accessoires...], ["a", arme, balles], ["x", accessoire], ou [sorte] pour le reste ; des noms, pas
// des numéros : une réserve doit survivre aux versions du jeu
//   {} : la lire
//   {efface : 1} : tout oublier de cette réserve ; la réponse est celle d'une réserve neuve
//   {op, plus : objets} : y ranger ce qu'on vient de sortir ; avec si : numéro d'une autre demande, seulement si celle-là a compté
//   {op, v, l : objets} : la remplacer, par ce qu'il en reste une fois équipé, ou après être passé chez le marchand ;
//     refusé (409) si elle a changé depuis l'état v
//   g, avec l'une ou l'autre ou tout seul : ce qu'on gagne ou dépense, {j : jetons, x : expérience, md : [médailles], c : {mission : avancée},
//   f : [missions payées], s : {totaux}} ; j peut être négatif ; une avancée de -1 remet la mission à zéro
// op : numéro tiré par le jeu. Une demande répétée, faute de réponse, ne compte qu'une fois : rien ne se perd et rien ne se dédouble
export class Reserve extends DurableObject {
  oublier() {
    return this.ctx.storage.deleteAll();
  }
  async fetch(req) {
    if (req.method !== 'POST') return json({}, 405);
    const t = await req.text();
    let q;
    try {
      q = t.length < 6e4 && JSON.parse(t);
    } catch {}
    const mot = v => typeof v === 'string' && /^[\w-]{1,12}$/.test(v),
      objets = l =>
        !l ||
        (Array.isArray(l) &&
          l.length <= RESERVE &&
          l.every(o => Array.isArray(o) && o.length && o.length < 12 && o.every(v => mot(v) || Number.isFinite(v)))),
      nombres = o =>
        !o || (typeof o === 'object' && Object.entries(o).length < 40 && Object.entries(o).every(([k, v]) => mot(k) && Number.isFinite(v))),
      mots = l => !l || (Array.isArray(l) && l.length < 40 && l.every(mot)),
      gains = g =>
        !g ||
        (typeof g === 'object' &&
          [g.j ?? 0, g.x ?? 0].every(Number.isFinite) &&
          Math.abs(g.j || 0) < 1e6 &&
          !(g.x < 0 || g.x > 1e5) &&
          mots(g.md) &&
          mots(g.f) &&
          nombres(g.c) &&
          nombres(g.s));
    if (!q || typeof q !== 'object' || ![q.plus, q.l].every(objets) || !gains(q.g)) return json({}, 400);
    if (q.efface) await this.oublier();
    // une première réserve n'est pas vide : de quoi tenter une vraie sortie
    const r = {l: DOTATION, v: 0, j: BOURSE, x: 0, md: [], c: {}, f: [], s: {}, ops: [], ...(await this.ctx.storage.get('r'))},
      rend = (n = 200) => json({...r, ops: undefined}, n);
    if (!q.plus && !q.l && !q.g) return rend();
    if (typeof q.op !== 'string' || !q.op || q.op.length > 40) return json({}, 400);
    if (r.ops.includes(q.op) || (q.si && !r.ops.includes(q.si))) return rend();
    if (q.l && q.v !== r.v) return rend(409);
    const g = q.g || {};
    // une mission ne se paie qu'une fois, et on ne dépense que ce qu'on a
    if (g.f && g.f.some(i => r.f.includes(i))) return rend();
    if (r.j + (g.j || 0) < 0) return rend(409);
    // pleine : les plus anciens objets laissent leur place
    r.l = (q.l || [...r.l, ...(q.plus || [])]).slice(-RESERVE);
    r.j = Math.round(r.j + (g.j || 0));
    r.x = Math.round(r.x + (g.x || 0));
    r.md = [...new Set([...r.md, ...(g.md || [])])];
    r.f = [...r.f, ...(g.f || [])];
    r.c = {...r.c};
    for (const k in g.c) r.c[k] = g.c[k] === -1 ? 0 : (r.c[k] || 0) + g.c[k];
    r.s = {...r.s, ...g.s};
    r.v++;
    r.ops = [...r.ops, q.op].slice(-20);
    await this.ctx.storage.put('r', r);
    return rend();
  }
}
const DOTATION = [['w', 'MR-7', 30, 0, 'rouge'], ['a', 'MR-7', 90], ['m'], ['m']],
  BOURSE = 100; // jetons de départ

// Messages, tous en listes JSON.
// du jeu :
//   ["e", heure, x, y, z, regard, hauteur du regard, posture et gestes, arme, vitesse x, vitesse z] : où j'en suis
//   ["t", arme, silencieux, x, y, z, dx, dy, dz] : je tire, d'ici, dans cette direction
//   ["h", cible, dégâts, tête, arme, distance] : ma balle a touché ; arme 99 : ma grenade ; ["a", dégâts, 1 si c'est ma grenade] : je me suis fait mal tout seul
//   ["g", sorte, x, y, z, vx, vy, vz] : je lance une grenade ; ["b", sorte, x, y, z] : elle éclate ici. Sortes : 0 explosive, 1 fumigène, 2 flash, 3 fusée éclairante
//   ["z", niveau] : mon niveau ; ["r"] : je reviens dans la partie ; ["c", objet, objet...] : j'ai cassé ça ; ["p", porte, ouverte] ; ["i", heure] : pour mesurer le trajet
//   à l'extraction : ["d", 1] : je suis sorti du village vivant ; ["d", 0] : je l'ai quitté après être tombé ; ["l", sortie] : je commence à partir par là
//   au butin : ["q", numéro] : je veux cet objet ; ["o", sorte, objet, balles, rareté, x, y, z, déjà servi, accessoires...] : je pose ça ; ["s", 0] : je me suis soigné ; ["s", 1] : j'ai mis une plaque
// vers le jeu :
//   ["bienvenue", id, joueurs, portes, casse, moi, partie, sol], chaque joueur : [id, nom, état, kills, morts, à terre, sorties, niveau] ; moi : [kills, morts, vie, à terre, armure, sorties, hors du village]
//     partie : [kills à atteindre, tour, fin, sorte, graine du butin, portes de sortie, nuit], sorte : 0 toutes les armes, 1 avec butin, 2 extraction ; portes de sortie : [l'une, l'autre, temps restant]
//     fin : 0, ou [id du gagnant, son nom, temps avant la suivante]
//     sol : [numéros déjà pris, objets posés], chaque objet posé : [numéro, ...comme dans "o"]
//   ["q", numéro, id] : ce joueur a l'objet (-1 : personne, il a disparu) ; ["o", numéro, id, ...] : il a posé celui-ci ; ["s", vie, armure] : où j'en suis après un soin
//   à l'extraction : ["d", id, vivant, sorties] : ce joueur n'est plus au village ; ["l", id, sortie] : il est en train de partir ; ["x", l'une, l'autre, temps] : les sorties changent
//     ["w", numéro] : cet objet du village est revenu ; ["u", graine] : plus personne au village, il est remis à neuf
//   ["nom", nom] : le nom demandé appartient à un compte, on joue sous celui-ci
//   ["z", id, niveau] : il a monté de niveau ; ["entre", id, nom] ; ["sort", id] ; ["non", raison] ; "e", "t", "g", "b", "c", "p", "r" d'un autre joueur, avec son id en premier (sauf "c" et "p")
//   ["v", id, vie, auteur, tête, arme, armure] : quelqu'un est touché ; ["m", id, auteur, tête, arme, distance, kills de l'auteur, morts de la victime]
//   ["f", id, nom, temps] : quelqu'un a gagné, la partie suivante commence dans ce temps ; ["n", tour, graine] : elle commence
export class Salle extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // les vérifications raccourcissent ces durées
    this.ouvertes = +env.OUVERTES || OUVERTES;
    this.repousse = +env.REPOUSSE || REPOUSSE;
    this.etats = new Map(); // id → dernier état connu, pour montrer tout de suite les autres à celui qui arrive
    this.portes = new Map(); // porte → ouverte ou fermée, si quelqu'un y a touché
    this.casse = new Set(); // objets détruits
    this.tour = 0; // numéro de la partie
    this.fin = null; // entre deux parties : {id, nom, a : heure de la suivante}
    this.butin = 0; // sorte de partie : 0 toutes les armes en main, 1 on fouille pour s'armer, 2 extraction
    this.nuit = 0; // 1 : la partie se joue au clair de lune
    this.sorties = [0, 2]; // celles qui sont ouvertes
    this.jusque = 0; // et jusqu'à quand
    this.graine = hasard(); // d'où chaque jeu tire le butin du village, le même pour tous
    this.pris = new Map(); // objets du départ déjà ramassés → [quand, x, z]
    this.poses = new Map(); // objets posés par les joueurs, du plus ancien au plus récent
    this.num = NEUFS;
    this.debits = new Map(); // connexion → [seconde en cours, messages reçus]
    this.vus = new Map(); // id → dernier message
    this.menage = 0;
    // connexion → fiche du joueur {id, nom, cle, version, vie, coup : heure du dernier, abri : intouchable jusque-là, mort : heure ou 0, ar : armure, k, d, s : sorties, niv : niveau, dehors : pas au village} ; après une mise en sommeil, on les relit sur les connexions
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
    const garde = await this.ctx.storage.get(['vue', 'butin', 'nuit']),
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
      this.butin = mode === 'creer' ? Math.max(0, ['0', '1', '2'].indexOf(q.get('butin'))) : +garde.get('butin') || 0;
      this.nuit = +(mode === 'creer' ? q.get('nuit') === '1' : !!garde.get('nuit'));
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
        s: 0,
        niv: 0,
        dehors: this.butin === 2 ? 1 : 0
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
        autres.map(([, f]) => [f.id, f.nom, this.etats.get(f.id) || null, f.k, f.d, f.mort ? 1 : 0, f.s, f.niv]),
        [...this.portes],
        [...this.casse],
        [fiche.k, fiche.d, vieDe(fiche, this.butin), fiche.mort ? 1 : 0, fiche.ar, fiche.s, fiche.dehors ? 1 : 0],
        [
          VICTOIRE,
          this.tour,
          this.fin ? [this.fin.id, this.fin.nom, Math.max(0, this.fin.a - Date.now())] : 0,
          this.butin,
          this.graine,
          this.portesDeSortie(),
          this.nuit
        ],
        [[...this.pris.keys()], [...this.poses].map(([n, o]) => [n, ...o])]
      ])
    );
    // le nom demandé est à quelqu'un d'autre : on dit sous lequel on joue
    if (q.get('change') === '1') ws.send(JSON.stringify(['nom', nom]));
    if (!ancien) this.dire(['entre', id, nom], id);
    this.ctx.waitUntil(this.ctx.storage.put({vue: Date.now(), butin: this.butin, nuit: this.nuit}));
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
      f.mort = f.ar = f.dehors = 0;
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
    else if (quoi === 'z' && a.length === 1 && numero(a[0], 100)) {
      if (f.niv === a[0]) return;
      f.niv = a[0];
      ws.serializeAttachment(f);
      this.dire(['z', f.id, f.niv], f.id);
    } else if (this.butin) this.objets(ws, f, quoi, a);
    if (ici - this.menage > 5000) {
      this.menage = ici;
      if (this.butin === 2) this.entretenir(ici);
      for (const [w, q] of this.fiches) {
        // après un réveil de la salle, on ne sait plus : le compte repart de maintenant
        if (!this.vus.has(q.id)) this.vus.set(q.id, ici);
        else if (ici - this.vus.get(q.id) > MUET) this.partir(w, 4002);
      }
    }
  }
  /* ---- extraction ---- */
  portesDeSortie() {
    if (this.butin !== 2) return 0;
    if (Date.now() > this.jusque) {
      // deux autres : jamais les mêmes que les précédentes
      const l = Array.from({length: SORTIES}, (_, i) => i).filter(i => !this.sorties.includes(i)),
        un = l.splice(Math.floor(Math.random() * l.length), 1)[0];
      this.sorties = [un, l[Math.floor(Math.random() * l.length)]];
      this.jusque = Date.now() + this.ouvertes;
    }
    return [...this.sorties, this.jusque - Date.now()];
  }
  // les sorties tournent, et le village se regarnit petit à petit, loin des yeux
  entretenir(ici) {
    if (ici > this.jusque) this.dire(['x', ...this.portesDeSortie()]);
    let n = 0;
    for (const [i, [quand, x, z]] of this.pris) {
      if (n > 3) break;
      if (ici - quand < this.repousse || [...this.etats.values()].some(e => Math.hypot(e[1] - x, e[3] - z) < 30)) continue;
      this.pris.delete(i);
      this.dire(['w', i]);
      n++;
    }
  }
  // il n'est plus au village ; quand il n'y reste personne, tout est remis à neuf
  quitter(f, vivant) {
    if (f.dehors) return;
    f.dehors = 1;
    f.mort = 0;
    if (vivant) f.s++;
    this.etats.delete(f.id);
    this.dire(['d', f.id, vivant ? 1 : 0, f.s]);
    this.renouveler();
  }
  renouveler() {
    if (this.butin !== 2 || [...this.fiches.values()].some(f => !f.dehors)) return;
    this.portes.clear();
    this.casse.clear();
    this.ramener();
    this.dire(['u', this.graine]);
  }
  // le premier qui demande un objet l'a, les autres le voient partir
  objets(ws, f, quoi, a) {
    if (quoi === 'q' && a.length === 1 && Number.isInteger(a[0]) && a[0] >= 0 && !f.mort) {
      const [n] = a;
      if (n < NEUFS ? this.pris.has(n) : !this.poses.delete(n)) return;
      if (n < NEUFS) {
        // il l'avait à portée de main : on retient où
        const e = this.etats.get(f.id) || [];
        this.pris.set(n, [Date.now(), e[1] || 0, e[3] || 0]);
      }
      this.dire(['q', n, f.id]);
    } else if (quoi === 'o' && a.length >= 8 && a.length <= 16) {
      if (this.poses.size >= SOL) {
        const [n] = this.poses.keys();
        this.poses.delete(n);
        this.dire(['q', n, -1]);
      }
      this.poses.set(this.num, a);
      this.dire(['o', this.num++, f.id, ...a]);
    } else if (quoi === 's' && a.length === 1 && !f.mort) {
      if (a[0]) f.ar = Math.min(100, f.ar + 50);
      else f.vie = Math.min(100, f.vie + 50);
      ws.send(JSON.stringify(['s', f.vie, f.ar]));
    } else if (this.butin === 2 && quoi === 'd' && a.length === 1) {
      this.quitter(f, a[0] && !f.mort);
      ws.serializeAttachment(f);
    } else if (this.butin === 2 && quoi === 'l' && a.length === 1 && this.sorties.includes(a[0]) && !f.mort && !f.dehors) {
      // la cloche sonne pour tous, pas plus d'une fois toutes les cinq secondes
      if (Date.now() - (f.cloche || 0) < 5000) return;
      f.cloche = Date.now();
      this.dire(['l', f.id, a[0]], f.id);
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
    if (v.mort || v.dehors || ici < v.abri) return;
    // l'armure prend les deux tiers du coup, tant qu'il en reste
    const pare = Math.min(v.ar, degats * 0.65);
    v.ar -= pare;
    v.vie = vieDe(v, this.butin) - degats + pare;
    v.coup = ici;
    if (v.vie > 0) {
      this.dire(['v', v.id, Math.round(v.vie * 10) / 10, auteur.id, tete, arme, Math.round(v.ar * 10) / 10]);
      return;
    }
    v.vie = 0;
    v.mort = ici;
    v.d++;
    if (auteur !== v) auteur.k++;
    this.dire(['m', v.id, auteur.id, tete, arme, dist, auteur.k, v.d]);
    for (const [w, q] of this.fiches) if (q === v || q === auteur) w.serializeAttachment(q);
    if (this.butin !== 2 && auteur.k >= VICTOIRE) {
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
      this.renouveler();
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
