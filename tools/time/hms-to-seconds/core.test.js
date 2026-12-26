const test = require('node:test');
const assert = require('node:assert/strict');
const { hmsToSeconds, MAX_INPUT_BYTES } = require('./core.js');
test('converts HH:MM:SS and Dd HH:MM:SS durations to exact total seconds', () => {
  assert.equal(hmsToSeconds('1d 02:03:04').totalSeconds, 93784);
  assert.equal(hmsToSeconds('00:01:05.5').totalSeconds, 65.5);
  assert.equal(Object.is(hmsToSeconds('-00:00:00').totalSeconds, 0), true);
});
test('rejects invalid minutes/seconds and oversized input', () => {
  assert.throws(() => hmsToSeconds('01:60:00'), /Use HH:MM:SS/);
  assert.throws(() => hmsToSeconds('0'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
