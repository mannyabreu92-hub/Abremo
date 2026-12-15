-- 0032: Artist trust (behind the feature switch artist_insights, 0029).
-- An artist's stated wish for how images of their work may be reused:
--   'credit' = share with credit (name and a link to Abremi), 'ask' = ask me first, 'none' = no reuse.
-- It's the artist's own statement, shown as such; copyright stays with the artist and nothing here is a licence.
-- Anyone can read it; only the artist sets their own (member artists only). Adds a table and a function only.
-- Undo with supabase/migrations/down/0032_down.sql.

create table if not exists public.artist_image_use (
  artist_id text primary key references public.artists (id) on delete cascade,
  policy text not null check (policy in ('credit', 'ask', 'none')),
  updated_at timestamptz not null default now()
);
alter table public.artist_image_use enable row level security;
drop policy if exists "image use is public" on public.artist_image_use;
create policy "image use is public" on public.artist_image_use for select using (true);
revoke all on public.artist_image_use from anon, authenticated;
grant select on public.artist_image_use to anon, authenticated;

-- Set (or clear, with null) the caller's own artist's choice.
create or replace function public.set_image_use(p_policy text) returns text
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); mine text;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id into mine from artists where owner_id = uid;
  if mine is null then raise exception 'Only artists can set this' using errcode = '42501'; end if;
  if p_policy is null then
    delete from artist_image_use where artist_id = mine;
    return null;
  end if;
  if p_policy not in ('credit', 'ask', 'none') then raise exception 'Choose one of the options' using errcode = '22023'; end if;
  insert into artist_image_use (artist_id, policy) values (mine, p_policy)
    on conflict (artist_id) do update set policy = excluded.policy, updated_at = now();
  return p_policy;
end $$;
revoke all on function public.set_image_use(text) from public, anon;
grant execute on function public.set_image_use(text) to authenticated;
