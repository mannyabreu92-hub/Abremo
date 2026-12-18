-- 0046: A public page for every member (switch member_pages, off by default).
-- Artists already have artist pages. Now every member (fans, collectors, critics too) gets a page
-- like them: a cover photo, a profile photo, a short bio, their role, "member since",
-- and the collections they chose to share. A member who is also an artist links to their artist page.
--   * Pages use their own short key (page_key), never the account id.
--   * Shown only what the member chose to show. Never shown: email, admirations, treasures, purchases.
--   * "Show my page publicly" is on unless the member turns it off; then only they can see it.
--   * Members who blocked each other can't see each other's pages.
--   * Pages never affect rankings.
-- Adds a switch, nullable columns on profiles, a trigger and functions.
-- Undo with supabase/migrations/down/0046_down.sql.

insert into public.feature_flags (key, description) values
  ('member_pages', 'Every member gets a public page like an artist page: cover and profile photo, bio, role and shared collections. Names on posts and comments link to it. Needs migration 0046.')
on conflict (key) do nothing;

alter table public.profiles add column if not exists page_key text unique check (page_key ~ '^[a-z0-9]{8,24}$');
alter table public.profiles add column if not exists bio text check (char_length(bio) <= 300);
alter table public.profiles add column if not exists avatar_path text check (char_length(avatar_path) <= 300);
alter table public.profiles add column if not exists cover_path text check (char_length(cover_path) <= 300);
alter table public.profiles add column if not exists public_page boolean; -- null = on

-- Every member gets a page key: existing members now, new members when they join.
create or replace function public.new_page_key() returns text
language sql volatile set search_path = public as $$
  select lower(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))
$$;
revoke all on function public.new_page_key() from public, anon, authenticated;

update public.profiles set page_key = new_page_key() where page_key is null;

create or replace function public.profile_page_key() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.page_key is null then new.page_key := new_page_key(); end if;
  return new;
end $$;
drop trigger if exists profiles_page_key on public.profiles;
create trigger profiles_page_key before insert on public.profiles
  for each row execute function public.profile_page_key();

-- Members change their page only through set_member_page (paths checked to be in their own folder).
create or replace function public.guard_member_page() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_setting('abremi.member_page', true) = 'on' then return new; end if;
  if new.page_key is distinct from old.page_key or new.bio is distinct from old.bio or new.avatar_path is distinct from old.avatar_path
     or new.cover_path is distinct from old.cover_path or new.public_page is distinct from old.public_page then
    if coalesce(auth.role(), '') in ('anon', 'authenticated') then
      raise exception 'Use the page editor' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists profiles_member_page_guard on public.profiles;
create trigger profiles_member_page_guard before update on public.profiles
  for each row execute function public.guard_member_page();

create or replace function public.member_pages_on() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select enabled from feature_flags where key = 'member_pages'), false)
$$;
revoke all on function public.member_pages_on() from public, anon, authenticated;

-- One member's page, or null when it isn't there for this visitor.
create or replace function public.member_page(p_key text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare viewer uuid := auth.uid(); p profiles; a artists; mine boolean;
begin
  if not member_pages_on() then return null; end if;
  select * into p from profiles where page_key = lower(coalesce(p_key, ''));
  if p.id is null then return null; end if;
  mine := viewer is not null and viewer = p.id;
  if not mine and (p.public_page = false or (viewer is not null and is_blocked_between(viewer, p.id))) then return null; end if;
  select * into a from artists where owner_id = p.id;
  return jsonb_build_object(
    'key', p.page_key, 'name', p.name, 'role', p.role,
    'bio', coalesce(p.bio, ''), 'avatar_path', coalesce(p.avatar_path, a.avatar_path), 'cover_path', p.cover_path,
    'member_since', to_char(p.created_at, 'YYYY-MM'), 'artist_id', a.id, 'mine', mine,
    'public', coalesce(p.public_page, true),
    'collections', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'description', coalesce(c.description, ''),
        'works', (select count(*) from collection_items i where i.collection_id = c.id),
        'artwork_ids', (select coalesce(jsonb_agg(i.artwork_id), '[]'::jsonb) from (select artwork_id from collection_items where collection_id = c.id limit 4) i))
        order by c.created_at)
      from collections c where c.owner_id = p.id and not c.is_private), '[]'::jsonb),
    'blockable', not mine and viewer is not null,
    'uid', case when viewer is not null and not mine then p.id end -- for Block, as artist pages already allow
  );
end $$;
revoke all on function public.member_page(text) from public;
grant execute on function public.member_page(text) to anon, authenticated;

-- The signed-in member's own page key.
create or replace function public.my_page_key() returns text
language sql stable security definer set search_path = public as $$
  select page_key from profiles where id = auth.uid()
$$;
revoke all on function public.my_page_key() from public, anon;
grant execute on function public.my_page_key() to authenticated;

-- Edit your page. Photos must be in your own storage folder. Empty text clears a field.
create or replace function public.set_member_page(p_bio text, p_avatar_path text, p_cover_path text, p_public boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
  b text := nullif(btrim(coalesce(p_bio, '')), '');
  av text := nullif(btrim(coalesce(p_avatar_path, '')), '');
  cv text := nullif(btrim(coalesce(p_cover_path, '')), '');
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not member_pages_on() then raise exception 'Member pages aren’t available yet' using errcode = '42501'; end if;
  if char_length(coalesce(b, '')) > 300 then raise exception 'Keep your bio under 300 characters' using errcode = '22023'; end if;
  if (av is not null and split_part(av, '/', 1) <> uid::text) or (cv is not null and split_part(cv, '/', 1) <> uid::text) then
    raise exception 'Photos must be your own uploads' using errcode = '42501';
  end if;
  perform set_config('abremi.member_page', 'on', true);
  update profiles set bio = b, avatar_path = av, cover_path = cv, public_page = coalesce(p_public, true), updated_at = now() where id = uid;
  perform set_config('abremi.member_page', '', true);
  return member_page((select page_key from profiles where id = uid));
end $$;
revoke all on function public.set_member_page(text, text, text, boolean) from public, anon;
grant execute on function public.set_member_page(text, text, text, boolean) to authenticated;

-- Names next to posts and comments link to the writer's page (its key, never the account id).
create or replace function public.social_author(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', p.name, 'role', p.role, 'artist_id', a.id, 'avatar_path', coalesce(a.avatar_path, p.avatar_path),
    'page_key', case when member_pages_on() and coalesce(p.public_page, true) then p.page_key end)
  from profiles p left join artists a on a.owner_id = p.id where p.id = p_id
$$;
revoke all on function public.social_author(uuid) from public, anon, authenticated;
