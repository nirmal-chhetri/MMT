const test = require('node:test');
const assert = require('node:assert/strict');
const { computeFletcher, MAX_INPUT_BYTES } = require('./core.js');
test('matches canonical Fletcher-16 and Fletcher-32 vectors on "abcde"', () => {
  const r = computeFletcher('abcde');
  assert.equal(r.fletcher16, '0xC8F0');
  assert.equal(r.fletcher32, '0xF04FC729');
  assert.throws(() => computeFletcher('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});
