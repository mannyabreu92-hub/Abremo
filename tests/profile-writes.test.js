import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createProfileWriteTracker } from '../src/ui/profile-writes.js';

const fakeCloud = () => {
  const sent = [];
  let release;
  const gate = () => new Promise((r) => { release = r; });
  return {
    sent,
    release: () => release(),
    hold: false,
    updateProfile(fields) { sent.push(fields); return this.hold ? gate() : Promise.resolve(); },
  };
};

test('a change made while the account loads is not undone by the older answer', async () => {
  const t = createProfileWriteTracker();
  const cloud = t.wrap(fakeCloud());
  const loadStarted = t.mark(); // syncAccount begins and reads the profile ("fan")
  await cloud.updateProfile({ role: 'artist' }); // the member taps Artist meanwhile
  assert.equal(t.fresh('role', loadStarted), false, 'the load must keep the new role');
  assert.equal(t.fresh('name', loadStarted), true, 'untouched fields still come from the server');
  assert.equal(t.fresh('role', t.mark()), true, 'the next load confirms it from the server');
});

test('a save still on its way also keeps the new value', async () => {
  const t = createProfileWriteTracker();
  const cloud = t.wrap(fakeCloud());
  cloud.hold = true;
  const saving = cloud.updateProfile({ country: 'DO' });
  const loadStarted = t.mark(); // the load starts after the change, but the save has not landed
  assert.equal(t.fresh('country', loadStarted), false);
  cloud.release();
  await saving;
  assert.equal(t.fresh('country', loadStarted), true);
});

test('a failed save is still counted as finished', async () => {
  const t = createProfileWriteTracker();
  const cloud = t.wrap({ updateProfile: () => Promise.reject(new Error('offline')) });
  await assert.rejects(cloud.updateProfile({ name: 'Ana' }), /offline/);
  assert.equal(t.fresh('name', t.mark()), true);
});

test('the save itself reaches the server unchanged', async () => {
  const t = createProfileWriteTracker();
  const raw = fakeCloud();
  const cloud = t.wrap(raw);
  assert.equal(cloud, raw);
  await cloud.updateProfile({ role: 'artist', name: 'Ana' });
  assert.deepEqual(raw.sent, [{ role: 'artist', name: 'Ana' }]);
});

test('a backend without updateProfile is left alone', () => {
  const t = createProfileWriteTracker();
  const c = {};
  assert.equal(t.wrap(c), c);
  assert.equal(t.wrap(null), null);
});
