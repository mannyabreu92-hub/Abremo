-- Undo 0035 (Abremi Originals). Removes the switch; the starter catalog shows as sample works again.
delete from public.feature_flags where key = 'studio_originals';
