-- 0060: Claim your page (switch featured_claim) and the reputation card (switch artist_reputation). Both off.
-- The 84 artists from the book (Featured pages) are not members. This lets one of them claim their page:
--   * They sign in and send a claim (how we can tell it's really them). Nothing is approved automatically:
--     a moderator approves or rejects each claim, with the reason kept here.
--   * One approved claim per page, and one page per member. When a claim is approved, other open claims for
--     the same page are rejected with a note, so exactly one person wins.
--   * Approval only links the book page to the member's Abremi artist page. It changes no role: to post work
--     the member uses today's "Post your art" (fan → artist, their own choice). Nothing is put up for sale.
--   * Oscar Abreu's critique stays on the book page. The two pages link to each other.
--   * A rejected or pending claim leaves no public trace. Only the claimant and moderators see it.
-- The reputation card (artist pages of member artists) shows only counts of real rows: member since, works,
-- admirations and treasures received (not their own, not ones a moderator excluded) and followers.
-- Small numbers are hidden (under 10 admirations or treasures, under 25 followers), never padded.
-- Rankings, votes, roles, publishing and existing security rules are unchanged.
-- Adds two switches, two tables and functions. Undo with supabase/migrations/down/0060_down.sql.

insert into public.feature_flags (key, description) values
  ('featured_claim', 'Claim your page: an artist from the book can claim their Featured page. Moderators approve each claim in Admin; approval links the page to the member’s artist page. Needs migration 0060.'),
  ('artist_reputation', 'Reputation card on member artist pages: member since, works, admirations, treasures and followers, from real activity only. Small numbers stay hidden. Needs migration 0060.')
on conflict (key) do nothing;

-- The book's pages (their slugs, as in src/data/featured/index.json).
create table if not exists public.featured_pages (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
alter table public.featured_pages enable row level security;
revoke all on public.featured_pages from anon, authenticated;
insert into public.featured_pages (slug) values
  ('wilson-abreu'), ('jose-almonte'), ('juan-andujar'), ('ney-diaz-henriquez'), ('aurora-diaz'), ('maria-dolores'),
  ('raul-emmanuel'), ('renato-encarnacion'), ('milton-felix'), ('yubo-fernandez'), ('jairo-ferreira'), ('carmelo-galicia'),
  ('pedro-gallardo'), ('francy-garcia'), ('eric-genao'), ('jose-gomez-pichardo'), ('miguel-gomez'), ('antonio-gonzales-duche'),
  ('gonzalo-borges'), ('humberto-grullon-morel'), ('antonio-guadalupe'), ('marcia-guerrero'), ('juan-gutierrez'), ('rafael-hernandez-peguero'),
  ('roberto-herrera'), ('freddy-javier'), ('americo-jimenez'), ('jhosy-jimenez'), ('luigi-jimenez'), ('hector-ledesma'),
  ('thelma-leonor'), ('jhoseph-marmolejos'), ('victor-martinez'), ('melvis-matos'), ('juan-mayi'), ('jose-ramon-medina'),
  ('lucia-mendez-rivas'), ('eurys-montero'), ('jose-morillo'), ('dustin-munoz'), ('luis-munoz'), ('aram-musset'),
  ('manuel-nina-cisneros'), ('osiris-gomez'), ('luis-oviedo'), ('john-padovani'), ('pablo-palasso'), ('jose-pelletier'),
  ('reyson-peralta'), ('rafael-perez-concepcion'), ('iris-perez'), ('mauricio-perez'), ('julieta-prissell'), ('junior-reyes-ocre'),
  ('amaurys-reyes'), ('luis-alfonso-reyes'), ('hector-reynoso'), ('geo-ripley'), ('van-robert'), ('juan-elias-rodriguez'),
  ('kikito-rodriguez'), ('carlos-romaguera'), ('joaquin-rosario'), ('mariano-sanchez'), ('ramon-sandoval'), ('wilson-santana'),
  ('engel-segura'), ('jose-sejo'), ('luz-severino'), ('jose-terrero'), ('melchol-terrero'), ('bernardo-then'),
  ('georges-thevenet'), ('cristian-tiburcio'), ('juan-trinidad'), ('alberto-ulloa'), ('remy-ulloa'), ('luvensky-valmont'),
  ('alma-vasquez'), ('joan-vidal'), ('angel-villalona'), ('franklin-rodriguez'), ('jesus-desangles'), ('gerard-ellis')
on conflict (slug) do nothing;

create table if not exists public.featured_claims (
  id uuid primary key default gen_random_uuid(),
  featured_slug text not null references public.featured_pages (slug) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  statement text not null check (char_length(statement) between 20 and 1000),
  links text[] not null default '{}' check (cardinality(links) <= 3),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'withdrawn')),
  decision_note text check (char_length(coalesce(decision_note, '')) <= 500),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references auth.users (id) on delete set null
);
create unique index if not exists featured_claims_one_owner on public.featured_claims (featured_slug) where status = 'approved';
create unique index if not exists featured_claims_one_page on public.featured_claims (user_id) where status = 'approved';
create unique index if not exists featured_claims_one_open on public.featured_claims (featured_slug, user_id) where status = 'pending';
create index if not exists featured_claims_queue on public.featured_claims (created_at) where status = 'pending';
alter table public.featured_claims enable row level security;
drop policy if exists "read own featured claims" on public.featured_claims;
create policy "read own featured claims" on public.featured_claims for select using (user_id = auth.uid());
revoke all on public.featured_claims from anon, authenticated;
grant select on public.featured_claims to authenticated; -- own rows only (policy above); writes only through the functions below

