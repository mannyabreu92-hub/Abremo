-- 0035: Abremi Originals (a feature switch only; off by default).
-- With studio_originals on, the starter catalog is shown as Abremi Originals: every generative work is
-- credited to Abremi's own studio instead of made-up sample artists, painted with the luminous renderer,
-- and offered "price on request" with an Inquire button that writes to the contact email. Nothing is paid
-- in the app, there is no commission, and rankings work exactly as before (only real members' activity).
-- All of that lives in the app; the database only holds the switch.
-- Adds one row; undo with supabase/migrations/down/0035_down.sql.

insert into public.feature_flags (key, description) values
  ('studio_originals', 'The starter catalog becomes Abremi Originals by Abremi’s own studio, price on request.')
on conflict (key) do nothing;
