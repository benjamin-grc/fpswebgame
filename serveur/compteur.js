// Combien de monde, sans savoir qui : à chaque passage, un total du jour augmente de un chez Supabase (outils/supabase.sql), et c'est tout.
// Ni adresse IP, ni identifiant. Le jeu (src/js/798-compteur.js) ne prévient qu'une fois par jour et par navigateur.
import {supabase} from './compte.js';

const QUOI = ['visite', 'nouveau', 'joueur', 'solo', 'equipe', 'amis', 'stand'],
  ROBOT = /bot\b|crawl|spider|slurp|lighthouse|facebookexternalhit/i,
  // d'où l'on vient : l'application qui a ouvert la page, sinon le site où était le lien
  APPLIS = [
    ['tiktok', /bytedance|musical_ly|tiktok|\btrill/i],
    ['instagram', /instagram/i],
    ['facebook', /\bFB(AN|AV)\b/],
    ['snapchat', /snapchat/i]
  ],
  SITES = [
    ['tiktok', /(^|\.)tiktok\.com$/],
    ['youtube', /(^|\.)(youtube\.com|youtu\.be)$/],
    ['instagram', /(^|\.)instagram\.com$/],
    ['facebook', /(^|\.)facebook\.com$/],
    ['discord', /(^|\.)discord(app)?\.com$/],
    ['itch', /(^|\.)itch\.(io|zone)$/],
    ['recherche', /(^|\.)(google|bing|duckduckgo|qwant|ecosia|yahoo)\.[a-z.]+$/]
  ];
const range = (l, t) => (l.find(([, r]) => r.test(t)) || [])[0];

export async function compteur(req, env, ctx) {
  const rien = new Response(null, {status: 204, headers: {'cache-control': 'no-store'}}),
    ua = req.headers.get('User-Agent') || '';
  if (req.method !== 'POST') return new Response(null, {status: 405});
  // le jeu lancé sur son propre ordinateur, ou sur le site d'essai, ne gonfle pas les vrais chiffres
  const ici = u => /^(localhost|127\.0\.0\.1)$/.test(new URL(u).hostname);
  if (
    !env.SUPABASE_URL ||
    !env.SUPABASE_KEY ||
    ROBOT.test(ua) ||
    /-essai\./.test(new URL(req.url).hostname) ||
    (ici(req.url) && !ici(env.SUPABASE_URL))
  )
    return rien;
  let q;
  try {
    const t = await req.text();
    q = t.length < 500 && JSON.parse(t);
  } catch {}
  const quoi = q && Array.isArray(q.quoi) ? QUOI.filter(k => q.quoi.includes(k)) : [];
  if (!quoi.length) return new Response(null, {status: 400});
  const {success} = await env.FREIN.limit({key: 'compteur ' + (req.headers.get('CF-Connecting-IP') || 'ici')});
  if (!success) return rien;
  const de = String(q.de || '').toLowerCase(),
    origine = range(APPLIS, ua) || (de ? range(SITES, de) || 'autre' : 'direct'),
    appareil = q.tel ? 'telephone' : 'ordinateur';
  ctx.waitUntil(supabase(env, '/rest/v1/rpc/compter', {quoi, origine, appareil}));
  return rien;
}