create or replace function public.featured_claim_on() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select enabled from feature_flags where key = 'featured_claim'), false)
$$;
revoke all on function public.featured_claim_on() from public, anon, authenticated;

create or replace function public.submit_featured_claim(p_slug text, p_statement text, p_links text[] default '{}')
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); clean_links text[]; s text := btrim(coalesce(p_statement, '')); c featured_claims;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not featured_claim_on() then raise exception 'Claiming pages isn’t available yet' using errcode = '42501'; end if;
  if not exists (select 1 from featured_pages where slug = p_slug) then raise exception 'That page doesn’t exist' using errcode = '22023'; end if;
  if exists (select 1 from featured_claims where featured_slug = p_slug and status = 'approved') then
    raise exception 'This page has already been claimed' using errcode = 'P0001';
  end if;
  if exists (select 1 from featured_claims where user_id = uid and status = 'approved') then
    raise exception 'You have already claimed a page' using errcode = 'P0001';
  end if;
  if exists (select 1 from featured_claims where user_id = uid and featured_slug = p_slug and status = 'pending') then
    raise exception 'Your claim for this page is already being reviewed' using errcode = 'P0001';
  end if;
  if (select count(*) from featured_claims where user_id = uid and created_at > now() - interval '30 days') >= 3 then
    raise exception 'You can send three claims every 30 days' using errcode = 'P0001';
  end if;
  if char_length(s) < 20 then raise exception 'Tell us a little more so we can check it’s you' using errcode = '22023'; end if;
  if char_length(s) > 1000 then raise exception 'Keep it under 1,000 characters' using errcode = '22023'; end if;
  select coalesce(array_agg(btrim(l)), '{}') into clean_links from unnest(coalesce(p_links, '{}')) as l where btrim(l) <> '';
  if cardinality(clean_links) > 3 then raise exception 'Add up to three links' using errcode = '22023'; end if;
  if exists (select 1 from unnest(clean_links) as l where l !~ '^https://[^[:space:]<>"]+$' or char_length(l) not between 12 and 300) then
    raise exception 'Links must start with https://' using errcode = '22023';
  end if;
  insert into featured_claims (featured_slug, user_id, statement, links) values (p_slug, uid, s, clean_links) returning * into c;
  return jsonb_build_object('id', c.id, 'slug', c.featured_slug, 'status', c.status, 'created_at', c.created_at);
end $$;
revoke all on function public.submit_featured_claim(text, text, text[]) from public, anon;
grant execute on function public.submit_featured_claim(text, text, text[]) to authenticated;

