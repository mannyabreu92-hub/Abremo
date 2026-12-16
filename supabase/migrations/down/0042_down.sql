-- Undo 0042: removes the block and account-deletion functions. Blocks members made stay in force
-- (they're the same table conversations use); accounts already deleted stay deleted.
drop function if exists public.delete_my_account(text);
drop function if exists public.my_account_deletion_check();
drop function if exists public.account_deletion_blocker(uuid);
drop function if exists public.my_blocked_members();
drop function if exists public.block_author(text, uuid);
drop function if exists public.block_member(uuid, boolean);
delete from public.feature_flags where key = 'account_safety';
