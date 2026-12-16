-- Undo 0043: removes the switch (the password link disappears). The review account itself stays
-- until it is deleted in Supabase › Authentication › Users.
delete from public.feature_flags where key = 'review_sign_in';
