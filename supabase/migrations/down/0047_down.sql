-- Undo 0047: removes the taste_voice switch. Picks are untouched.
delete from public.feature_flags where key = 'taste_voice';
