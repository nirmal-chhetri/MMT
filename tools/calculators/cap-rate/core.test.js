const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('cap-rate solves cap rate, property value, and NOI', () => {
  const r = calculate('36000, 450000');
  assert.equal(r.capRatePct, 8);
  assert.equal(r.multiplier, 12.5);

  const val = calculate('36000, 8%', 'Property Value (noi, capRate%)');
  assert.equal(val.propertyValue, 450000);

  const noi = calculate('450000, 8%', 'NOI (propertyValue, capRate%)');
  assert.equal(noi.noi, 36000);
  assert.match(format('36000, 450000'), /Cap rate\s+: 8%/);
  assert.throws(() => calculate('0, 450000'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
