-- 0027: The public contact address, and the achievements' wording.
--   1. app_settings.contact_email: the address shown on abremi.app/contact. Empty until a moderator
--      sets it in the SQL editor:  update app_settings set contact_email = 'you@yourdomain';
--      Read by anyone through public_contact(); nothing else in app_settings is exposed.
--   2. Achievements, alerts and the weekly email say "admired" and "treasured" (Abremi's words),
--      not "liked" and "saved". Only the text changes; who earns or receives them is unchanged.
-- Adds only; undo with supabase/migrations/down/0027_down.sql.

alter table public.app_settings add column if not exists contact_email text
  check (contact_email is null or contact_email ~* '^[^@\s<>"'']+@[^@\s<>"'']+\.[a-z]{2,}$');

create or replace function public.public_contact() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('email', nullif(btrim(contact_email), '')) from app_settings limit 1
$$;
revoke all on function public.public_contact() from public;
grant execute on function public.public_contact() to anon, authenticated;

insert into public.achievement_definitions (code, audience, label, criteria, sort) values
  ('first_discovery', 'member', 'First Discovery', 'Admired or treasured your first work.', 10),
  ('early_supporter', 'member', 'Early Supporter', 'Admired a work before it had 10 admirations, and it now has 50 or more.', 20),
  ('collector_elite', 'member', 'Collector Elite', 'As a verified Collector, treasured 10 or more works.', 40)
on conflict (code) do update set criteria = excluded.criteria;

-- The alert when a work you treasured goes up for a (test) auction: same recipients as 0024.
create or replace function public.alert_auction_started() returns trigger
language plpgsql security definer set search_path = public as $$
declare title text;
begin
  select w.title into title from artworks w where w.id = new.artwork_id;
  insert into notifications (user_id, kind, title, link)
  select r.user_id, 'auction_started', '“' || title || '”, a work you treasured, is up for auction (test mode)', 'auction/' || new.id
  from reactions r
  where r.artwork_id = new.artwork_id and r.kind = 'super' and r.user_id <> new.owner_id and not is_blocked_between(r.user_id, new.owner_id);
  return null;
end $$;
revoke all on function public.alert_auction_started() from public, anon, authenticated;

-- The weekly email (0025), where it is installed: only its wording changes.
do $$
declare src text;
begin
  if to_regprocedure('public.digest_email(jsonb, uuid)') is not null then
    src := pg_get_functiondef('public.digest_email(jsonb, uuid)'::regprocedure);
    src := replace(replace(replace(src, '. A work you saved.', '. A work you treasured.'),
      '>Works you saved</h2>', '>Works you treasured</h2>'), 'WORKS YOU SAVED', 'WORKS YOU TREASURED');
    src := replace(src, 'email_section(''Works you saved''', 'email_section(''Works you treasured'''); -- the 0038 design
    execute src;
  end if;
end $$;
