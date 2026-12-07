-- Undo 0024 (collector alerts). Alerts already delivered are kept; settings are removed.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'abremi-auctions';
  end if;
end $$;
drop trigger if exists notifications_filter on public.notifications;
drop trigger if exists artworks_alert_new_work on public.artworks;
drop trigger if exists auctions_alert_started on public.auctions;
drop function if exists public.set_alert_settings(jsonb);
drop function if exists public.my_alert_settings();
drop function if exists public.filter_alert();
drop function if exists public.wants_alert(uuid, text);
drop function if exists public.alert_group(text);
drop function if exists public.alert_new_work();
drop function if exists public.alert_auction_started();
-- close_due_auctions goes back to its 0023 form (without the "ending soon" check).
create or replace function public.close_due_auctions() returns void
language plpgsql security definer set search_path = public as $$
declare a auctions; top auction_bids; title text;
begin
  for a in select * from auctions where status = 'live' and ends_at <= now() for update skip locked loop
    select * into top from auction_bids where auction_id = a.id order by amount_cents desc, created_at limit 1;
    select w.title into title from artworks w where w.id = a.artwork_id;
    if top.id is not null and top.amount_cents >= coalesce(a.reserve_cents, a.start_cents) then
      update auctions set status = 'ended', winner_id = top.bidder_id, winning_cents = top.amount_cents,
        respond_by = now() + interval '48 hours' where id = a.id;
      insert into notifications (user_id, kind, title, link) values
        (top.bidder_id, 'auction', 'You won “' || title || '” (test auction: nothing is charged). Confirm within 48 hours.', 'auction/' || a.id),
        (a.owner_id, 'auction', 'Your test auction for “' || title || '” ended with a winning bid.', 'auction/' || a.id);
    else
      update auctions set status = 'ended' where id = a.id;
      insert into notifications (user_id, kind, title, link) values
        (a.owner_id, 'auction', 'Your test auction for “' || title || '” ended ' ||
          case when top.id is null then 'without bids.' else 'below your reserve.' end, 'auction/' || a.id);
    end if;
  end loop;
end $$;
revoke all on function public.close_due_auctions() from public, anon, authenticated;
drop function if exists public.alert_auctions_ending();
alter table public.auctions drop column if exists ending_alert_at;
drop index if exists public.notifications_ref_idx;
alter table public.notifications drop column if exists ref;
drop table if exists public.alert_settings;
