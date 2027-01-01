-- 0061: "Your Abremi" welcome (switch onboarding_flow) and Artist Spotlight (switch artist_spotlight).
-- Both switches are off by default.
--
-- onboarding_flow: a welcome for new visitors. It uses the existing admire, treasure, follow and battle
--   actions only; whether someone has seen it is kept on their device. This migration adds the switch row.
--
-- artist_spotlight: an artist taps "Feature me". The rules below are checked here, live, every time the
--   Spotlight is read, with no moderator step:
--     - a profile photo and a bio of at least 20 characters
--     - at least 3 visible, released works
--     - an artist page at least 7 days old
--     - no open reports on the artist, their works, posts or comments
--     - not removed from the Spotlight by a moderator
--   Anyone who stops meeting a rule drops out at once and comes back when it is met again. The order
--   rotates daily (a hash of the day), is never paid for, and nothing here is read by rankings, Elo,
--   the Index or battles. Undo with supabase/migrations/down/0061_down.sql.

insert into public.feature_flags (key, description) values
  ('onboarding_flow', 'Your Abremi: a short welcome for new visitors (make or collect, pick works you love, one battle, treasure and follow). Skippable, shown once, no prices. Needs migration 0061.'),
  ('artist_spotlight', 'Artist Spotlight: artists tap "Feature me" and appear in the Spotlight on Home and the Featured page as soon as they meet the rules (photo, bio, 3 works, 7 days, no open reports). No moderator step; moderators can still remove someone. Never paid, never affects rankings. Needs migration 0061.')
on conflict (key) do nothing;

create table if not exists public.spotlight_optins (
  artist_id text primary key references public.artists (id) on delete cascade,
  opted_in_at timestamptz not null default now(),
  removed_at timestamptz,             -- set by a moderator; the artist can't undo it
  removed_by uuid references public.profiles (id) on delete set null
);
alter table public.spotlight_optins enable row level security;
revoke all on public.spotlight_optins from anon, authenticated; -- only through the functions below

create or replace function public.spotlight_on() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select enabled from feature_flags where key = 'artist_spotlight'), false)
$$;
revoke all on function public.spotlight_on() from public, anon, authenticated;

-- Which Spotlight rules an artist meets, one flag per rule.
create or replace function public.spotlight_checks(p_artist text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'photo', ar.avatar_path is not null and btrim(ar.avatar_path) <> '',
    'bio', char_length(btrim(coalesce(ar.bio, ''))) >= 20,
    'works', (select count(*) from artworks w where w.artist_id = ar.id and not w.hidden
              and (w.release_at is null or w.release_at <= now())) >= 3,
    'age', ar.created_at <= now() - interval '7 days',
    'reports', not exists (select 1 from work_reports r where r.status = 'open'
                 and ((r.kind = 'artist' and r.target_id = ar.id)
                   or (r.kind = 'artwork' and r.target_id in (select w.id from artworks w where w.artist_id = ar.id))))
               and not exists (select 1 from content_reports c where c.status = 'open'
                 and ((c.kind = 'post' and c.target_id in (select p.id from posts p where p.author_id = ar.owner_id))
                   or (c.kind = 'comment' and c.target_id in (select m.id from comments m where m.author_id = ar.owner_id))))
  )
  from artists ar where ar.id = p_artist and ar.owner_id is not null
$$;
revoke all on function public.spotlight_checks(text) from public, anon, authenticated;

-- The signed-in artist turns "Feature me" on or off. Returns their status.
create or replace function public.set_feature_me(p_on boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_artist text;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not spotlight_on() then raise exception 'The Spotlight isn''t open yet'; end if;
  select id into v_artist from artists where owner_id = auth.uid();
  if v_artist is null then raise exception 'Only artists can be featured'; end if;
  if p_on then
    insert into spotlight_optins (artist_id) values (v_artist) on conflict (artist_id) do nothing;
  else
    delete from spotlight_optins where artist_id = v_artist and removed_at is null;
  end if;
  return feature_me_status();
end $$;
revoke all on function public.set_feature_me(boolean) from public, anon;
grant execute on function public.set_feature_me(boolean) to authenticated;

-- The signed-in artist's status: opted in, removed, each rule, and whether they are in the Spotlight now.
create or replace function public.feature_me_status() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_artist text; v_checks jsonb; o spotlight_optins;
begin
  if auth.uid() is null then return null; end if;
  select id into v_artist from artists where owner_id = auth.uid();
  if v_artist is null then return null; end if;
  v_checks := spotlight_checks(v_artist);
  select * into o from spotlight_optins where artist_id = v_artist;
  return jsonb_build_object(
    'artist_id', v_artist,
    'opted_in', o.artist_id is not null,
    'removed', o.removed_at is not null,
    'checks', v_checks,
    'listed', spotlight_on() and o.artist_id is not null and o.removed_at is null
              and not exists (select 1 from jsonb_each(v_checks) e where e.value <> 'true'::jsonb));
end $$;
revoke all on function public.feature_me_status() from public, anon;
grant execute on function public.feature_me_status() to authenticated;

-- The Spotlight: every artist who opted in and meets every rule right now, in today's rotating order.
create or replace function public.artist_spotlight() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('artist_id', s.artist_id) order by s.k), '[]'::json)
  from (
    select o.artist_id, md5(o.artist_id || current_date::text) as k
    from spotlight_optins o
    where spotlight_on() and o.removed_at is null
      and not exists (select 1 from jsonb_each(spotlight_checks(o.artist_id)) e where e.value <> 'true'::jsonb)
    order by k
    limit 24
  ) s
$$;
revoke all on function public.artist_spotlight() from public;
grant execute on function public.artist_spotlight() to anon, authenticated;

-- Moderators take someone out of the Spotlight (or let them back in). Logged in the audit trail.
create or replace function public.admin_set_spotlight(p_artist text, p_removed boolean) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  update spotlight_optins set removed_at = case when p_removed then now() end,
                             removed_by = case when p_removed then auth.uid() end
   where artist_id = p_artist;
  if not found then raise exception 'That artist hasn''t asked to be featured'; end if;
  perform log_audit(case when p_removed then 'artist.spotlight_removed' else 'artist.spotlight_restored' end, 'artist', p_artist, '{}'::jsonb);
  return p_removed;
end $$;
revoke all on function public.admin_set_spotlight(text, boolean) from public, anon;
grant execute on function public.admin_set_spotlight(text, boolean) to authenticated;

-- Moderators see everyone who asked, with their rules and whether they were removed.
create or replace function public.admin_spotlight() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  return coalesce((select json_agg(json_build_object('artist_id', o.artist_id, 'name', ar.name, 'opted_in_at', o.opted_in_at,
           'removed', o.removed_at is not null, 'checks', spotlight_checks(o.artist_id)) order by o.opted_in_at desc)
    from spotlight_optins o join artists ar on ar.id = o.artist_id), '[]'::json);
end $$;
revoke all on function public.admin_spotlight() from public, anon;
grant execute on function public.admin_spotlight() to authenticated;
