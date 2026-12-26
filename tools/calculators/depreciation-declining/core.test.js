const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('depreciation-declining caps book value at salvage floor', () => {
  const r = calculate('25000, 5000, 5');
  assert.equal(r.ratePct, 40);
  assert.equal(r.schedule[0].depreciation, 10000);
  assert.equal(r.schedule[1].depreciation, 6000);
  assert.equal(r.schedule[2].depreciation, 3600);
  assert.equal(r.schedule[3].depreciation, 400);
  assert.equal(r.schedule[4].depreciation, 0);
  assert.equal(r.endingBookValue, 5000);
  assert.equal(Object.is(calculate('1000, -0, 5').salvage, 0), true);
  assert.match(format('25000, 5000, 5'), /Annual DB rate\s+: 40%/);
  assert.throws(() => calculate('5000, 6000, 5'), /0 <= salvage <= cost/);
  assert.throws(() => calculate('<b>sample</b>'), /3 or 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
