-- 0033: Purchase interest (behind the feature switch purchase_interest, 0029; off by default).
-- On a member work that isn't for sale, a member can tell the artist they're interested, in one tap.
-- Unlike the anonymous waitlist (0015), this one is an explicit choice to let the artist see their
-- display name and write to them. Saying you're interested also puts the work on your waitlist, so the
-- existing "is now available" alert (0015) tells you if the artist starts selling it.
--   - set_artwork_interest: say or withdraw interest. Not on your own work, sample works, hidden or
--     unreleased works, works already for sale, or when either of you blocked the other.
--   - artist_interest: the artist sees, per work, how many are on the waitlist (a number only) and who
--     said they're interested (display name and role; never an email). Blocked members are left out.
--   - write_to_interested: the artist starts a private conversation (kind 'purchase', same inbox, blocking
--     and reporting as every other inquiry) with a member who said they're interested in that work.
-- Nothing here takes payment, and nothing here changes rankings.
-- Adds only (a switch, a table, three functions); undo with supabase/migrations/down/0033_down.sql.

insert into public.feature_flags (key, description) values
  ('purchase_interest', 'Members can tell an artist they’re interested in a work that isn’t for sale; artists see who and can write to them.')
on conflict (key) do nothing;

create table if not exists public.artwork_interest (
  artwork_id text not null references public.artworks (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  contacted_at timestamptz,
  primary key (artwork_id, user_id)
);
create index if not exists artwork_interest_user_idx on public.artwork_interest (user_id, created_at desc);
alter table public.artwork_interest enable row level security;
drop policy if exists "read own interest" on public.artwork_interest;
create policy "read own interest" on public.artwork_interest for select using (user_id = auth.uid());
revoke all on public.artwork_interest from anon, authenticated;
grant select on public.artwork_interest to authenticated;

create or replace function public.set_artwork_interest(p_artwork text, p_on boolean) returns boolean
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); w public.artworks;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not coalesce(p_on, false) then
    delete from artwork_interest where artwork_id = p_artwork and user_id = uid;
    return false;
  end if;
  select * into w from artworks where id = p_artwork;
  if w.id is null or w.owner_id is null or w.hidden or (w.release_at is not null and w.release_at > now()) then
    raise exception 'Artwork not found' using errcode = 'P0002';
  end if;
  if w.owner_id = uid then raise exception 'That’s your own work' using errcode = '22023'; end if;
  if coalesce(w.availability, 'available') in ('available', 'on_request') then
    raise exception 'This work is for sale: write to the artist instead' using errcode = '22023';
  end if;
  if is_blocked_between(uid, w.owner_id) then raise exception 'You can’t contact this member' using errcode = '42501'; end if;
  if not exists (select 1 from artwork_interest where artwork_id = w.id and user_id = uid)
     and (select count(*) from artwork_interest where user_id = uid and created_at > now() - interval '1 day') >= 30 then
    raise exception 'You can show interest in 30 works a day' using errcode = 'P0001';
  end if;
  insert into artwork_interest (artwork_id, user_id) values (w.id, uid) on conflict do nothing;
  if (select count(*) from artwork_watches where user_id = uid) < 200 then
    insert into artwork_watches (user_id, artwork_id) values (uid, w.id) on conflict do nothing;
  end if;
  return true;
end $$;
revoke all on function public.set_artwork_interest(text, boolean) from public, anon;
grant execute on function public.set_artwork_interest(text, boolean) to authenticated;

-- For the signed-in artist: every work of theirs with a waitlist or interested members.
create or replace function public.artist_interest() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(x order by x.latest desc nulls last), '[]'::json) from (
    select w.id as artwork, w.title,
           (select count(*) from artwork_watches aw where aw.artwork_id = w.id) as waitlist,
           (select coalesce(json_agg(json_build_object('user_id', i.user_id, 'name', p.name, 'role', p.role,
                                                       'at', i.created_at, 'contacted', i.contacted_at is not null)
                                     order by i.created_at desc), '[]'::json)
              from artwork_interest i join profiles p on p.id = i.user_id
             where i.artwork_id = w.id and not is_blocked_between(i.user_id, w.owner_id)) as interested,
           (select max(i.created_at) from artwork_interest i where i.artwork_id = w.id) as latest
    from artworks w
    where w.owner_id = auth.uid() and auth.uid() is not null
      and (exists (select 1 from artwork_interest i where i.artwork_id = w.id)
           or exists (select 1 from artwork_watches aw where aw.artwork_id = w.id))
  ) x
$$;
revoke all on function public.artist_interest() from public, anon;
grant execute on function public.artist_interest() to authenticated;

-- The artist writes first, to someone who said they're interested in that work. Returns the conversation.
create or replace function public.write_to_interested(p_artwork text, p_user uuid, p_message text) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); w public.artworks; q public.inquiries; existing uuid;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select * into w from artworks where id = p_artwork;
  if w.id is null or w.owner_id is distinct from uid then raise exception 'Not your artwork' using errcode = '42501'; end if;
  if not exists (select 1 from artwork_interest where artwork_id = w.id and user_id = p_user) then
    raise exception 'This member hasn’t said they’re interested' using errcode = '22023';
  end if;
  if is_blocked_between(uid, p_user) then raise exception 'You can’t contact this member' using errcode = '42501'; end if;
  select id into existing from inquiries
   where artist_user = uid and sender_id = p_user and artwork_id = w.id and status = 'open' limit 1;
  if existing is not null then return existing; end if;
  if char_length(btrim(coalesce(p_message, ''))) < 10 then
    raise exception 'Write a little more (at least 10 characters)' using errcode = '22023';
  end if;
  if (select count(*) from artwork_interest i join artworks a on a.id = i.artwork_id
       where a.owner_id = uid and i.contacted_at > now() - interval '1 day') >= 20 then
    raise exception 'You can start 20 conversations a day' using errcode = 'P0001';
  end if;
  insert into inquiries (artwork_id, artist_id, artist_user, sender_id, kind, artist_unread, sender_unread)
  values (w.id, w.artist_id, uid, p_user, 'purchase', false, true) returning * into q;
  insert into inquiry_messages (inquiry_id, sender_id, body) values (q.id, uid, btrim(p_message));
  update artwork_interest set contacted_at = now() where artwork_id = w.id and user_id = p_user;
  insert into notifications (user_id, kind, title, link)
  values (p_user, 'inquiry', (select name from artists where id = w.artist_id) || ' wrote to you about “' || w.title || '”', 'inquiry/' || q.id);
  return q.id;
end $$;
revoke all on function public.write_to_interested(text, uuid, text) from public, anon;
grant execute on function public.write_to_interested(text, uuid, text) to authenticated;
