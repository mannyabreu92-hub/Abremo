-- Undo 0058: removes the museum_sound switch.
delete from public.feature_flags where key = 'museum_sound';
