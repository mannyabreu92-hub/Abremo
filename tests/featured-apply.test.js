import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyProblem, safeLinks, featuredCardHTML, featuredQueueHTML, featuredApplySheetHTML } from '../src/ui/views/featured-apply.js';

const TEXT = 'I paint the coast of Puerto Plata at dawn, in oil, and have shown twice.';

test('the form checks length, https links and the honesty box before sending', () => {
  assert.equal(applyProblem({ statement: 'short', links: [], honest: true }), 'length');
  assert.equal(applyProblem({ statement: 'x'.repeat(1001), links: [], honest: true }), 'length');
  assert.equal(applyProblem({ statement: TEXT, links: ['http://a.example'], honest: true }), 'links');
  assert.equal(applyProblem({ statement: TEXT, links: ['javascript:alert(1)'], honest: true }), 'links');
  assert.equal(applyProblem({ statement: TEXT, links: ['', ''], honest: false }), 'honest');
  assert.equal(applyProblem({ statement: TEXT, links: ['https://a.example/me', ''], honest: true }), '');
});

test('only https links are kept, at most 3', () => {
  assert.deepEqual(safeLinks([' https://a.example ', 'http://b.example', 'https://c.example/"x', '', 'https://d.example', 'https://e.example', 'https://f.example']),
    ['https://a.example', 'https://d.example', 'https://e.example']);
});

test('the card on your own page shows the right state, and nothing once featured or while loading', () => {
  assert.equal(featuredCardHTML(null), '');
  assert.equal(featuredCardHTML({ featured: true }), '');
  assert.match(featuredCardHTML({ application: null, featured: false, has_work: false }), /Publish your first work/);
  const open = featuredCardHTML({ application: null, featured: false, has_work: true });
  assert.match(open, /data-act="feat-apply"/);
  assert.match(open, /can’t be bought, and doesn’t change rankings/);
  assert.match(featuredCardHTML({ application: { status: 'pending', created_at: '2026-12-20T00:00:00Z' }, featured: false, has_work: true }), /being reviewed[\s\S]*feat-withdraw/);
  const later = new Date(Date.now() + 10 * 864e5).toISOString();
  const declined = featuredCardHTML({ application: { status: 'declined', note: 'More <b>works</b>' }, featured: false, has_work: true, retry_after: later });
  assert.match(declined, /Not this time/);
  assert.match(declined, /More &lt;b&gt;works&lt;\/b&gt;/, 'the note is escaped');
  assert.doesNotMatch(declined, /feat-apply/);
  // After the wait, they can apply again.
  assert.match(featuredCardHTML({ application: { status: 'declined' }, featured: false, has_work: true, retry_after: '2020-01-01T00:00:00Z' }), /feat-apply/);
});

test('the sheet keeps what was typed and shows a readable error', () => {
  const html = featuredApplySheetHTML({ statement: 'Hello <there>', links: ['https://a.example'], honest: true, error: 'links' });
  assert.match(html, /Hello &lt;there&gt;/);
  assert.match(html, /value="https:\/\/a.example"/);
  assert.match(html, /id="feat-honest" type="checkbox" checked/);
  assert.match(html, /Links must start with https:\/\//);
});

test('the moderators’ list escapes text and only links https addresses, safely', () => {
  assert.match(featuredQueueHTML([]), /No applications waiting/);
  const html = featuredQueueHTML([{ id: 'a1', artist_id: 'm_x', name: '<Ana>', country: 'DO', statement: 'Hi <script>', links: ['https://ok.example', 'javascript:alert(1)'],
    created_at: '2026-12-20T00:00:00Z', member_since: '2026-11-01T00:00:00Z', works: 3, previous_declines: 1 }]);
  assert.match(html, /&lt;Ana&gt;/);
  assert.match(html, /Hi &lt;script&gt;/);
  assert.match(html, /href="https:\/\/ok.example" target="_blank" rel="noopener noreferrer nofollow"/);
  assert.doesNotMatch(html, /javascript:/);
  assert.match(html, /declined before: 1/);
  assert.match(html, /data-act="feat-decide" data-id="a1" data-v="1"/);
});
