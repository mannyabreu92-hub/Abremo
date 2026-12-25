-- Undo 0053: removes the shop_filters switch.
delete from public.feature_flags where key = 'shop_filters';
