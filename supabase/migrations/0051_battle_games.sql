-- 0051: New ways to play Art Battle (switch battle_games, off by default).
-- Blind, Lightning round and "Which would you live with?" next to Classic. Only the screen changes:
-- every pick is saved by the same cast-vote function as a Classic vote, with the same maths,
-- the same one-vote-a-second limit and the same checks. Rankings, Elo and the Index are unchanged.
-- Adds one switch row. Undo with supabase/migrations/down/0051_down.sql.

insert into public.feature_flags (key, description) values
  ('battle_games', 'New ways to play Art Battle: Blind, Lightning round (10 pairs, a short look before each pick) and "Which would you live with?". Votes are saved exactly like Classic votes. Needs migration 0051.')
on conflict (key) do nothing;
