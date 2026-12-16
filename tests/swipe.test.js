import test from 'node:test';
import assert from 'node:assert/strict';
import { swipeAction, swipeLean, swipeReaction, artOfTheDay, SWIPE_DISTANCE } from '../src/core/swipe.js';

test('a swipe right admires, left passes, up treasures; short drags spring back', () => {
  assert.equal(swipeAction(SWIPE_DISTANCE + 1, 10), 'like');
  assert.equal(swipeAction(-SWIPE_DISTANCE - 1, -10), 'pass');
  assert.equal(swipeAction(10, -SWIPE_DISTANCE - 1), 'super');
  assert.equal(swipeAction(40, 5), null, 'too short');
  assert.equal(swipeAction(0, 0), null);
});

test('a quick flick counts even when short, but a tiny twitch does not', () => {
  assert.equal(swipeAction(50, 0, { vx: 0.9 }), 'like');
  assert.equal(swipeAction(-50, 0, { vx: -0.9 }), 'pass');
  assert.equal(swipeAction(0, -50, { vy: -0.9 }), 'super');
  assert.equal(swipeAction(30, 0, { vx: 9 }), null, 'a twitch, however fast, is not a swipe');
});

test('dragging down never acts (it is a scroll), and diagonal up-and-across goes by the larger move', () => {
  assert.equal(swipeAction(0, 300), null);
  assert.equal(swipeAction(20, 300, { vy: 3 }), null);
  assert.equal(swipeAction(150, -100), 'like');
  assert.equal(swipeAction(60, -150), 'super');
});

test('the card leans toward the action while dragging', () => {
  assert.equal(swipeLean(5, 5), null);
  assert.equal(swipeLean(40, 0), 'like');
  assert.equal(swipeLean(-40, 0), 'pass');
  assert.equal(swipeLean(0, -40), 'super');
  assert.equal(swipeLean(0, 40), null);
});

test('a swipe never takes away an admiration or a treasure', () => {
  assert.equal(swipeReaction('like', undefined), 'like');
  assert.equal(swipeReaction('like', 'pass'), 'like');
  assert.equal(swipeReaction('like', 'like'), null);
  assert.equal(swipeReaction('like', 'super'), null);
  assert.equal(swipeReaction('super', 'like'), 'super');
  assert.equal(swipeReaction('super', 'super'), null);
  assert.equal(swipeReaction('pass', undefined), 'pass');
  assert.equal(swipeReaction('pass', 'like'), null);
  assert.equal(swipeReaction('pass', 'super'), null);
  assert.equal(swipeReaction('pass', 'pass'), null);
});

test('Art of the Day: the homepage painting, else the Daily Masterpiece, else the top work', () => {
  const a = { id: 'a' }, b = { id: 'b' }, c = { id: 'c' };
  assert.equal(artOfTheDay({ hung: a, masterpiece: b, top: c }), a);
  assert.equal(artOfTheDay({ masterpiece: b, top: c }), b);
  assert.equal(artOfTheDay({ top: c }), c);
  assert.equal(artOfTheDay(), null);
});
