const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('break-even calculates contribution margin, units, and revenue', () => {
  const r = calculate('20000, 50, 30');
  assert.equal(r.contributionMargin, 20);
  assert.equal(r.marginRatioPct, 40);
  assert.equal(r.breakEvenUnits, 1000);
  assert.equal(r.breakEvenRevenue, 50000);
  assert.match(format('20000, 50, 30'), /Break-even units\s+: 1000/);
  assert.throws(() => calculate('20000, 25, 30'), /must exceed variable cost/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
