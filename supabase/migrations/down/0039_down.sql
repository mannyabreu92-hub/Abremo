-- Undo 0039 (Swipe discovery). Removes the switch; the swipe page goes away and Start Exploring opens Discover again.
delete from public.feature_flags where key = 'swipe_discovery';
