-- 0053: Shop filter panel (switch shop_filters, off by default).
-- A Filters button on the Shop opens a panel: Sort, Category, Style and Price, with Clear and
-- "Show N artworks" (the real count). Filtering happens in the app on works already shown;
-- nothing about sales, prices or rankings changes. Adds one switch row.
-- Undo with supabase/migrations/down/0053_down.sql.

insert into public.feature_flags (key, description) values
  ('shop_filters', 'Shop filter panel: Sort, Category, Style and Price in one panel, with Clear and "Show N artworks". Needs migration 0053.')
on conflict (key) do nothing;
