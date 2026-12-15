-- Undo 0034 (reporting artworks and artist pages). Removes every report; works a moderator hid stay hidden
-- (put them back first with resolve_work_report(..., 'restore') if you want them shown).
drop function if exists public.resolve_work_report(text, text, text);
drop function if exists public.admin_work_reports();
drop function if exists public.report_work(text, text, text, text);
drop table if exists public.work_reports;
delete from public.feature_flags where key = 'work_reports';
