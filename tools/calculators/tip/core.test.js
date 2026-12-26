const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateTip, MAX_INPUT_BYTES } = require('./core.js');

test('calculates tip, total bill, and per-person split with cent precision', () => {
  const res = calculateTip(85, 18, 2);
  assert.equal(res.tip, 15.3);
  assert.equal(res.total, 100.3);
  assert.equal(res.perPerson, 50.15);
  assert.equal(res.tipPerPerson, 7.65);

  const zero = calculateTip(-0, 0, 1);
  assert.equal(Object.is(zero.bill, 0), true);
  assert.equal(Object.is(zero.tip, 0), true);
  assert.equal(Object.is(zero.total, 0), true);
  assert.equal(Object.is(zero.perPerson, 0), true);
});

test('rejects invalid bill decimals, negative values, bad split counts, and oversized input', () => {
  assert.throws(() => calculateTip(-10, 15, 1), /between 0 and 1 billion/);
  assert.throws(() => calculateTip(10.123, 15, 1), /two decimal places/);
  assert.throws(() => calculateTip(50, -5, 1), /between 0% and 1,000%/);
  assert.throws(() => calculateTip(50, 15, 0), /whole number between 1/);
  assert.throws(() => calculateTip(50, 15, 1.5), /whole number between 1/);
  assert.throws(() => calculateTip('1'.repeat(MAX_INPUT_BYTES + 1), 15, 1), /1,024 byte limit/);
});
