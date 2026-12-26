const test = require('node:test');
const assert = require('node:assert/strict');
const { escapeRegex, unescapeRegex, run, MAX_INPUT_BYTES } = require('./core.js');
test('escapes all JS RegExp metacharacters so literal text matches itself verbatim', () => {
  const lit = 'a.b*c+d?e^f$g{1}(2)|[3]\\4/5';
  const esc = escapeRegex(lit);
  assert.equal(new RegExp('^' + esc + '$').test(lit), true);
  assert.equal(unescapeRegex(esc), lit);
  assert.equal(run('a/b.c', 'Regex literal /…/'), '/a\\/b\\.c/');
});
test('rejects oversized input', () => {
  assert.throws(() => escapeRegex('a'.repeat(MAX_INPUT_BYTES + 1)), /100,000 byte limit/);
});
