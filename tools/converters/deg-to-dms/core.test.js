const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('deg-to-dms converts positive, negative, and rollover angles accurately', () => {
  assert.equal(convert('45.5').dms, '45° 30\' 0"');
  assert.equal(convert('-45.5').dms, '-45° 30\' 0"');
  assert.equal(convert('-0').dms, '0° 0\' 0"');
  assert.match(format('37.7749'), /37° 46'/);
  assert.throws(() => convert('<b>sample</b>'), /valid decimal/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
