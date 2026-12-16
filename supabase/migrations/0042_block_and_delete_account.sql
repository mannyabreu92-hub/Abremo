-- 0042: App Store requirements — block any member, and delete your own account from inside the app.
--
-- Blocking: member_blocks and is_blocked_between() already exist (0010) and are already enforced
-- everywhere (messages, comments, posts, offers, auctions, alerts). Until now you could only block
-- from inside a conversation; block_member() lets you block anyone from their page, block_author()
-- the author of a post or comment (without revealing who they are), and
-- my_blocked_members() lists the people you blocked so you can unblock them.
--
-- Deleting your account: delete_my_account('DELETE') removes your sign-in, which removes your
-- profile and everything tied to it (admirations, treasures, follows, votes, posts, comments,
-- artworks, artist page, messages, collections, notifications — every table cascades).
-- Records the business has to keep are never removed silently, so it refuses, with the reason, while:
--   • you have any order, as buyer or seller (sales records are kept; we close those accounts by hand);
--   • you run a live auction or have a bid on one;
--   • a paid plan is still billing (cancel it first so you're not charged again);
--   • you have a payout account (it's closed with the payment provider by hand).
-- The app deletes your uploaded image files (your own storage folder) just before calling this.
-- An audit entry records that an account was deleted (its id only; no name or email).
-- Undo with supabase/migrations/down/0042_down.sql (removes the functions; deleted accounts stay deleted).

-- The app shows Block and Delete account only once this switch is on (Admin › New features).
insert into public.feature_flags (key, description) values
  ('account_safety', 'Block members from their page, posts and comments, and delete your account in the app.')
on conflict (key) do nothing;

create or replace function public.block_member(p_user uuid, p_block boolean) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if p_user is null or p_user = uid then
    raise exception 'You can’t block yourself' using errcode = '22023';
  end if;
  if not exists (select 1 from profiles where id = p_user) then
    raise exception 'Member not found' using errcode = 'P0002';
  end if;
  if p_block then
    insert into member_blocks (user_id, blocked_id) values (uid, p_user) on conflict do nothing;
    update inquiries set status = 'closed' where status = 'open'
      and ((artist_user = uid and sender_id = p_user) or (artist_user = p_user and sender_id = uid));
  else
    delete from member_blocks where user_id = uid and blocked_id = p_user;
  end if;
end $$;
revoke all on function public.block_member(uuid, boolean) from public, anon;
grant execute on function public.block_member(uuid, boolean) to authenticated;

-- Block the author of a post or comment (their account id is never sent to the app).
create or replace function public.block_author(p_kind text, p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare who uuid;
begin
  if p_kind = 'post' then
    select author_id into who from posts where id = p_id;
  elsif p_kind = 'comment' then
    select author_id into who from comments where id = p_id;
  end if;
  if who is null then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  perform block_member(who, true);
end $$;
revoke all on function public.block_author(text, uuid) from public, anon;
grant execute on function public.block_author(text, uuid) to authenticated;

-- The members you blocked (names only), newest first.
create or replace function public.my_blocked_members() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', p.id, 'name', p.name, 'artist_id',
           (select a.id from artists a where a.owner_id = p.id limit 1), 'blocked_at', b.created_at) order by b.created_at desc), '[]'::json)
  from member_blocks b join profiles p on p.id = b.blocked_id
  where b.user_id = auth.uid()
$$;
revoke all on function public.my_blocked_members() from public, anon;
grant execute on function public.my_blocked_members() to authenticated;

-- Why your account can't be deleted right now, or null if it can.
create or replace function public.account_deletion_blocker(p_user uuid) returns text
language sql stable security definer set search_path = public as $$
  select case
    when exists (select 1 from orders where buyer_id = p_user or artist_user = p_user)
      then 'Your account has sales records we must keep. Contact us and we’ll close your account for you.'
    when exists (select 1 from auctions where status = 'live' and owner_id = p_user)
      or exists (select 1 from auction_bids b join auctions a on a.id = b.auction_id where a.status = 'live' and b.bidder_id = p_user)
      then 'You have a live auction or a bid on one. You can delete your account once it ends.'
    when exists (select 1 from subscriptions where user_id = p_user and source = 'billing' and status in ('active', 'trialing', 'past_due'))
      then 'Cancel your paid plan first (Membership), so you’re not charged again.'
    when exists (select 1 from payout_accounts where user_id = p_user)
      then 'Your payout account has to be closed with the payment provider. Contact us and we’ll close your account for you.'
  end
$$;
revoke all on function public.account_deletion_blocker(uuid) from public, anon, authenticated;

-- What the app shows before you confirm: whether you can delete, and if not, why.
create or replace function public.my_account_deletion_check() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('blocker', account_deletion_blocker(auth.uid()))
  where auth.uid() is not null
$$;
revoke all on function public.my_account_deletion_check() from public, anon;
grant execute on function public.my_account_deletion_check() to authenticated;

create or replace function public.delete_my_account(p_confirm text) returns void
language plpgsql security definer set search_path = public, auth as $$
declare
  uid uuid := auth.uid();
  why text;
begin
  if uid is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if p_confirm is distinct from 'DELETE' then
    raise exception 'Type DELETE to confirm' using errcode = '22023';
  end if;
  why := account_deletion_blocker(uid);
  if why is not null then
    raise exception '%', why using errcode = 'P0001';
  end if;
  insert into audit_events (actor_id, action, target_type, target_id, details)
  values (null, 'account.deleted', 'user', uid::text, '{}'::jsonb);
  delete from auth.users where id = uid; -- cascades to the profile and everything tied to it
end $$;
revoke all on function public.delete_my_account(text) from public, anon;
grant execute on function public.delete_my_account(text) to authenticated;
