-- 0022: Social basics. Posts (studio updates, work in progress), comments on posts and artworks,
-- likes on posts, reports with moderation, and messages from one artist to another.
-- Adds only; undo with supabase/migrations/down/0022_down.sql.
--
-- Nothing here touches the rankings: posts, comments and post likes are never read by any score.
-- Tables are reached only through the functions below (no direct table access for members).
-- Members are shown by display name (and artist page, if they have one); never by email or id.

-- ——— Tables ———
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null default '' check (char_length(body) <= 2000),
  image_path text,
  artwork_id text references public.artworks (id) on delete set null,
  created_at timestamptz not null default now(),
  hidden_at timestamptz,
  hidden_reason text,
  check (char_length(btrim(body)) > 0 or image_path is not null),
  check (image_path is null or split_part(image_path, '/', 1) = author_id::text)
);
create index if not exists posts_created_idx on public.posts (created_at desc);
create index if not exists posts_author_idx on public.posts (author_id, created_at desc);

create table if not exists public.post_likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  post_id uuid references public.posts (id) on delete cascade,
  artwork_id text references public.artworks (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  hidden_at timestamptz,
  hidden_reason text,
  check ((post_id is null) <> (artwork_id is null))
);
create index if not exists comments_post_idx on public.comments (post_id, created_at);
create index if not exists comments_artwork_idx on public.comments (artwork_id, created_at);
create index if not exists comments_author_idx on public.comments (author_id, created_at desc);

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('post', 'comment')),
  target_id uuid not null,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (char_length(btrim(reason)) between 3 and 500),
  status text not null default 'open' check (status in ('open', 'dismissed', 'hidden')),
  created_at timestamptz not null default now(),
  unique (kind, target_id, reporter_id)
);
create index if not exists content_reports_open_idx on public.content_reports (status, created_at);

alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.comments enable row level security;
alter table public.content_reports enable row level security;
revoke all on public.posts, public.post_likes, public.comments, public.content_reports from anon, authenticated;

