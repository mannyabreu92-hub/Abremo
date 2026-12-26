-- 0049: "Post your art" (switch post_your_art, off by default).
-- Every signed-in member sees a "Post your art" button. Posting uses today's Artist role: a Fan is
-- asked once ("Post as an artist?"); a Collector or Critic is told first that switching to Artist
-- changes their vote weight and ends their verified status (only a moderator can give it back), and
-- nothing changes unless they choose it. The upload form asks them to confirm the work is their own.
-- Who may upload is unchanged (still the Artist role, 0002). Rankings maths unchanged.
-- Adds one switch row only. Undo with supabase/migrations/down/0049_down.sql.

insert into public.feature_flags (key, description) values
  ('post_your_art', 'Post your art: a button for every member to post their own work. Fans are asked once to post as an artist; collectors and critics see what switching to Artist changes first. Uploads still need the Artist role. Needs migration 0049.')
on conflict (key) do nothing;
