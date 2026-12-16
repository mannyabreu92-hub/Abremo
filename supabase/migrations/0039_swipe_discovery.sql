-- 0039: Swipe discovery (a feature switch only; off by default).
-- With swipe_discovery on, the app gets a full-screen swipe page (#swipe): one work at a time, right
-- to admire, left to pass, up to treasure, opening with the Art of the Day. "Start Exploring" on the
-- homepage and a button on Discover lead to it. Swipes are stored exactly like the admire, treasure
-- and pass buttons elsewhere (reactions), so rankings, battles and the Index work as before, and
-- paid plans play no part in which works are shown. All of that lives in the app; the database only
-- holds the switch.
-- Adds one row; undo with supabase/migrations/down/0039_down.sql.

insert into public.feature_flags (key, description) values
  ('swipe_discovery', 'A full-screen swipe page: one work at a time, right to admire, left to pass, up to treasure.')
on conflict (key) do nothing;
