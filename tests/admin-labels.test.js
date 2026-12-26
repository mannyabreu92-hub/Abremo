// Every feature switch added by a migration has a readable name and description on the Admin page,
// so it never shows up as its raw key (as post_your_art briefly did).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const admin = readFileSync(new URL('src/ui/views/admin.js', root), 'utf8');
const labels = admin.slice(admin.indexOf('const FEATURE_LABELS = {'), admin.indexOf('};', admin.indexOf('const FEATURE_LABELS = {')));

test('every feature switch from the migrations has a name on the Admin page', () => {
  const dir = new URL('supabase/migrations/', root);
  const keys = new Set();
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.sql'))) {
    const sql = readFileSync(new URL(f, dir), 'utf8');
    for (const block of sql.matchAll(/insert into public\.feature_flags[^;]*;/gi)) {
      for (const m of block[0].matchAll(/\(\s*'([a-z_]+)'\s*,/g)) keys.add(m[1]);
    }
  }
  assert.ok(keys.has('post_your_art') && keys.has('nudity_filter'), `found ${[...keys].join(', ')}`);
  const missing = [...keys].filter((k) => !new RegExp(`\\n\\s+${k}: \\[`).test(labels));
  assert.deepEqual(missing, [], 'switches without a name on the Admin page');
});
