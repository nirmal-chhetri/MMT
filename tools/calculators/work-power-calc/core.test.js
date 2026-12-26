const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('work-power-calc computes work, power, and angled force components', () => {
  const r = calculate('100, 15, 5');
  assert.equal(r.work, 1500);
  assert.equal(r.power, 300);

  const perp = calculate('100, 15, 5, 90');
  assert.equal(Object.is(perp.work, 0), true);

  const ang = calculate('100, 10, 5, 60');
  assert.ok(Math.abs(ang.work - 500) < 1e-9);
  assert.match(format('100, 15, 5'), /Power \(P=W\/t\)\s+: 300 W/);
  assert.throws(() => calculate('100, 15, 0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /3 or 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
