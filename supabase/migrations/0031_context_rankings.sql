-- 0031: Contextual rankings (behind the feature switch context_rankings, 0029).
-- Two read-only views that sit alongside the Rankings, never replacing them:
--  - "New and gaining attention": real member works published in the last 30 days, by how many
--    people admired or treasured them in the last 7 days.
--  - "Popular with people who like …": the audience is members who admired or treasured at least 3
--    works of a medium or movement in the last 90 days; the list is what that audience admired or
--    treasured among real member works in the same 90 days.
-- Both count people, from counted_reactions (so excluded admirations and artists' own admirations
-- don't count), and return only totals: never who. Sample works are never ranked here.
-- The rankings math (scores, Elo, the Index) is not touched. Adds only functions; nothing is stored.
-- Undo with supabase/migrations/down/0031_down.sql.

-- A real member's work that everyone can see.
create or replace function public.context_rankable(p_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from artworks where id = p_id and owner_id is not null
    and not coalesce(hidden, false) and (release_at is null or release_at <= now()))
$$;
revoke all on function public.context_rankable(text) from public, anon, authenticated;

create or replace function public.rising_this_week() returns json
language sql stable security definer set search_path = public as $$
  with period as (select now() - interval '7 days' as t_from, now() as t_to),
  recent as (
    select r.artwork_id, r.user_id, r.kind from counted_reactions r, period p
    where r.kind in ('like', 'super') and r.created_at >= p.t_from
      and r.artwork_id in (select id from artworks where created_at >= now() - interval '30 days')
      and context_rankable(r.artwork_id)
  ),
  works as (
    select artwork_id as id, count(distinct user_id)::int as people,
      count(*) filter (where kind = 'like')::int as admirations,
      count(*) filter (where kind = 'super')::int as treasures
    from recent group by artwork_id
  )
  select json_build_object(
    'from', (select t_from from period), 'to', (select t_to from period),
    'contributors', (select count(distinct user_id)::int from recent),
    'works', coalesce((select json_agg(w order by w.people desc, w.treasures desc, w.id)
      from (select * from works order by people desc, treasures desc, id limit 20) w), '[]'::json))
$$;

-- p_ids: every work of the chosen medium or movement (the app knows them; at most 1,000).
create or replace function public.audience_ranking(p_ids text[]) returns json
language plpgsql stable security definer set search_path = public as $$
declare t_from timestamptz := now() - interval '90 days'; result json;
begin
  if p_ids is null or cardinality(p_ids) = 0 or cardinality(p_ids) > 1000 then
    raise exception 'Choose a medium or movement' using errcode = '22023';
  end if;
  with audience as (
    select user_id from counted_reactions
    where kind in ('like', 'super') and created_at >= t_from and artwork_id = any (p_ids)
    group by user_id having count(*) >= 3
  ),
  size as (select count(*)::int as n from audience),
  works as (
    select r.artwork_id as id, count(distinct r.user_id)::int as people,
      count(*) filter (where r.kind = 'like')::int as admirations,
      count(*) filter (where r.kind = 'super')::int as treasures
    from counted_reactions r join audience a on a.user_id = r.user_id
    where r.kind in ('like', 'super') and r.created_at >= t_from and context_rankable(r.artwork_id)
    group by r.artwork_id having count(distinct r.user_id) >= 2
  )
  -- Fewer than 5 people: too few to show anything without pointing at someone. Say so, show nothing.
  select json_build_object('from', t_from, 'to', now(), 'audience', size.n, 'enough', size.n >= 5,
    'works', case when size.n >= 5 then coalesce((select json_agg(w order by w.people desc, w.treasures desc, w.id)
      from (select * from works order by people desc, treasures desc, id limit 20) w), '[]'::json) else '[]'::json end)
  into result from size;
  return result;
end $$;

grant execute on function public.rising_this_week() to anon, authenticated;
grant execute on function public.audience_ranking(text[]) to anon, authenticated;
