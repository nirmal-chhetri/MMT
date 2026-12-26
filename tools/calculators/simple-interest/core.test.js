const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('simple-interest computes exact I = P*r*t', () => {
  const r = calculate('5000, 4.5%, 3');
  assert.equal(r.interest, 675);
  assert.equal(r.total, 5675);
  assert.equal(Object.is(calculate('-0, 5%, 2').interest, 0), true);
  assert.match(format('5000, 4.5%, 3'), /Simple interest\s+: 675\.00/);
  assert.throws(() => calculate('-100, 5%, 1'), /cannot be negative/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
