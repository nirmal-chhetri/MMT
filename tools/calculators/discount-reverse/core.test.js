const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('discount-reverse recovers original price and savings accurately', () => {
  const r = calculate('80, 20%');
  assert.equal(r.originalPrice, 100);
  assert.equal(r.saved, 20);
  assert.equal(Object.is(calculate('-0, 10%').originalPrice, 0), true);
  assert.match(format('80, 20%'), /Original price\s+: 100\.00/);
  assert.throws(() => calculate('80, 100%'), /less than 100%/);
  assert.throws(() => calculate('-10, 20%'), /cannot be negative/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
