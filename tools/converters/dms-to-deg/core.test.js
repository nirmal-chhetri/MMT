const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('dms-to-deg converts DMS with signs and hemisphere letters accurately', () => {
  assert.equal(convert('45° 30\' 0"').decimalDegrees, 45.5);
  assert.equal(convert('45° 30\' 0" S').decimalDegrees, -45.5);
  assert.match(format('37° 46\' 29.64" N'), /37\.7749°/);
  assert.throws(() => convert('45° 65\' 0"'), /less than 60/);
  assert.throws(() => convert('<b>sample</b>'), /DMS format/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
