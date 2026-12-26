const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('rent-vs-buy-ratio evaluates price-to-rent ratio and thresholds', () => {
  const r = calculate('360000, 2500');
  assert.equal(r.annualRent, 30000);
  assert.equal(r.priceToRentRatio, 12);
  assert.match(r.signal, /buying/);

  const high = calculate('600000, 2000');
  assert.equal(high.priceToRentRatio, 25);
  assert.match(high.signal, /renting/);
  assert.match(format('420000, 2200'), /Price\/rent ratio/);
  assert.throws(() => calculate('420000, 0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
