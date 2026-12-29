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
