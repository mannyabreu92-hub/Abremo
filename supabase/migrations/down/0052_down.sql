-- Undo 0052: removes invite links and the counts of who joined with them.
drop function if exists public.claim_friend_link(text);
drop function if exists public.my_friend_link();
drop function if exists public.invite_friends_on();
drop table if exists public.friend_joins;
drop table if exists public.friend_links;
delete from public.feature_flags where key = 'invite_friends';
