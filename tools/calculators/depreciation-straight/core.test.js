const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('depreciation-straight produces exact annual expense and schedule', () => {
  const r = calculate('25000, 5000, 5');
  assert.equal(r.depreciableBase, 20000);
  assert.equal(r.annualDepreciation, 4000);
  assert.equal(r.schedule.length, 5);
  assert.equal(r.schedule[4].bookValue, 5000);
  assert.equal(Object.is(calculate('1000, -0, 5').salvage, 0), true);
  assert.match(format('25000, 5000, 5'), /Annual expense\s+: 4000\.00/);
  assert.throws(() => calculate('5000, 6000, 5'), /0 <= salvage <= cost/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
