-- Undo 0055: removes the artwork_details switch.
delete from public.feature_flags where key = 'artwork_details';
