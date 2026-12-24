-- 0056: Exhibitions (switch curated_shows, off by default).
-- Moderators put together themed shows: a title, a short introduction and works chosen from the
-- works already on Abremi, in their order. Members walk through a show one work at a time, like
-- a room in a museum. Shows never affect rankings, sales or anyone's data.
--   * Only moderators (is_admin) can create, change or delete a show. Each change is logged.
--   * Anyone can see published shows, but only while the switch is on. Drafts: moderators only.
--   * Nothing is readable straight from the tables (RLS on, no policies); everything goes through
--     the functions below.
-- Adds a switch, two new tables and four functions. Undo with supabase/migrations/down/0056_down.sql.

insert into public.feature_flags (key, description) values
  ('curated_shows', 'Exhibitions: moderators put together themed shows (title, introduction, chosen works) and members walk through them one work at a time. Needs migration 0056.')
on conflict (key) do nothing;

create table if not exists public.curated_shows (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 80),
  intro text not null default '' check (char_length(intro) <= 800),
  published boolean not null default false,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.curated_show_works (
  show_id uuid not null references public.curated_shows (id) on delete cascade,
  artwork_id text not null check (char_length(artwork_id) between 1 and 120),
  position integer not null check (position >= 0),
  primary key (show_id, artwork_id)
);
create index if not exists curated_show_works_order_idx on public.curated_show_works (show_id, position);

alter table public.curated_shows enable row level security;
alter table public.curated_show_works enable row level security;
revoke all on public.curated_shows, public.curated_show_works from public, anon, authenticated;

create or replace function public.curated_shows_on() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select enabled from feature_flags where key = 'curated_shows'), false)
$$;
revoke all on function public.curated_shows_on() from public, anon, authenticated;

-- The shows someone may see, newest first: published ones while the switch is on; moderators
-- also see drafts (so they can prepare shows before the switch goes on).
create or replace function public.curated_shows_list() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', e.id, 'title', e.title, 'intro', e.intro, 'published', e.published, 'created_at', e.created_at,
      'artwork_ids', coalesce((select jsonb_agg(w.artwork_id order by w.position) from curated_show_works w where w.show_id = e.id), '[]'::jsonb))
    order by e.created_at desc), '[]'::jsonb)
  from curated_shows e
  where is_admin() or (e.published and curated_shows_on())
$$;
revoke all on function public.curated_shows_list() from public;
grant execute on function public.curated_shows_list() to anon, authenticated;

-- Create (p_id null) or change a show. The works replace the old list, in the order given.
create or replace function public.admin_save_curated_show(p_id uuid, p_title text, p_intro text, p_artwork_ids text[], p_published boolean)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_ids text[] := coalesce(p_artwork_ids, '{}');
begin
  if not is_admin() then raise exception 'Moderators only' using errcode = '42501'; end if;
  if char_length(btrim(coalesce(p_title, ''))) not between 1 and 80 then
    raise exception 'Give the exhibition a title (up to 80 characters)' using errcode = '22023';
  end if;
  if char_length(coalesce(p_intro, '')) > 800 then
    raise exception 'The introduction can be up to 800 characters' using errcode = '22023';
  end if;
  if cardinality(v_ids) > 60 then raise exception 'An exhibition can have up to 60 works' using errcode = '22023'; end if;
  if (select count(distinct x) from unnest(v_ids) x) <> cardinality(v_ids) then
    raise exception 'Each work can be in an exhibition only once' using errcode = '22023';
  end if;
  if coalesce(p_published, false) and cardinality(v_ids) = 0 then
    raise exception 'Add at least one work before publishing' using errcode = '22023';
  end if;
  if p_id is null then
    insert into curated_shows (title, intro, published, created_by)
      values (btrim(p_title), btrim(coalesce(p_intro, '')), coalesce(p_published, false), auth.uid()) returning id into v_id;
  else
    update curated_shows set title = btrim(p_title), intro = btrim(coalesce(p_intro, '')), published = coalesce(p_published, false), updated_at = now()
      where id = p_id returning id into v_id;
    if v_id is null then raise exception 'Exhibition not found' using errcode = '22023'; end if;
    delete from curated_show_works where show_id = v_id;
  end if;
  insert into curated_show_works (show_id, artwork_id, position)
    select v_id, x.id, x.n - 1 from unnest(v_ids) with ordinality as x(id, n);
  perform log_audit('curated_show.save', 'curated_show', v_id::text, jsonb_build_object('works', cardinality(v_ids), 'published', coalesce(p_published, false)));
  return v_id;
end $$;
revoke all on function public.admin_save_curated_show(uuid, text, text, text[], boolean) from public, anon;
grant execute on function public.admin_save_curated_show(uuid, text, text, text[], boolean) to authenticated;

create or replace function public.admin_delete_curated_show(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Moderators only' using errcode = '42501'; end if;
  delete from curated_shows where id = p_id;
  if found then perform log_audit('curated_show.delete', 'curated_show', p_id::text, '{}'::jsonb); end if;
end $$;
revoke all on function public.admin_delete_curated_show(uuid) from public, anon;
grant execute on function public.admin_delete_curated_show(uuid) to authenticated;
