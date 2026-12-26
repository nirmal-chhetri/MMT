const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('heat-index-convert computes NOAA Rothfusz heat index accurately', () => {
  const r = convert('90, 65%');
  assert.ok(r.heatIndexF > 101 && r.heatIndexF < 105);
  assert.match(format('90, 65%'), /Heat index \(°F\)/);
  assert.throws(() => convert('70, 50%'), />= 80 °F/);
  assert.throws(() => convert('90, 120%'), /0% and 100%/);
  assert.throws(() => convert('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
