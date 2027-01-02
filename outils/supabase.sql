-- À exécuter une fois dans le projet Supabase (SQL Editor) : permet à un joueur connecté de supprimer son propre compte, et rien d'autre.
create or replace function public.supprimer_mon_compte()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.supprimer_mon_compte() from public, anon;
grant execute on function public.supprimer_mon_compte() to authenticated;

-- Le compteur de visites (serveur/compteur.js) : des totaux par jour, sans rien sur les personnes. À exécuter une fois aussi.
-- Personne ne peut lire la table depuis le site ; il peut seulement ajouter un à un total.
create table public.passages (
  jour date not null,
  quoi text not null check (quoi in ('visite', 'nouveau', 'joueur', 'solo', 'equipe', 'amis', 'stand')),
  origine text not null check (origine in ('tiktok', 'youtube', 'instagram', 'facebook', 'snapchat', 'discord', 'itch', 'recherche', 'direct', 'autre')),
  appareil text not null check (appareil in ('telephone', 'ordinateur')),
  n integer not null default 1,
  primary key (jour, quoi, origine, appareil)
);
alter table public.passages enable row level security;
revoke all on table public.passages from public, anon, authenticated;
create function public.compter(quoi text[], origine text, appareil text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.passages as p (jour, quoi, origine, appareil)
  select distinct (now() at time zone 'Europe/Paris')::date, q, compter.origine, compter.appareil from unnest(compter.quoi) q
  on conflict (jour, quoi, origine, appareil) do update set n = least(p.n + 1, 1000000);
$$;
revoke all on function public.compter(text[], text, text) from public, authenticated;
grant execute on function public.compter(text[], text, text) to anon;
