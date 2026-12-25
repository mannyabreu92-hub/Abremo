-- 0059: Apply to be featured (switch featured_applications, off by default).
-- Member artists ask to be a Founding artist (0019). A moderator approves or declines; approving
-- adds them to founding_artists, exactly like the "Make a Founding artist" button. Editorial only:
-- no ranking, score, chart or Index reads this table, and it can't be bought or paid for.
-- Undo with supabase/migrations/down/0059_down.sql.

insert into public.feature_flags (key, description) values
  ('featured_applications', 'Apply to be featured: member artists can ask to become a Founding artist; moderators approve or decline in Admin. Needs migration 0059.')
on conflict (key) do nothing;

create table if not exists public.featured_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  artist_id text not null references public.artists (id) on delete cascade,
  statement text not null check (char_length(statement) between 40 and 1000),
  links text[] not null default '{}' check (cardinality(links) <= 3),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined', 'withdrawn')),
  decision_note text check (char_length(coalesce(decision_note, '')) <= 500),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references auth.users (id) on delete set null
);
create index if not exists featured_applications_user_idx on public.featured_applications (user_id, created_at desc);
create unique index if not exists featured_applications_one_pending on public.featured_applications (user_id) where status = 'pending';
alter table public.featured_applications enable row level security;
-- No policies: read and write only through the functions below.
revoke all on public.featured_applications from anon, authenticated;

create or replace function public.featured_applications_on() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select enabled from feature_flags where key = 'featured_applications'), false)
$$;

-- The caller's latest application (or null), and whether they may apply now.
create or replace function public.my_featured_application() returns json
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  a public.featured_applications;
  aid text;
begin
  if uid is null or not featured_applications_on() then return null; end if;
  select id into aid from artists where owner_id = uid;
  select * into a from featured_applications where user_id = uid order by created_at desc limit 1;
  return json_build_object(
    'application', case when a.id is null then null else json_build_object('id', a.id, 'status', a.status, 'statement', a.statement,
      'links', a.links, 'note', case when a.status = 'declined' then a.decision_note end, 'created_at', a.created_at, 'decided_at', a.decided_at) end,
    'featured', aid is not null and exists (select 1 from founding_artists f where f.artist_id = aid),
    'has_work', aid is not null and exists (select 1 from artworks w where w.artist_id = aid and not w.hidden and (w.release_at is null or w.release_at <= now())),
    'retry_after', case when a.status = 'declined' then a.decided_at + interval '30 days' end);
end $$;

create or replace function public.apply_to_be_featured(p_statement text, p_links text[] default '{}') returns uuid
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  aid text;
  clean_links text[];
  last public.featured_applications;
  new_id uuid;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not featured_applications_on() then raise exception 'Applications are closed right now' using errcode = 'P0001'; end if;
  select id into aid from artists where owner_id = uid;
  if aid is null then raise exception 'Publish a work first to apply' using errcode = 'P0001'; end if;
  if not exists (select 1 from artworks w where w.artist_id = aid and not w.hidden and (w.release_at is null or w.release_at <= now())) then
    raise exception 'Publish a work first to apply' using errcode = 'P0001';
  end if;
  if exists (select 1 from founding_artists where artist_id = aid) then
    raise exception 'You’re already a Founding artist' using errcode = 'P0001';
  end if;
  select * into last from featured_applications where user_id = uid order by created_at desc limit 1;
  if last.status = 'pending' then raise exception 'Your application is already being reviewed' using errcode = 'P0001'; end if;
  if last.status = 'declined' and last.decided_at > now() - interval '30 days' then
    raise exception 'You can apply again 30 days after a decision' using errcode = 'P0001';
  end if;
  if char_length(btrim(coalesce(p_statement, ''))) not between 40 and 1000 then
    raise exception 'Write between 40 and 1000 characters' using errcode = '22023';
  end if;
  select coalesce(array_agg(btrim(l)), '{}') into clean_links
    from unnest(coalesce(p_links, '{}')) as l where btrim(l) <> '';
  if cardinality(clean_links) > 3 then raise exception 'Add up to 3 links' using errcode = '22023'; end if;
  if exists (select 1 from unnest(clean_links) as l where l !~ '^https://[^[:space:]<>"]+$' or char_length(l) not between 12 and 300) then
    raise exception 'Links must start with https://' using errcode = '22023';
  end if;
  insert into featured_applications (user_id, artist_id, statement, links)
  values (uid, aid, btrim(p_statement), clean_links) returning id into new_id;
  return new_id;
end $$;

create or replace function public.withdraw_featured_application() returns void
language plpgsql security definer set search_path = public as $$
begin
  update featured_applications set status = 'withdrawn', decided_at = now()
   where user_id = auth.uid() and status = 'pending';
  if not found then raise exception 'No application to withdraw' using errcode = 'P0001'; end if;
end $$;

-- ——— Moderators ———
-- Pending applications, oldest first, with what a moderator needs to decide. No private contact details.
create or replace function public.admin_featured_applications() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  return coalesce((select json_agg(json_build_object(
      'id', a.id, 'artist_id', a.artist_id, 'name', ar.name, 'country', ar.country, 'statement', a.statement, 'links', a.links,
      'created_at', a.created_at, 'member_since', p.created_at,
      'works', (select count(*) from artworks w where w.artist_id = a.artist_id and not w.hidden),
      'previous_declines', (select count(*) from featured_applications d where d.user_id = a.user_id and d.status = 'declined'))
      order by a.created_at)
    from featured_applications a join artists ar on ar.id = a.artist_id join profiles p on p.id = a.user_id
    where a.status = 'pending'), '[]'::json);
end $$;

create or replace function public.admin_decide_featured_application(p_id uuid, p_approve boolean, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare a public.featured_applications;
begin
  if not is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  if char_length(coalesce(p_note, '')) > 500 then raise exception 'Keep the note under 500 characters' using errcode = '22023'; end if;
  update featured_applications
     set status = case when p_approve then 'approved' else 'declined' end,
         decision_note = nullif(btrim(coalesce(p_note, '')), ''), decided_at = now(), decided_by = auth.uid()
   where id = p_id and status = 'pending'
  returning * into a;
  if a.id is null then raise exception 'That application is no longer pending' using errcode = 'P0001'; end if;
  if p_approve then
    insert into founding_artists (artist_id, added_by) values (a.artist_id, auth.uid()) on conflict (artist_id) do nothing;
  end if;
  perform log_audit(case when p_approve then 'featured_application.approved' else 'featured_application.declined' end,
                    'artist', a.artist_id, jsonb_build_object('application', a.id));
  insert into notifications (user_id, kind, title, link)
  values (a.user_id, 'featured_application',
          case when p_approve then 'You’re now a Founding artist on Abremi'
               else 'Your application to be featured wasn’t accepted this time' || coalesce(': ' || a.decision_note, '') end,
          'artist/' || a.artist_id);
end $$;

revoke all on function public.featured_applications_on() from public, anon, authenticated;
revoke all on function public.my_featured_application() from public, anon;
revoke all on function public.apply_to_be_featured(text, text[]) from public, anon;
revoke all on function public.withdraw_featured_application() from public, anon;
revoke all on function public.admin_featured_applications() from public, anon;
revoke all on function public.admin_decide_featured_application(uuid, boolean, text) from public, anon;
grant execute on function public.my_featured_application() to authenticated;
grant execute on function public.apply_to_be_featured(text, text[]) to authenticated;
grant execute on function public.withdraw_featured_application() to authenticated;
grant execute on function public.admin_featured_applications() to authenticated;
grant execute on function public.admin_decide_featured_application(uuid, boolean, text) to authenticated;