-- How a member appears next to what they wrote: display name, role, and their artist page if any.
create or replace function public.social_author(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', p.name, 'role', p.role, 'artist_id', a.id, 'avatar_path', a.avatar_path)
  from profiles p left join artists a on a.owner_id = p.id where p.id = p_id
$$;
revoke all on function public.social_author(uuid) from public, anon, authenticated;

-- ——— Posts ———
create or replace function public.create_post(p_body text, p_image_path text default null, p_artwork text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  body text := btrim(coalesce(p_body, ''));
  img text := nullif(btrim(coalesce(p_image_path, '')), '');
  new_id uuid;
begin
  if uid is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if body = '' and img is null then
    raise exception 'Write something or add a photo' using errcode = '22023';
  end if;
  if char_length(body) > 2000 then
    raise exception 'Posts can be up to 2,000 characters' using errcode = '22023';
  end if;
  if img is not null and (img !~ ('^' || uid::text || '/post-[0-9a-f-]{36}\.(webp|jpg)$')
      or not exists (select 1 from storage.objects o where o.bucket_id = 'artworks' and o.name = img)) then
    raise exception 'Upload the photo before posting' using errcode = '22023';
  end if;
  if p_artwork is not null and not exists (select 1 from artworks w where w.id = p_artwork and w.owner_id = uid and not w.hidden
      and (w.release_at is null or w.release_at <= now())) then
    raise exception 'You can only attach one of your own published works' using errcode = '22023';
  end if;
  if (select count(*) from posts where author_id = uid and created_at > now() - interval '1 day') >= 10 then
    raise exception 'You can post 10 times a day' using errcode = 'P0001';
  end if;
  insert into posts (author_id, body, image_path, artwork_id) values (uid, body, img, p_artwork) returning posts.id into new_id;
  return new_id;
end $$;

-- The author deletes their own post; a moderator hides one instead (see resolve_content_report).
create or replace function public.delete_post(p_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare img text;
begin
  delete from posts where id = p_id and author_id = auth.uid() returning image_path into img;
  if not found then
    raise exception 'Post not found' using errcode = 'P0002';
  end if;
  delete from content_reports where kind = 'post' and target_id = p_id;
  return img; -- the app removes the photo from the author's folder
end $$;

create or replace function public.set_post_like(p_id uuid, p_on boolean) returns integer
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p posts;
begin
  if uid is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  select * into p from posts where id = p_id;
  if p.id is null or (p.hidden_at is not null and p.author_id <> uid) or is_blocked_between(uid, p.author_id) then
    raise exception 'Post not found' using errcode = 'P0002';
  end if;
  if p_on then
    if (select count(*) from post_likes where user_id = uid and created_at > now() - interval '1 hour') >= 300 then
      raise exception 'Slow down: too many likes in an hour' using errcode = 'P0001';
    end if;
    insert into post_likes (post_id, user_id) values (p_id, uid) on conflict do nothing;
  else
    delete from post_likes where post_id = p_id and user_id = uid;
  end if;
  return (select count(*) from post_likes where post_id = p_id);
end $$;

-- A post as members see it. Hidden posts are shown only to their author (marked hidden).
create or replace function public.post_json(p posts, viewer uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id, 'body', p.body, 'image_path', p.image_path, 'artwork_id', p.artwork_id, 'created_at', p.created_at,
    'author', social_author(p.author_id), 'mine', p.author_id = viewer, 'hidden', p.hidden_at is not null,
    'likes', (select count(*) from post_likes l where l.post_id = p.id),
    'liked', exists (select 1 from post_likes l where l.post_id = p.id and l.user_id = viewer),
    'comments', (select count(*) from comments c where c.post_id = p.id and c.hidden_at is null))
$$;
revoke all on function public.post_json(posts, uuid) from public, anon, authenticated;

-- The feed. p_scope: 'all' (everyone, newest first) or 'following' (artists you follow, and you).
-- p_artist: one artist's posts (their artist page). p_before: the created_at of the last post shown.
create or replace function public.social_feed(p_scope text default 'all', p_artist text default null,
                                              p_before timestamptz default null, p_limit integer default 20) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(x.j order by x.created_at desc), '[]'::json) from (
    select post_json(p, auth.uid()) j, p.created_at from posts p
    where (p.hidden_at is null or p.author_id = auth.uid())
      and (auth.uid() is null or not is_blocked_between(auth.uid(), p.author_id))
      and (p_before is null or p.created_at < p_before)
      and (p_artist is null or p.author_id = (select owner_id from artists where id = p_artist))
      and (coalesce(p_scope, 'all') <> 'following' or p.author_id = auth.uid()
           or exists (select 1 from follows f join artists a on a.id = f.artist_id where f.user_id = auth.uid() and a.owner_id = p.author_id))
    order by p.created_at desc
    limit least(greatest(coalesce(p_limit, 20), 1), 50)) x
$$;

create or replace function public.social_post(p_id uuid) returns json
language sql stable security definer set search_path = public as $$
  select post_json(p, auth.uid())::json from posts p
  where p.id = p_id and (p.hidden_at is null or p.author_id = auth.uid())
    and (auth.uid() is null or not is_blocked_between(auth.uid(), p.author_id))
$$;

-- ——— Comments (on a post or on an artwork) ———
create or replace function public.add_comment(p_post uuid, p_artwork text, p_body text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  owner uuid;
  what text;
  new_id uuid;
begin
  if uid is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if (p_post is null) = (p_artwork is null) then
    raise exception 'Comment on one post or one work' using errcode = '22023';
  end if;
  if char_length(btrim(coalesce(p_body, ''))) not between 1 and 1000 then
    raise exception 'Comments can be 1 to 1,000 characters' using errcode = '22023';
  end if;
  if p_post is not null then
    select author_id, 'your post' into owner, what from posts where posts.id = p_post and hidden_at is null;
    if owner is null then
      raise exception 'Post not found' using errcode = 'P0002';
    end if;
  else
    select w.owner_id, '“' || w.title || '”' into owner, what from artworks w
     where w.id = p_artwork and not w.hidden and (w.release_at is null or w.release_at <= now());
    if what is null then
      raise exception 'Artwork not found' using errcode = 'P0002';
    end if;
  end if;
  if owner is not null and is_blocked_between(uid, owner) then
    raise exception 'You can’t comment here' using errcode = '42501';
  end if;
  if (select count(*) from comments where author_id = uid and created_at > now() - interval '1 hour') >= 30
     or (select count(*) from comments where author_id = uid and created_at > now() - interval '1 day') >= 200 then
    raise exception 'Slow down: you’ve commented a lot recently' using errcode = 'P0001';
  end if;
  insert into comments (author_id, post_id, artwork_id, body) values (uid, p_post, p_artwork, btrim(p_body)) returning comments.id into new_id;
  if owner is not null and owner <> uid then
    insert into notifications (user_id, kind, title, link)
    values (owner, 'comment', (select name from profiles where profiles.id = uid) || ' commented on ' || what,
            case when p_post is not null then 'post/' || p_post else 'art/' || p_artwork end);
  end if;
  return new_id;
end $$;

-- The comment's author, the owner of the post or work it is on, or a moderator.
create or replace function public.delete_comment(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c comments;
begin
  select * into c from comments where id = p_id;
  if c.id is null or not (c.author_id = auth.uid() or is_admin()
      or exists (select 1 from posts p where p.id = c.post_id and p.author_id = auth.uid())
      or exists (select 1 from artworks w where w.id = c.artwork_id and w.owner_id = auth.uid())) then
    raise exception 'Comment not found' using errcode = 'P0002';
  end if;
  delete from comments where id = p_id;
  delete from content_reports where kind = 'comment' and target_id = p_id;
  if is_admin() and c.author_id <> auth.uid() then
    perform log_audit('comment.deleted', 'comment', p_id::text, jsonb_build_object('author', c.author_id));
  end if;
end $$;

create or replace function public.social_comments(p_post uuid default null, p_artwork text default null) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(jsonb_build_object(
    'id', c.id, 'body', c.body, 'created_at', c.created_at, 'author', social_author(c.author_id),
    'mine', c.author_id = auth.uid(), 'hidden', c.hidden_at is not null,
    'can_delete', c.author_id = auth.uid()
      or exists (select 1 from posts p where p.id = c.post_id and p.author_id = auth.uid())
      or exists (select 1 from artworks w where w.id = c.artwork_id and w.owner_id = auth.uid())
  ) order by c.created_at), '[]'::json)
  from (select * from comments c
        where ((p_post is not null and c.post_id = p_post
                and exists (select 1 from posts p where p.id = p_post and (p.hidden_at is null or p.author_id = auth.uid())))
            or (p_artwork is not null and c.artwork_id = p_artwork))
          and (c.hidden_at is null or c.author_id = auth.uid())
          and (auth.uid() is null or not is_blocked_between(auth.uid(), c.author_id))
        order by c.created_at desc limit 200) c
$$;

-- ——— Reports and moderation ———
-- Three reports from different members hide a post or comment until a moderator decides.
create or replace function public.report_content(p_kind text, p_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); author uuid;
begin
  if uid is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if p_kind = 'post' then
    select author_id into author from posts where id = p_id and hidden_at is null;
  elsif p_kind = 'comment' then
    select author_id into author from comments where id = p_id and hidden_at is null;
  else
    raise exception 'Unknown report type' using errcode = '22023';
  end if;
  if author is null then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  if author = uid then
    raise exception 'You can delete your own instead' using errcode = '22023';
  end if;
  if (select count(*) from content_reports where reporter_id = uid and created_at > now() - interval '1 day') >= 20 then
    raise exception 'You can send 20 reports a day' using errcode = 'P0001';
  end if;
  insert into content_reports (kind, target_id, reporter_id, reason) values (p_kind, p_id, uid, btrim(coalesce(p_reason, '')))
  on conflict (kind, target_id, reporter_id) do update set reason = excluded.reason, status = 'open', created_at = now();
  if (select count(*) from content_reports where kind = p_kind and target_id = p_id and status = 'open') >= 3 then
    if p_kind = 'post' then
      update posts set hidden_at = now(), hidden_reason = 'reports' where id = p_id and hidden_at is null;
    else
      update comments set hidden_at = now(), hidden_reason = 'reports' where id = p_id and hidden_at is null;
    end if;
  end if;
end $$;

create or replace function public.admin_content_reports() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then
    raise exception 'Moderators only' using errcode = '42501';
  end if;
  return (select coalesce(json_agg(r order by r.first_at), '[]'::json) from (
    select cr.kind, cr.target_id, min(cr.created_at) first_at, count(*) reports,
           json_agg(cr.reason order by cr.created_at) reasons,
           coalesce((select jsonb_build_object('body', p.body, 'image_path', p.image_path, 'hidden', p.hidden_at is not null, 'author', social_author(p.author_id))
                       from posts p where cr.kind = 'post' and p.id = cr.target_id),
                    (select jsonb_build_object('body', c.body, 'hidden', c.hidden_at is not null, 'author', social_author(c.author_id),
                                               'post_id', c.post_id, 'artwork_id', c.artwork_id)
                       from comments c where cr.kind = 'comment' and c.id = cr.target_id)) content
    from content_reports cr where cr.status = 'open'
    group by cr.kind, cr.target_id) r);
end $$;

-- p_hide true: keep it hidden from everyone but its author. false: the reports are dismissed and it is shown.
create or replace function public.resolve_content_report(p_kind text, p_id uuid, p_hide boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then
    raise exception 'Moderators only' using errcode = '42501';
  end if;
  if p_kind = 'post' then
    update posts set hidden_at = case when p_hide then coalesce(hidden_at, now()) end,
                     hidden_reason = case when p_hide then 'moderator' end where id = p_id;
  elsif p_kind = 'comment' then
    update comments set hidden_at = case when p_hide then coalesce(hidden_at, now()) end,
                        hidden_reason = case when p_hide then 'moderator' end where id = p_id;
  else
    raise exception 'Unknown report type' using errcode = '22023';
  end if;
  if not found then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  update content_reports set status = case when p_hide then 'hidden' else 'dismissed' end
   where kind = p_kind and target_id = p_id and status = 'open';
  perform log_audit(p_kind || case when p_hide then '.hidden' else '.restored' end, p_kind, p_id::text, '{}'::jsonb);
end $$;

-- ——— Artist to artist messages ———
-- A conversation of kind 'collaboration', in the same private inbox as collectors' inquiries
-- (same blocking, reporting and 3-day rule). Only members with an artist page can start one.
alter table public.inquiries drop constraint if exists inquiries_kind_check;
alter table public.inquiries add constraint inquiries_kind_check
  check (kind in ('purchase', 'commission', 'question', 'sponsorship', 'collaboration'));

create or replace function public.send_artist_message(p_artist text, p_message text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  ar artists;
  q inquiries;
begin
  if uid is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if not exists (select 1 from artists where owner_id = uid) then
    raise exception 'Publish a work first: artist messages are between artists' using errcode = '42501';
  end if;
  if (select created_at from profiles where id = uid) > now() - interval '3 days' then
    raise exception 'New accounts can send inquiries after 3 days' using errcode = '42501';
  end if;
  select * into ar from artists where id = p_artist;
  if ar.id is null or ar.owner_id is null then
    raise exception 'Sample artists can’t be contacted' using errcode = '22023';
  end if;
  if ar.owner_id = uid then
    raise exception 'That’s your own page' using errcode = '22023';
  end if;
  if is_blocked_between(uid, ar.owner_id) then
    raise exception 'You can’t contact this member' using errcode = '42501';
  end if;
  if (select count(*) from inquiries where sender_id = uid and created_at > now() - interval '1 day') >= 10 then
    raise exception 'You can start 10 conversations a day' using errcode = 'P0001';
  end if;
  if exists (select 1 from inquiries where status = 'open' and kind = 'collaboration'
               and ((sender_id = uid and artist_user = ar.owner_id) or (sender_id = ar.owner_id and artist_user = uid))) then
    raise exception 'You already have an open conversation with this artist' using errcode = 'P0001';
  end if;
  if char_length(btrim(coalesce(p_message, ''))) < 10 then
    raise exception 'Write a little more (at least 10 characters)' using errcode = '22023';
  end if;
  insert into inquiries (artwork_id, artist_id, artist_user, sender_id, kind)
  values (null, ar.id, ar.owner_id, uid, 'collaboration') returning * into q;
  insert into inquiry_messages (inquiry_id, sender_id, body) values (q.id, uid, btrim(p_message));
  insert into notifications (user_id, kind, title, link)
  values (ar.owner_id, 'inquiry', (select name from profiles where id = uid) || ', a fellow artist, sent you a message', 'inquiry/' || q.id);
  return q.id;
end $$;

-- ——— Access ———
revoke all on function public.create_post(text, text, text) from public, anon;
revoke all on function public.delete_post(uuid) from public, anon;
revoke all on function public.set_post_like(uuid, boolean) from public, anon;
revoke all on function public.add_comment(uuid, text, text) from public, anon;
revoke all on function public.delete_comment(uuid) from public, anon;
revoke all on function public.report_content(text, uuid, text) from public, anon;
revoke all on function public.admin_content_reports() from public, anon;
revoke all on function public.resolve_content_report(text, uuid, boolean) from public, anon;
revoke all on function public.send_artist_message(text, text) from public, anon;
grant execute on function public.create_post(text, text, text), public.delete_post(uuid), public.set_post_like(uuid, boolean),
  public.add_comment(uuid, text, text), public.delete_comment(uuid), public.report_content(text, uuid, text),
  public.admin_content_reports(), public.resolve_content_report(text, uuid, boolean), public.send_artist_message(text, text) to authenticated;
revoke all on function public.social_feed(text, text, timestamptz, integer) from public;
revoke all on function public.social_post(uuid) from public;
revoke all on function public.social_comments(uuid, text) from public;
grant execute on function public.social_feed(text, text, timestamptz, integer), public.social_post(uuid),
  public.social_comments(uuid, text) to anon, authenticated;
