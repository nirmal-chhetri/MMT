const test = require('node:test');
const assert = require('node:assert/strict');
const { calcVideoSize, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact video + audio file size estimates', () => {
  const r = calcVideoSize('8, 10, 0');
  assert.equal(r.totalMbDecimal, 600);
  assert.throws(() => calcVideoSize('0, 10'), /out of valid range/);
  assert.throws(() => calcVideoSize('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
