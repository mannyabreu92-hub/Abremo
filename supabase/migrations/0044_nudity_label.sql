-- 0044: "Contains nudity" — artists mark fine-art nudity on their own works.
-- The Terms allow artistic nudity (figure studies, classical nudes, sculpture) and forbid sexually
-- explicit content. Works marked here are blurred in the app until a signed-in member taps Show,
-- and are left out of the places Abremi picks for you (the Home picture, Art of the Day, Art Battles
-- and the swipe screen). They still count in the rankings exactly as before.
--
-- • artworks.contains_nudity: a new nullable column (null or false = not marked).
-- • set_artwork_nudity(): the artist (or a moderator) sets it. Moderators can mark any work.
-- • The app reads the marked ids through the existing public catalog policy, so hidden and
--   unreleased works stay hidden.
-- • Switch nudity_filter (off): the app shows the checkbox and the blur only once it is on.
-- Undo with supabase/migrations/down/0044_down.sql.

alter table public.artworks add column if not exists contains_nudity boolean;

insert into public.feature_flags (key, description) values
  ('nudity_filter', 'A “Contains nudity” checkbox for artists; marked works are blurred until a member taps Show and are left out of Home, Art of the Day, Art Battles and Swipe.')
on conflict (key) do nothing;

create or replace function public.set_artwork_nudity(p_artwork text, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
declare owner uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  select owner_id into owner from artworks where id = p_artwork;
  if not found then
    raise exception 'Artwork not found' using errcode = 'P0002';
  end if;
  if owner is distinct from auth.uid() and not public.is_admin() then
    raise exception 'Not your artwork' using errcode = '42501';
  end if;
  update artworks set contains_nudity = coalesce(p_on, false) where id = p_artwork;
end $$;
revoke all on function public.set_artwork_nudity(text, boolean) from public, anon;
grant execute on function public.set_artwork_nudity(text, boolean) to authenticated;
