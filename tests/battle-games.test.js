import { test } from 'node:test';
import assert from 'node:assert/strict';
import { todayGame, DAILY, GAMES, newLightning, lightningPick, lightningSummary, LIGHTNING_PAIRS, MIN_LOOK_MS, gamePickerHTML, lightningSummaryHTML } from '../src/ui/views/battle-games.js';
import { ArtBattleCard } from '../src/ui/components.js';

test('Classic is always first; today’s game turns daily among the three new games', () => {
  assert.equal(GAMES[0], 'classic');
  const seen = new Set();
  for (let d = 1; d <= 3; d++) seen.add(todayGame(new Date(2026, 11, d)));
  assert.deepEqual([...seen].sort(), [...DAILY].sort(), 'three days in a row show all three');
  assert.equal(todayGame(new Date(2026, 11, 21, 1)), todayGame(new Date(2026, 11, 21, 23)), 'the same all day');
  assert.notEqual(todayGame(new Date(2026, 11, 21)), 'classic');
});

test('Lightning: a pick before the short look is not taken; 10 picks end the round', () => {
  assert.ok(MIN_LOOK_MS > 1000, 'longer than the server’s one-vote-a-second limit');
  const r = newLightning(0);
  assert.equal(lightningPick(r, { at: MIN_LOOK_MS - 1 }), false, 'too quick');
  assert.equal(r.n, 0);
  let at = 0;
  for (let i = 0; i < LIGHTNING_PAIRS; i++) {
    at += 2000;
    r.readyAt = at - 800;
    assert.equal(lightningPick(r, { at, favourite: i % 2 === 0 }), true);
  }
  assert.equal(r.done, true);
  assert.equal(lightningPick(r, { at: at + 5000 }), false, 'nothing after the round ends');
  assert.deepEqual(lightningSummary(r), { picks: 10, seconds: 20, average: 2, favourites: 5 });
  assert.match(lightningSummaryHTML(r, { signedIn: true }), /10 picks in 20 seconds/);
  assert.match(lightningSummaryHTML(r, { signedIn: true }), /counted as a normal vote/);
  assert.match(lightningSummaryHTML(r, {}), /weren’t recorded/);
});

test('the picker marks today’s game and says every pick is a normal vote', () => {
  const html = gamePickerHTML('blind', 'live');
  assert.match(html, /data-v="blind" class="is-on"|class="is-on" data-act="battle-game" data-v="blind"/);
  assert.match(html, /Which would you live with\?.*Today/s);
  assert.match(html, /Every pick counts as a normal vote/);
});

test('Blind cards hide the title, artist and rating until the pick', () => {
  const art = { id: 'w1', title: 'Secret Title', image: 'https://example.test/a.jpg' };
  const artist = { id: 'a1', name: 'Hidden Name' };
  const blind = ArtBattleCard(art, { artist, index: 0, elo: 1234, result: null, blind: true });
  const caption = blind.slice(blind.indexOf('battle-caption'));
  assert.doesNotMatch(caption, /Secret Title|Hidden Name|1234/);
  assert.match(caption, /Work A/);
  const after = ArtBattleCard(art, { artist, index: 0, elo: 1234, result: { state: 'won', delta: '+8', note: '' }, blind: true });
  assert.match(after, /Secret Title/);
  assert.match(after, /Hidden Name/);
});
