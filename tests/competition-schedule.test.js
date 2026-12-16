import test from 'node:test';
import assert from 'node:assert/strict';
import { weeklyPeriod, monthlyPeriod, scheduledCompetitions } from '../src/core/competition-schedule.js';

const at = (s) => Date.parse(s);

test('weekly arena: Monday entries, Friday voting, next Monday close (UTC)', () => {
  const w = weeklyPeriod(at('2026-12-16T15:00:00Z')); // a Wednesday
  assert.deepEqual(w, { kind: 'weekly', title: 'Weekly Arena', key: 'weekly:2026-12-14',
    entries_open_at: '2026-12-14T00:00:00.000Z', voting_opens_at: '2026-12-18T00:00:00.000Z', voting_closes_at: '2026-12-21T00:00:00.000Z' });
  assert.equal(weeklyPeriod(at('2026-12-14T00:00:00Z')).key, 'weekly:2026-12-14', 'Monday midnight starts the week');
  assert.equal(weeklyPeriod(at('2026-12-20T23:59:00Z')).key, 'weekly:2026-12-21', 'once voting opens, next week is the one to create');
  assert.equal(weeklyPeriod(at('2026-12-17T23:59:59Z')).key, 'weekly:2026-12-14');
  assert.equal(weeklyPeriod(at('2026-12-18T00:00:00Z')).key, 'weekly:2026-12-21');
});

test('monthly arena: the 1st entries, the 22nd voting, the next 1st close (UTC), across the year end', () => {
  const m = monthlyPeriod(at('2026-11-05T10:00:00Z'));
  assert.deepEqual(m, { kind: 'monthly', title: 'Monthly Arena', key: 'monthly:2026-11',
    entries_open_at: '2026-11-01T00:00:00.000Z', voting_opens_at: '2026-11-22T00:00:00.000Z', voting_closes_at: '2026-12-01T00:00:00.000Z' });
  const next = monthlyPeriod(at('2026-12-22T00:00:00Z'));
  assert.equal(next.key, 'monthly:2027-01');
  assert.equal(next.voting_closes_at, '2027-02-01T00:00:00.000Z');
  assert.equal(monthlyPeriod(at('2027-02-21T23:59:59Z')).voting_closes_at, '2027-03-01T00:00:00.000Z', 'February closes on March 1st');
});

test('the schedule always offers one weekly and one monthly arena whose entries are still to close', () => {
  for (let t = at('2026-01-01T00:00:00Z'); t < at('2027-01-01T00:00:00Z'); t += 7 * 3600e3) {
    const list = scheduledCompetitions(t);
    assert.deepEqual(list.map((c) => c.kind), ['weekly', 'monthly']);
    for (const c of list) {
      assert.ok(Date.parse(c.voting_opens_at) > t, `${c.key} still open for entries at ${new Date(t).toISOString()}`);
      assert.ok(Date.parse(c.entries_open_at) < Date.parse(c.voting_opens_at) && Date.parse(c.voting_opens_at) < Date.parse(c.voting_closes_at));
    }
  }
});
