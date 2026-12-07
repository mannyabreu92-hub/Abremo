-- Undo 0026 (movement pages). Removes movements and their tags; the works themselves are untouched.
drop function if exists public.admin_save_movement(text, text, text, text, integer, boolean);
drop function if exists public.admin_movements();
drop function if exists public.set_artwork_movement(text, text);
drop function if exists public.movement_tags();
drop function if exists public.movement_page(text);
drop function if exists public.movements_list();
drop function if exists public.movement_visible_work(artworks);
drop table if exists public.artwork_movements;
drop table if exists public.movements;
