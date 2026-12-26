const test = require('node:test');
const assert = require('node:assert/strict');
const { ROWS, lookup, MAX_INPUT_BYTES } = require('./core.js');
test('searches offline reference table accurately', () => {
  assert.ok(ROWS.length >= 8);
  assert.ok(lookup("YouTube Thumbnail").some(r => r.join(' ').includes("1280 × 720")));
});
test('rejects unmatched queries and oversized input', () => {
  assert.throws(() => lookup('zzz_nomatch_xyz'), /No entry matches/);
  assert.throws(() => lookup('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
