// App Review 1.2: the Terms of use are presented before signing in, as a link people can see.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('sign-in screen: the Terms of use link is underlined and in full-strength text', () => {
  const css = readFileSync(new URL('../src/ui/styles.css', import.meta.url), 'utf8');
  const rule = css.match(/\.auth-terms a \{([^}]*)\}/);
  assert.ok(rule, 'the link has its own style');
  assert.match(rule[1], /text-decoration: underline/);
  assert.match(rule[1], /color: var\(--text\)/);
  const account = readFileSync(new URL('../src/ui/views/account.js', import.meta.url), 'utf8');
  assert.equal((account.match(/class="fine auth-terms"[^\n]*href="\/terms"/g) || []).length, 2, 'both sign-in forms link to /terms');
});
