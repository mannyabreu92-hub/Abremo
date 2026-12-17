-- Undo 0045: stops push notifications and forgets every registered phone. The alerts under the bell are untouched.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule('abremi-push');
  end if;
exception when others then null; -- not scheduled: nothing to undo
end $$;
drop trigger if exists notifications_push on public.notifications;
drop function if exists public.kick_push();
drop function if exists public.drop_push_devices(text[]);
drop function if exists public.claim_push_batch(integer);
drop function if exists public.queue_push();
drop function if exists public.unregister_push_device(text);
drop function if exists public.register_push_device(text);
drop table if exists public.push_queue;
drop table if exists public.push_devices;
drop function if exists public.push_on();
delete from public.feature_flags where key = 'push_notifications';
