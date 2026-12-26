-- Undo 0049: removes the post_your_art switch. Artworks and roles are untouched.
delete from public.feature_flags where key = 'post_your_art';
