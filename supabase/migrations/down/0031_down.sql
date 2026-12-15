-- Undo 0031 (contextual rankings). Nothing was stored, so nothing is lost.
drop function if exists public.audience_ranking(text[]);
drop function if exists public.rising_this_week();
drop function if exists public.context_rankable(text);
