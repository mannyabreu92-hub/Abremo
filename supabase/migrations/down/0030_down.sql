-- Undo 0030 (discovery loop and Taste Map). Removes every saved pick and every share link.
drop function if exists public.public_taste_map(uuid);
drop function if exists public.my_taste_share();
drop function if exists public.set_taste_sharing(boolean);
drop function if exists public.reset_taste();
drop function if exists public.delete_taste_choice(uuid);
drop function if exists public.my_taste_choices();
drop function if exists public.import_taste_choices(jsonb);
drop function if exists public.record_taste_choice(text, text);
drop function if exists public.taste_pickable(text);
drop table if exists public.taste_shares;
drop table if exists public.taste_choices;
