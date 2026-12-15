-- 0034: Reporting artworks and artist pages (behind the feature switch work_reports, 0029; off by default).
-- Members could already report posts, comments (0022) and conversations (0010), but not a member's
-- artwork or artist page. Now they can, with a reason, including "this is my work / copyright".
--   - Reports never hide anything by themselves, so nobody can get a rival's work removed by reporting it.
--     A moderator decides: hide the work, put it back, or dismiss the reports. Every decision is logged.
--   - When a moderator hides a work, its artist is told (with no reporter named) and can reply via Contact.
--   - Reporters are never shown to the artist or to other members.
-- Adds only (a switch, a table, three functions); undo with supabase/migrations/down/0034_down.sql.

insert into public.feature_flags (key, description) values
  ('work_reports', 'Members can report a member’s artwork or artist page; moderators review them in Admin.')
on conflict (key) do nothing;

create table if not exists public.work_reports (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('artwork', 'artist')),
  target_id text not null,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (reason in ('copyright', 'not_theirs', 'offensive', 'spam', 'misleading', 'other')),
  details text not null default '' check (char_length(details) <= 500),
  status text not null default 'open' check (status in ('open', 'dismissed', 'hidden', 'handled')),
  created_at timestamptz not null default now(),
  unique (kind, target_id, reporter_id)
);
create index if not exists work_reports_open_idx on public.work_reports (status, created_at);
alter table public.work_reports enable row level security;
revoke all on public.work_reports from anon, authenticated; -- only through the functions below

create or replace function public.report_work(p_kind text, p_id text, p_reason text, p_details text default '') returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); owner uuid;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if p_kind = 'artwork' then
    select owner_id into owner from artworks where id = p_id and owner_id is not null and not hidden
      and (release_at is null or release_at <= now());
  elsif p_kind = 'artist' then
    select owner_id into owner from artists where id = p_id and owner_id is not null;
  else
    raise exception 'Unknown report type' using errcode = '22023';
  end if;
  if owner is null then raise exception 'Not found' using errcode = 'P0002'; end if;
  if owner = uid then raise exception 'That’s your own' using errcode = '22023'; end if;
  if p_reason is null or p_reason not in ('copyright', 'not_theirs', 'offensive', 'spam', 'misleading', 'other') then
    raise exception 'Choose a reason' using errcode = '22023';
  end if;
  if p_reason = 'other' and char_length(btrim(coalesce(p_details, ''))) < 3 then
    raise exception 'Say briefly what’s wrong (at least 3 characters).' using errcode = '22023';
  end if;
  if char_length(coalesce(p_details, '')) > 500 then
    raise exception 'Keep it under 500 characters' using errcode = '22023';
  end if;
  if (select count(*) from work_reports where reporter_id = uid and created_at > now() - interval '1 day') >= 20 then
    raise exception 'You can send 20 reports a day' using errcode = 'P0001';
  end if;
  insert into work_reports (kind, target_id, reporter_id, reason, details)
  values (p_kind, p_id, uid, p_reason, btrim(coalesce(p_details, '')))
  on conflict (kind, target_id, reporter_id) do update
    set reason = excluded.reason, details = excluded.details, status = 'open', created_at = now();
end $$;
revoke all on function public.report_work(text, text, text, text) from public, anon;
grant execute on function public.report_work(text, text, text, text) to authenticated;

-- Moderators: open reports, one row per reported work or page. Reporters are counted, never named.
create or replace function public.admin_work_reports() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Moderators only' using errcode = '42501'; end if;
  return (select coalesce(json_agg(r order by r.first_at), '[]'::json) from (
    select wr.kind, wr.target_id, min(wr.created_at) first_at, count(*) reports,
           json_agg(json_build_object('reason', wr.reason, 'details', wr.details) order by wr.created_at) reasons,
           coalesce(
             (select jsonb_build_object('title', w.title, 'thumb_path', w.thumb_path, 'hidden', w.hidden,
                                        'artist_id', w.artist_id, 'artist_name', a.name)
                from artworks w join artists a on a.id = w.artist_id where wr.kind = 'artwork' and w.id = wr.target_id),
             (select jsonb_build_object('artist_id', a.id, 'artist_name', a.name, 'bio', a.bio)
                from artists a where wr.kind = 'artist' and a.id = wr.target_id)) content
    from work_reports wr where wr.status = 'open'
    group by wr.kind, wr.target_id) r);
end $$;
revoke all on function public.admin_work_reports() from public, anon;
grant execute on function public.admin_work_reports() to authenticated;

-- p_action: 'hide' (artworks only: hidden from everyone but its artist), 'restore' (artworks: shown again),
-- 'dismiss' (nothing wrong), 'handled' (artist pages: dealt with another way, e.g. by contacting them).
create or replace function public.resolve_work_report(p_kind text, p_id text, p_action text) returns void
language plpgsql security definer set search_path = public as $$
declare w public.artworks;
begin
  if not is_admin() then raise exception 'Moderators only' using errcode = '42501'; end if;
  if p_kind = 'artwork' then
    select * into w from artworks where id = p_id and owner_id is not null;
    if w.id is null then raise exception 'Not found' using errcode = 'P0002'; end if;
    if p_action = 'hide' then
      update artworks set hidden = true where id = w.id;
      if not w.hidden then
        insert into notifications (user_id, kind, title, link)
        values (w.owner_id, 'moderation', '“' || w.title || '” was hidden after a report. If you think this is a mistake, write to us from Contact.', 'contact');
      end if;
    elsif p_action = 'restore' then
      update artworks set hidden = false where id = w.id;
    elsif p_action not in ('dismiss') then
      raise exception 'Choose hide, restore or dismiss' using errcode = '22023';
    end if;
  elsif p_kind = 'artist' then
    if not exists (select 1 from artists where id = p_id and owner_id is not null) then
      raise exception 'Not found' using errcode = 'P0002';
    end if;
    if p_action not in ('dismiss', 'handled') then
      raise exception 'Choose dismiss or handled' using errcode = '22023';
    end if;
  else
    raise exception 'Unknown report type' using errcode = '22023';
  end if;
  update work_reports set status = case p_action when 'hide' then 'hidden' when 'handled' then 'handled' else 'dismissed' end
   where kind = p_kind and target_id = p_id and status = 'open';
  perform log_audit('work_report.' || p_action, p_kind, p_id, '{}'::jsonb);
end $$;
revoke all on function public.resolve_work_report(text, text, text) from public, anon;
grant execute on function public.resolve_work_report(text, text, text) to authenticated;
