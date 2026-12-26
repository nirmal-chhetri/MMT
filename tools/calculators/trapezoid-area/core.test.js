const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('trapezoid-area computes exact area and midsegment', () => {
  const r = calculate('8, 12, 5');
  assert.equal(r.midsegment, 10);
  assert.equal(r.area, 50);
  assert.match(format('8, 12, 5'), /Area\s+: 50/);
  assert.throws(() => calculate('0, 12, 5'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
