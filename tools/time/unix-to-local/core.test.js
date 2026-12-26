const test = require('node:test');
const assert = require('node:assert/strict');
const { unixToOffset, MAX_INPUT_BYTES } = require('./core.js');
test('converts Unix timestamp to exact fixed UTC offset', () => {
  assert.equal(unixToOffset('1700000000, UTC+05:30').localIso, '2023-11-15T03:43:20.000+05:30');
  assert.throws(() => unixToOffset('abc'), /unixSeconds/);
  assert.throws(() => unixToOffset('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
