-- 0047: "The Taste Map talks back" (switch taste_voice, off by default).
-- After every 10th pick on Find your taste, one true sentence about the member's last picks, with the
-- exact counts (medium and movement only, never colour), then a "test" pair. It is worked out in the
-- app from the picks already saved by 0030; nothing new is stored. Picks still never feed rankings,
-- battles or the Index. Needs the discovery_loop switch on too.
-- Adds one switch row only. Undo with supabase/migrations/down/0047_down.sql.

insert into public.feature_flags (key, description) values
  ('taste_voice', 'The Taste Map talks back: after every 10 picks on Find your taste, one true sentence from the member’s own picks (with counts), then a test pair. Needs discovery_loop on. Needs migration 0047.')
on conflict (key) do nothing;
