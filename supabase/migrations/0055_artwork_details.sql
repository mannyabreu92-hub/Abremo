-- 0055: Artwork page upgrade (switch artwork_details, off by default).
-- A path at the top of each artwork (All artworks › Category › Artist), Previous / Next through
-- the artist's works (buttons, arrow keys, swipe), and "More by this artist" at the bottom.
-- Uses works already shown; nothing about rankings, sales or data changes. Adds one switch row.
-- Undo with supabase/migrations/down/0055_down.sql.

insert into public.feature_flags (key, description) values
  ('artwork_details', 'Artwork page upgrade: a path at the top, Previous / Next through the artist''s works, and More by this artist. Needs migration 0055.')
on conflict (key) do nothing;
