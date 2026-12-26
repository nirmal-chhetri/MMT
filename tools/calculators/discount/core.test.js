const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateDiscount, maxInputBytes, panelConfig } = require('./core.js');

test('discount: rounds savings once and retains original total', () => {
  assert.deepEqual(calculateDiscount(19.99, 50), { 'Final price': 9.99, 'You save': 10 });
  assert.deepEqual(panelConfig.run(100, 20), { 'Final price': 80, 'You save': 20 });
  assert.deepEqual(calculateDiscount(0, 100), { 'Final price': 0, 'You save': 0 });
});

test('discount: rejects out-of-range, >2 decimals, and oversized input', () => {
  assert.throws(() => calculateDiscount(20, 105), /between 0 and 100/);
  assert.throws(() => calculateDiscount(-5, 10), /positive price/);
  assert.throws(() => calculateDiscount(1.234, 10), /two decimal places/);
  assert.throws(() => calculateDiscount(1e9 + 1, 10), /one billion/);
  assert.throws(() => calculateDiscount('1'.repeat(maxInputBytes + 1), 10), /1,024 bytes/);
});

test('regression: normalizes -0 outputs to +0', () => {
  const res = calculateDiscount(-0, 20);
  assert.equal(Object.is(res['Final price'], 0), true);
  assert.equal(Object.is(res['You save'], 0), true);
});
