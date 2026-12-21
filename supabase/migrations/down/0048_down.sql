-- Undo 0048: removes member search and member messages (all conversations and reports are deleted).
-- Blocks made from a conversation stay (they are ordinary blocks from 0010/0042).
drop function if exists public.resolve_member_thread_report(uuid, text);
drop function if exists public.admin_member_thread_reports();
drop function if exists public.report_member_thread(uuid, text);
drop function if exists public.block_thread_member(uuid, boolean);
drop function if exists public.member_thread(uuid);
drop function if exists public.my_member_threads();
drop function if exists public.message_member(text, text);
drop function if exists public.send_member_message(uuid, text);
drop function if exists public.member_thread_other(public.member_threads, uuid);
drop function if exists public.search_members(text);
drop function if exists public.member_messages_on();
drop table if exists public.member_thread_reports;
drop table if exists public.member_thread_messages;
drop table if exists public.member_threads;
delete from public.notifications where kind = 'message' and link like 'chat/%';
delete from public.feature_flags where key = 'member_messages';