create or replace function public.withdraw_featured_claim(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update featured_claims set status = 'withdrawn', decided_at = now() where id = p_id and user_id = auth.uid() and status = 'pending';
  if not found then raise exception 'No pending claim to withdraw' using errcode = 'P0001'; end if;
end $$;
revoke all on function public.withdraw_featured_claim(uuid) from public, anon;
grant execute on function public.withdraw_featured_claim(uuid) to authenticated;

-- Public: which book pages are claimed, and the member artist page each links to (null until they post a work).
-- Never the account id.
create or replace function public.featured_claimed_pages() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when featured_claim_on() then coalesce((
    select jsonb_agg(jsonb_build_object('slug', c.featured_slug, 'artist_id', a.id) order by c.featured_slug)
    from featured_claims c left join artists a on a.owner_id = c.user_id
    where c.status = 'approved'), '[]'::jsonb) else '[]'::jsonb end
$$;
revoke all on function public.featured_claimed_pages() from public;
grant execute on function public.featured_claimed_pages() to anon, authenticated;

-- ——— Moderators ———
create or replace function public.admin_featured_claims()
returns table (id uuid, featured_slug text, statement text, links text[], created_at timestamptz,
  claimant_name text, claimant_country text, claimant_role text, email text, member_since timestamptz, artist_id text, competing integer)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  return query
    select c.id, c.featured_slug, c.statement, c.links, c.created_at, p.name, p.country, p.role, u.email::text, p.created_at,
           (select a.id from artists a where a.owner_id = c.user_id),
           (select count(*)::int from featured_claims o where o.featured_slug = c.featured_slug and o.status = 'pending' and o.id <> c.id)
    from featured_claims c join profiles p on p.id = c.user_id left join auth.users u on u.id = c.user_id
    where c.status = 'pending' order by c.created_at;
end $$;
revoke all on function public.admin_featured_claims() from public, anon;
grant execute on function public.admin_featured_claims() to authenticated;

-- Approve or reject. A reason is required to reject. Approving closes other open claims for the same page.
create or replace function public.decide_featured_claim(p_id uuid, p_approve boolean, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c featured_claims; note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if not is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  if not coalesce(p_approve, false) and note is null then raise exception 'Give a reason for rejecting' using errcode = '22023'; end if;
  if char_length(coalesce(note, '')) > 500 then raise exception 'Keep the note under 500 characters' using errcode = '22023'; end if;
  select * into c from featured_claims where id = p_id for update;
  if c.id is null or c.status <> 'pending' then raise exception 'That claim is no longer pending' using errcode = 'P0001'; end if;
  if p_approve and exists (select 1 from featured_claims where featured_slug = c.featured_slug and status = 'approved') then
    raise exception 'This page has already been claimed' using errcode = 'P0001';
  end if;
  if p_approve and exists (select 1 from featured_claims where user_id = c.user_id and status = 'approved') then
    raise exception 'This member has already claimed a page' using errcode = 'P0001';
  end if;
  update featured_claims set status = case when p_approve then 'approved' else 'rejected' end,
    decision_note = note, decided_at = now(), decided_by = auth.uid() where id = c.id returning * into c;
  if p_approve then
    update featured_claims set status = 'rejected', decision_note = 'Another claim for this page was approved.', decided_at = now(), decided_by = auth.uid()
      where featured_slug = c.featured_slug and status = 'pending';
  end if;
  insert into audit_events (actor_id, action, target_type, target_id, details)
    values (auth.uid(), case when p_approve then 'featured_claim_approved' else 'featured_claim_rejected' end, 'featured_page', c.featured_slug, jsonb_build_object('claim', c.id, 'note', note));
  return jsonb_build_object('id', c.id, 'slug', c.featured_slug, 'status', c.status);
end $$;
revoke all on function public.decide_featured_claim(uuid, boolean, text) from public, anon;
grant execute on function public.decide_featured_claim(uuid, boolean, text) to authenticated;

-- ——— Reputation card ———
create or replace function public.artist_reputation(p_artist_id text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a artists; p profiles; adm int; tre int; fol int; works int;
begin
  if not coalesce((select enabled from feature_flags where key = 'artist_reputation'), false) then return null; end if;
  select * into a from artists where id = p_artist_id;
  if a.id is null or a.owner_id is null then return null; end if; -- member artists only (no sample or studio artists)
  select * into p from profiles where id = a.owner_id;
  select count(*)::int into works from artworks w where w.artist_id = a.id and not w.hidden and (w.release_at is null or w.release_at <= now());
  select count(*) filter (where r.kind = 'like')::int, count(*) filter (where r.kind = 'super')::int into adm, tre
    from reactions r join artworks w on w.id = r.artwork_id
    where w.artist_id = a.id and not w.hidden and not r.excluded and r.user_id <> a.owner_id;
  select count(*)::int into fol from follows f where f.artist_id = a.id and f.user_id <> a.owner_id;
  return jsonb_build_object(
    'member_since', to_char(p.created_at, 'YYYY-MM'),
    'works', works,
    'admirations', case when adm >= 10 then adm end,
    'treasures', case when tre >= 10 then tre end,
    'followers', case when fol >= 25 then fol end,
    'featured_slug', case when featured_claim_on() then (select c.featured_slug from featured_claims c where c.user_id = a.owner_id and c.status = 'approved') end);
end $$;
revoke all on function public.artist_reputation(text) from public;
grant execute on function public.artist_reputation(text) to anon, authenticated;
