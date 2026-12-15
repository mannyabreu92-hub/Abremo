-- Undo 0027: removes the contact address and restores the earlier wording of achievements, alerts and the weekly email.
drop function if exists public.public_contact();
alter table public.app_settings drop column if exists contact_email;
update public.achievement_definitions set criteria = 'Liked or saved your first work.' where code = 'first_discovery';
update public.achievement_definitions set criteria = 'Liked a work before it had 10 likes, and it now has 50 or more.' where code = 'early_supporter';
update public.achievement_definitions set criteria = 'As a verified Collector, saved 10 or more works.' where code = 'collector_elite';
create or replace function public.alert_auction_started() returns trigger
language plpgsql security definer set search_path = public as $$
declare title text;
begin
  select w.title into title from artworks w where w.id = new.artwork_id;
  insert into notifications (user_id, kind, title, link)
  select r.user_id, 'auction_started', '“' || title || '”, a work you saved, is up for auction (test mode)', 'auction/' || new.id
  from reactions r
  where r.artwork_id = new.artwork_id and r.kind = 'super' and r.user_id <> new.owner_id and not is_blocked_between(r.user_id, new.owner_id);
  return null;
end $$;
revoke all on function public.alert_auction_started() from public, anon, authenticated;
do $$
declare src text;
begin
  if to_regprocedure('public.digest_email(jsonb, uuid)') is not null then
    src := pg_get_functiondef('public.digest_email(jsonb, uuid)'::regprocedure);
    src := replace(replace(replace(src, '. A work you treasured.', '. A work you saved.'),
      '>Works you treasured</h2>', '>Works you saved</h2>'), 'WORKS YOU TREASURED', 'WORKS YOU SAVED');
    src := replace(src, 'email_section(''Works you treasured''', 'email_section(''Works you saved'''); -- the 0038 design
    execute src;
  end if;
end $$;
