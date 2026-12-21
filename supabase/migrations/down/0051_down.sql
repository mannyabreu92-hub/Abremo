-- Undo 0051: removes the battle_games switch. Votes already cast stay (they are normal votes).
delete from public.feature_flags where key = 'battle_games';
