-- 0026: Movement pages. Founded art movements (for example one started by a member artist) get a
-- public page: its name, a description written by the Abremi team, its founder, and the works and
-- artists in it. Artists tag their own works with a movement; moderators create, edit and publish
-- movements. The ten classic styles have pages in the app from the catalogue alone.
-- Movements never affect rankings or scores. Adds only; undo with supabase/migrations/down/0026_down.sql.

create table if not exists public.movements (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 40
    -- the classic styles' own addresses
    and slug not in ('impressionism', 'expressionism', 'abstract', 'minimalism', 'pop-art', 'realism', 'surrealism', 'cubism', 'futurism', 'vaporwave')),
  name text not null check (char_length(btrim(name)) between 2 and 60),
  summary text not null default '' check (char_length(summary) <= 2000),
  founder_artist_id text references public.artists (id) on delete set null,
  founded_year integer check (founded_year between 1800 and 2100),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.movements enable row level security;
revoke all on public.movements from anon, authenticated;

-- One movement per work, chosen by the work's artist (or a moderator).
create table if not exists public.artwork_movements (
  artwork_id text primary key references public.artworks (id) on delete cascade,
  movement text not null references public.movements (slug) on delete cascade on update cascade,
  tagged_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists artwork_movements_movement_idx on public.artwork_movements (movement);
alter table public.artwork_movements enable row level security;
revoke all on public.artwork_movements from anon, authenticated;

-- Works anyone may see: published member works, not hidden, already released.
create or replace function public.movement_visible_work(w artworks) returns boolean
language sql stable set search_path = public as $$
  select w.owner_id is not null and not w.hidden and coalesce(w.release_at, w.created_at) <= now()
$$;

-- ——— Public ———
-- Published movements with how many visible works and artists they have.
create or replace function public.movements_list() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(x order by x.works desc, x.name), '[]') from (
    select m.slug, m.name, left(m.summary, 280) as summary, m.founded_year, m.founder_artist_id, fa.name as founder_name,
      count(w.id) as works, count(distinct w.artist_id) as artists
    from movements m
    left join artists fa on fa.id = m.founder_artist_id
    left join artwork_movements am on am.movement = m.slug
    left join artworks w on w.id = am.artwork_id and movement_visible_work(w)
    where m.published
    group by m.slug, fa.name) x
$$;

-- One movement: its text, founder, and its visible works (newest first) and their artists.
create or replace function public.movement_page(p_slug text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('slug', m.slug, 'name', m.name, 'summary', m.summary, 'founded_year', m.founded_year,
    'founder_artist_id', m.founder_artist_id, 'founder_name', fa.name,
    'works', coalesce((select json_agg(json_build_object('id', w.id, 'artist_id', w.artist_id, 'title', w.title, 'artist', ar.name,
        'image_path', w.image_path, 'thumb_path', w.thumb_path, 'width', w.width, 'height', w.height) order by w.created_at desc)
      from artwork_movements am join artworks w on w.id = am.artwork_id join artists ar on ar.id = w.artist_id
      where am.movement = m.slug and movement_visible_work(w)), '[]'))
  from movements m left join artists fa on fa.id = m.founder_artist_id
  where m.slug = lower(btrim(p_slug)) and (m.published or is_admin())
$$;

-- Which visible work is in which published movement (for the movement label on artworks).
create or replace function public.movement_tags() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('artwork_id', am.artwork_id, 'movement', am.movement, 'name', m.name)), '[]')
  from artwork_movements am join movements m on m.slug = am.movement and m.published
  join artworks w on w.id = am.artwork_id and movement_visible_work(w)
$$;

-- ——— Artists: tag your own work (null removes the tag) ———
create or replace function public.set_artwork_movement(p_artwork text, p_movement text) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); owner uuid;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select owner_id into owner from artworks where id = p_artwork;
  if owner is null or (owner <> uid and not is_admin()) then raise exception 'You can only tag your own published works' using errcode = '42501'; end if;
  if p_movement is null or btrim(p_movement) = '' then
    delete from artwork_movements where artwork_id = p_artwork;
    return;
  end if;
  if not exists (select 1 from movements where slug = p_movement and published) then
    raise exception 'That movement isn’t available' using errcode = 'P0002';
  end if;
  insert into artwork_movements (artwork_id, movement, tagged_by) values (p_artwork, p_movement, uid)
  on conflict (artwork_id) do update set movement = excluded.movement, tagged_by = excluded.tagged_by, created_at = now();
end $$;

-- ——— Moderators ———
create or replace function public.admin_movements() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Moderators only' using errcode = '42501'; end if;
  return (select coalesce(json_agg(json_build_object('slug', m.slug, 'name', m.name, 'summary', m.summary, 'founded_year', m.founded_year,
      'founder_artist_id', m.founder_artist_id, 'founder_name', fa.name, 'published', m.published,
      'works', (select count(*) from artwork_movements am where am.movement = m.slug)) order by m.created_at), '[]')
    from movements m left join artists fa on fa.id = m.founder_artist_id);
end $$;

-- Creates or updates a movement (by its address). Recorded in the audit log.
create or replace function public.admin_save_movement(p_slug text, p_name text, p_summary text, p_founder text, p_year integer, p_published boolean)
returns json language plpgsql security definer set search_path = public as $$
declare s text := lower(btrim(p_slug)); existed boolean;
begin
  if not is_admin() then raise exception 'Moderators only' using errcode = '42501'; end if;
  if s !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(s) not between 2 and 40 then
    raise exception 'Use 2 to 40 lowercase letters, numbers and dashes for the address' using errcode = '22023';
  end if;
  if s in ('impressionism', 'expressionism', 'abstract', 'minimalism', 'pop-art', 'realism', 'surrealism', 'cubism', 'futurism', 'vaporwave') then
    raise exception 'That address belongs to a classic movement' using errcode = '22023';
  end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 2 and 60 then raise exception 'Give the movement a name (2 to 60 characters)' using errcode = '22023'; end if;
  if char_length(coalesce(p_summary, '')) > 2000 then raise exception 'Keep the description under 2,000 characters' using errcode = '22023'; end if;
  if nullif(btrim(coalesce(p_founder, '')), '') is not null and not exists (select 1 from artists where id = btrim(p_founder)) then
    raise exception 'No artist with that id' using errcode = 'P0002';
  end if;
  existed := exists (select 1 from movements where slug = s);
  insert into movements (slug, name, summary, founder_artist_id, founded_year, published)
  values (s, btrim(p_name), coalesce(p_summary, ''), nullif(btrim(coalesce(p_founder, '')), ''), p_year, coalesce(p_published, false))
  on conflict (slug) do update set name = excluded.name, summary = excluded.summary, founder_artist_id = excluded.founder_artist_id,
    founded_year = excluded.founded_year, published = excluded.published, updated_at = now();
  perform log_audit(case when existed then 'movement.updated' else 'movement.created' end, 'movement', s,
    jsonb_build_object('published', coalesce(p_published, false)));
  return movement_page(s);
end $$;

-- ——— Access ———
do $$
declare f text;
begin
  foreach f in array array['movements_list()', 'movement_page(text)', 'movement_tags()'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
  foreach f in array array['set_artwork_movement(text, text)', 'admin_movements()', 'admin_save_movement(text, text, text, text, integer, boolean)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
revoke all on function public.movement_visible_work(artworks) from public, anon, authenticated;
