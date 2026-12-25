-- 0058: Museum sound (switch museum_sound, off by default).
-- An optional, very quiet room tone in the Gallery Hall, the Viewing Room and Exhibitions. It's
-- made in the browser (no audio files), off until a member taps "Sound on", and remembered on
-- their device. Nothing is stored on the server. Adds one switch row.
-- Undo with supabase/migrations/down/0058_down.sql.

insert into public.feature_flags (key, description) values
  ('museum_sound', 'Museum sound: an optional quiet room tone in the Gallery Hall, Viewing Room and Exhibitions. Off until a member taps Sound on. Needs migration 0058.')
on conflict (key) do nothing;
