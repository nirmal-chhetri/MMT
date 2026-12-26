const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('clothing-size-us-eu converts US, UK, EU, and letter sizes accurately', () => {
  const r = convert('8 US');
  assert.equal(r.eu, '40');
  assert.equal(r.uk, '12');
  assert.equal(r.int, 'M');
  assert.equal(convert('M').us, '8');
  assert.match(format('8 US'), /EU\s+: 40/);
  assert.throws(() => convert('99 US'), /not in standard chart/);
  assert.throws(() => convert('<b>sample</b>'), /valid size/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
