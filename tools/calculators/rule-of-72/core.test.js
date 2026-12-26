const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('rule-of-72 calculates Rule of 72 and exact doubling time/rate', () => {
  const r = calculate('8%');
  assert.equal(r.rule72Years, 9);
  assert.ok(Math.abs(r.exactYears - Math.LN2 / Math.log(1.08)) < 1e-4);

  const rev = calculate('10', 'Years → Required Rate %');
  assert.equal(rev.rule72Rate, 7.2);
  assert.ok(Math.abs(rev.exactRate - (Math.pow(2, 0.1) - 1) * 100) < 1e-3);
  assert.match(format('8%'), /Rule of 72 est\.\s+: 9 years/);
  assert.throws(() => calculate('0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /valid positive number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
