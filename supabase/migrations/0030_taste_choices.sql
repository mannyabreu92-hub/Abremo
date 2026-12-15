-- 0030: Discovery loop and Taste Map (behind the feature switches discovery_loop and taste_map, 0029).
--  - A member picks one of two works. Each pick is saved as "winner over loser", only for them.
--  - Picks are personal: they never feed Art Battles, the Abremi Index or any ranking.
--  - A member can remove one pick, or all of them (reset).
--  - Sharing is opt-in and off by default: turning it on makes a link; anyone with the link sees the
--    picks behind the Taste Map (works only, never the member's email). Turning it off kills the link.
-- The Taste Map itself is worked out in the app from the picks and the works' medium and movement.
-- Adds only (new tables and functions); undo with supabase/migrations/down/0030_down.sql.

create table if not exists public.taste_choices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  winner text not null references public.artworks (id) on delete cascade,
  loser text not null references public.artworks (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (winner <> loser)
);
create index if not exists taste_choices_user_idx on public.taste_choices (user_id, created_at desc);
alter table public.taste_choices enable row level security;
revoke all on public.taste_choices from anon, authenticated; -- only through the functions below

create table if not exists public.taste_shares (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  share_id uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now()
);
alter table public.taste_shares enable row level security;
revoke all on public.taste_shares from anon, authenticated;

-- A work can be picked if it's in the catalog and visible to everyone.
create or replace function public.taste_pickable(p_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from artworks where id = p_id and not coalesce(hidden, false) and (release_at is null or release_at <= now()))
$$;
revoke all on function public.taste_pickable(text) from public, anon, authenticated;

create or replace function public.record_taste_choice(p_winner text, p_loser text) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); new_id uuid;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if p_winner is null or p_loser is null or p_winner = p_loser or not taste_pickable(p_winner) or not taste_pickable(p_loser) then
    raise exception 'Those works can’t be compared' using errcode = '22023';
  end if;
  if (select count(*) from taste_choices where user_id = uid and created_at > now() - interval '1 day') >= 1000 then
    raise exception 'That’s a lot of picks for one day. Come back tomorrow.' using errcode = '54000';
  end if;
  insert into taste_choices (user_id, winner, loser) values (uid, p_winner, p_loser) returning id into new_id;
  -- Keep the newest 2,000 picks per member.
  delete from taste_choices where user_id = uid and id in (
    select id from taste_choices where user_id = uid order by created_at desc offset 2000);
  return new_id;
end $$;

-- Picks made as a guest on this device, added once the person signs in (at most 100 at a time).
create or replace function public.import_taste_choices(p_choices jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); c jsonb; n integer := 0;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if jsonb_typeof(p_choices) <> 'array' or jsonb_array_length(p_choices) > 100 then
    raise exception 'Too many picks at once' using errcode = '22023';
  end if;
  for c in select * from jsonb_array_elements(p_choices) loop
    if c->>'winner' is distinct from c->>'loser' and taste_pickable(c->>'winner') and taste_pickable(c->>'loser') then
      insert into taste_choices (user_id, winner, loser) values (uid, c->>'winner', c->>'loser');
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;

create or replace function public.my_taste_choices() returns table (id uuid, winner text, loser text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select id, winner, loser, created_at from taste_choices where user_id = auth.uid() order by created_at desc limit 2000
$$;

create or replace function public.delete_taste_choice(p_id uuid) returns void
language sql security definer set search_path = public as $$
  delete from taste_choices where id = p_id and user_id = auth.uid()
$$;

create or replace function public.reset_taste() returns void
language sql security definer set search_path = public as $$
  delete from taste_choices where user_id = auth.uid()
$$;

-- Sharing: on makes (or keeps) a link; off removes it, so an old link stops working.
create or replace function public.set_taste_sharing(p_on boolean) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); sid uuid;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if coalesce(p_on, false) then
    insert into taste_shares (user_id) values (uid) on conflict (user_id) do nothing;
    select share_id into sid from taste_shares where user_id = uid;
    return sid;
  end if;
  delete from taste_shares where user_id = uid;
  return null;
end $$;

create or replace function public.my_taste_share() returns uuid
language sql stable security definer set search_path = public as $$
  select share_id from taste_shares where user_id = auth.uid()
$$;

-- What a shared link shows: the member's display name and their picks (newest 2,000).
create or replace function public.public_taste_map(p_share uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'name', p.name,
    'choices', coalesce((select json_agg(json_build_object('winner', c.winner, 'loser', c.loser) order by c.created_at desc)
      from (select * from taste_choices where user_id = s.user_id order by created_at desc limit 2000) c), '[]'::json))
  from taste_shares s join profiles p on p.id = s.user_id
  where s.share_id = p_share
$$;

revoke all on function public.record_taste_choice(text, text) from public, anon;
revoke all on function public.import_taste_choices(jsonb) from public, anon;
revoke all on function public.my_taste_choices() from public, anon;
revoke all on function public.delete_taste_choice(uuid) from public, anon;
revoke all on function public.reset_taste() from public, anon;
revoke all on function public.set_taste_sharing(boolean) from public, anon;
revoke all on function public.my_taste_share() from public, anon;
grant execute on function public.record_taste_choice(text, text) to authenticated;
grant execute on function public.import_taste_choices(jsonb) to authenticated;
grant execute on function public.my_taste_choices() to authenticated;
grant execute on function public.delete_taste_choice(uuid) to authenticated;
grant execute on function public.reset_taste() to authenticated;
grant execute on function public.set_taste_sharing(boolean) to authenticated;
grant execute on function public.my_taste_share() to authenticated;
revoke all on function public.public_taste_map(uuid) from public;
grant execute on function public.public_taste_map(uuid) to anon, authenticated;
