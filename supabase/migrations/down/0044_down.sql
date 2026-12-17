-- Undo 0044: removes the switch, the setter and the column (the marks are lost; works show unblurred).
delete from public.feature_flags where key = 'nudity_filter';
drop function if exists public.set_artwork_nudity(text, boolean);
alter table public.artworks drop column if exists contains_nudity;
