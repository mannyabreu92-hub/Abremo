-- 0043: a switch for "Sign in with a password" (App Store review).
-- Abremi signs members in with an emailed code. Apple's reviewers can't read our email, so they get one
-- account with a password (made by hand in Supabase › Authentication › Users, "Auto confirm user").
-- This switch only shows the password form in the app; members keep the emailed code.
-- Nothing else changes: no tables, no functions, no auth settings.
-- Undo with supabase/migrations/down/0043_down.sql.
insert into public.feature_flags (key, description) values
  ('review_sign_in', 'A “Sign in with a password” link on the sign-in screen, for the App Store review account.')
on conflict (key) do nothing;
