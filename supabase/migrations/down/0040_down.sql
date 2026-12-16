-- Undo 0040 (monthly + automatic competitions). Nothing is deleted: any Monthly Arena already held
-- is kept, with its entries, votes and results, and is relabelled a Creative Challenge (an existing kind).
create or replace function public.close_due_competitions() returns integer
language plpgsql security definer set search_path = public as $$
declare
  c record;
  n integer := 0;
begin
  for c in select id from competitions where closed_at is null and cancelled_at is null and voting_closes_at <= now() loop
    perform finalize_competition(c.id);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.close_due_competitions() from public, anon, authenticated;
drop function if exists public.ensure_scheduled_competitions();
delete from public.feature_flags where key = 'auto_competitions';
update public.competitions set kind = 'challenge' where kind = 'monthly';
alter table public.competitions drop constraint if exists competitions_kind_check;
alter table public.competitions add constraint competitions_kind_check
  check (kind in ('daily', 'weekly', 'category', 'country', 'emerging', 'challenge'));
alter table public.competitions drop column if exists auto_key;
