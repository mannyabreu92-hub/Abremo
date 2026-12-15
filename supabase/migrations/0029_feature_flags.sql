-- 0029: Feature switches. New surfaces ship switched off and can be turned on or off without a
-- redeploy: by an admin on the Admin page (Beta → New features), or here in the SQL editor:
--   update public.feature_flags set enabled = true where key = 'signup_profile';
-- The first switch, signup_profile, asks a brand-new member for their name, country and whether
-- they are here as a fan or an artist, right after their first sign-in. The others are reserved
-- for the next slices and do nothing yet.
-- Adds only (a new table and new functions); undo with supabase/migrations/down/0029_down.sql.

create table if not exists public.feature_flags (
  key text primary key check (key ~ '^[a-z][a-z0-9_]{1,40}$'),
  enabled boolean not null default false,
  description text not null default '' check (char_length(description) <= 300),
  updated_at timestamptz not null default now()
);
alter table public.feature_flags enable row level security;
revoke all on public.feature_flags from anon, authenticated; -- read and changed only through the functions below

insert into public.feature_flags (key, description) values
  ('signup_profile', 'After the first sign-in, ask for name, country and Fan or Artist.'),
  ('discovery_loop', 'Reserved: choose between two works (next slice).'),
  ('taste_map', 'Reserved: personal Taste Map (next slice).'),
  ('context_rankings', 'Reserved: contextual rankings (later slice).'),
  ('collection_share', 'Reserved: shareable collections (later slice).'),
  ('artist_insights', 'Reserved: artist insights (later slice).')
on conflict (key) do nothing;

-- Everyone (signed in or not) can see which switches are on.
create or replace function public.feature_flags() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_object_agg(key, enabled), '{}'::json) from feature_flags
$$;
revoke all on function public.feature_flags() from public;
grant execute on function public.feature_flags() to anon, authenticated;

-- Admins see the descriptions too.
create or replace function public.admin_feature_flags() returns setof public.feature_flags
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  return query select * from feature_flags order by key;
end $$;
revoke all on function public.admin_feature_flags() from public, anon;
grant execute on function public.admin_feature_flags() to authenticated;

create or replace function public.admin_set_feature_flag(p_key text, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  update feature_flags set enabled = coalesce(p_on, false), updated_at = now() where key = p_key;
  if not found then
    raise exception 'Unknown feature switch' using errcode = '22023';
  end if;
  perform log_audit(case when p_on then 'feature.on' else 'feature.off' end, 'feature', p_key, '{}'::jsonb);
end $$;
revoke all on function public.admin_set_feature_flag(text, boolean) from public, anon;
grant execute on function public.admin_set_feature_flag(text, boolean) to authenticated;
