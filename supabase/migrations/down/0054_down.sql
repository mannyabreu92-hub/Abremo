-- Undo 0054: removes the museum_mode switch.
delete from public.feature_flags where key = 'museum_mode';
