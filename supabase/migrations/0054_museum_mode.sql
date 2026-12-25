-- 0054: Museum mode, part 1 (switch museum_mode, off by default).
-- Gallery Hall (#hall): member works one at a time on a dark wall. Viewing Room (#viewing/<id>):
-- one work full screen with the artist's own description. Looking only: nothing here counts as
-- an admiration or a vote, and rankings are untouched. The Museo Abreu page is not changed.
-- Adds one switch row. Undo with supabase/migrations/down/0054_down.sql.

insert into public.feature_flags (key, description) values
  ('museum_mode', 'Museum mode: the Gallery Hall and the Viewing Room. Needs migration 0054.')
on conflict (key) do nothing;
