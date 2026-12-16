// Automatic competitions (feature switch auto_competitions). The same UTC calendar as
// ensure_scheduled_competitions() in supabase/migrations/0040_auto_competitions.sql.
//   Weekly Arena:  entries open Monday 00:00 UTC, voting Friday 00:00, closes the next Monday 00:00.
//   Monthly Arena: entries open the 1st 00:00 UTC, voting the 22nd 00:00, closes the next 1st 00:00.
// Once a period's voting has opened, the next period is the one to create, so there is always one to enter.

const DAY = 86400e3;
const iso = (ms) => new Date(ms).toISOString();

export function weeklyPeriod(now = Date.now()) {
  const d = new Date(now);
  const midnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  let start = midnight - ((d.getUTCDay() + 6) % 7) * DAY; // back to Monday
  if (now >= start + 4 * DAY) start += 7 * DAY;
  return { kind: 'weekly', title: 'Weekly Arena', key: `weekly:${iso(start).slice(0, 10)}`,
    entries_open_at: iso(start), voting_opens_at: iso(start + 4 * DAY), voting_closes_at: iso(start + 7 * DAY) };
}

export function monthlyPeriod(now = Date.now()) {
  const d = new Date(now);
  let y = d.getUTCFullYear(), m = d.getUTCMonth();
  if (now >= Date.UTC(y, m, 1) + 21 * DAY) m += 1;
  const start = Date.UTC(y, m, 1);
  return { kind: 'monthly', title: 'Monthly Arena', key: `monthly:${iso(start).slice(0, 7)}`,
    entries_open_at: iso(start), voting_opens_at: iso(start + 21 * DAY), voting_closes_at: iso(Date.UTC(y, m + 1, 1)) };
}

/** The automatic competitions that should exist right now. */
export const scheduledCompetitions = (now = Date.now()) => [weeklyPeriod(now), monthlyPeriod(now)];
