-- Undo 0032 (artist image-use choice). Removes every artist's saved choice.
drop function if exists public.set_image_use(text);
drop table if exists public.artist_image_use;
