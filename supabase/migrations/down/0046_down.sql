-- Undo 0046: removes member pages (bios, photos and page settings members added are deleted).
-- Names next to posts and comments go back to linking only artist pages.
create or replace function public.social_author(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', p.name, 'role', p.role, 'artist_id', a.id, 'avatar_path', a.avatar_path)
  from profiles p left join artists a on a.owner_id = p.id where p.id = p_id
$$;
revoke all on function public.social_author(uuid) from public, anon, authenticated;
drop function if exists public.set_member_page(text, text, text, boolean);
drop function if exists public.my_page_key();
drop function if exists public.member_page(text);
drop trigger if exists profiles_member_page_guard on public.profiles;
drop function if exists public.guard_member_page();
drop trigger if exists profiles_page_key on public.profiles;
drop function if exists public.profile_page_key();
drop function if exists public.member_pages_on();
alter table public.profiles drop column if exists public_page;
alter table public.profiles drop column if exists cover_path;
alter table public.profiles drop column if exists avatar_path;
alter table public.profiles drop column if exists bio;
alter table public.profiles drop column if exists page_key;
drop function if exists public.new_page_key();
delete from public.feature_flags where key = 'member_pages';
