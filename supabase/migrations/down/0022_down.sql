-- Undo for 0022_social.sql. Deletes every post, comment, post like and content report.
-- Artist-to-artist conversations are kept, relabelled as questions.
begin;
drop function if exists public.send_artist_message(text, text);
update public.inquiries set kind = 'question' where kind = 'collaboration';
alter table public.inquiries drop constraint if exists inquiries_kind_check;
alter table public.inquiries add constraint inquiries_kind_check check (kind in ('purchase', 'commission', 'question', 'sponsorship'));
drop function if exists public.resolve_content_report(text, uuid, boolean);
drop function if exists public.admin_content_reports();
drop function if exists public.report_content(text, uuid, text);
drop function if exists public.social_comments(uuid, text);
drop function if exists public.delete_comment(uuid);
drop function if exists public.add_comment(uuid, text, text);
drop function if exists public.social_post(uuid);
drop function if exists public.social_feed(text, text, timestamptz, integer);
drop function if exists public.post_json(public.posts, uuid);
drop function if exists public.set_post_like(uuid, boolean);
drop function if exists public.delete_post(uuid);
drop function if exists public.create_post(text, text, text);
drop function if exists public.social_author(uuid);
drop table if exists public.content_reports;
drop table if exists public.comments;
drop table if exists public.post_likes;
drop table if exists public.posts;
commit;
