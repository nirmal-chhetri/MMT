const test = require('node:test');
const assert = require('node:assert/strict');
const { ROWS, lookup, MAX_INPUT_BYTES } = require('./core.js');
test('searches offline reference table accurately', () => {
  assert.ok(ROWS.length >= 8);
  assert.ok(lookup("PUT").some(r => r.join(' ').includes("Replace target resource")));
});
test('rejects unmatched queries and oversized input', () => {
  assert.throws(() => lookup('zzz_nomatch_xyz'), /No entry matches/);
  assert.throws(() => lookup('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
