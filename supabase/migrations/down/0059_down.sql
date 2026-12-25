-- Undo 0059: removes featured applications. Founding artists already approved stay featured
-- (remove them one by one in Admin if needed). Their notifications are removed.
drop function if exists public.admin_decide_featured_application(uuid, boolean, text);
drop function if exists public.admin_featured_applications();
drop function if exists public.withdraw_featured_application();
drop function if exists public.apply_to_be_featured(text, text[]);
drop function if exists public.my_featured_application();
drop function if exists public.featured_applications_on();
drop table if exists public.featured_applications;
delete from public.notifications where kind = 'featured_application';
delete from public.feature_flags where key = 'featured_applications';
