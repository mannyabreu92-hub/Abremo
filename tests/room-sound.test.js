import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROOM_VIEWS, soundWanted, setSoundWanted, startRoomSound } from '../src/ui/room-sound.js';

test('rooms are the Gallery Hall, the Viewing Room and Exhibitions', () => {
  assert.deepEqual([...ROOM_VIEWS].sort(), ['hall', 'show', 'viewing']);
});

test('the choice is remembered on this device, off by default', () => {
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  try {
    assert.equal(soundWanted(), false);
    setSoundWanted(true); assert.equal(soundWanted(), true);
    setSoundWanted(false); assert.equal(soundWanted(), false);
  } finally { delete globalThis.localStorage; }
});

test('without Web Audio it simply says no (no crash)', async () => {
  assert.equal(await startRoomSound(), false);
});
