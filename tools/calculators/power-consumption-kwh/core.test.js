const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('power-consumption-kwh calculates kWh usage and utility costs', () => {
  const r = calculate('1500, 4, 0.16, 30');
  assert.equal(r.dailyKwh, 6);
  assert.equal(r.periodKwh, 180);
  assert.ok(Math.abs(r.periodCost - 28.8) < 1e-9);

  const z = calculate('-0, 4, 0.16');
  assert.equal(Object.is(z.dailyKwh, 0), true);
  assert.match(format('1500, 4, 0.16'), /Daily usage\s+: 6 kWh/);
  assert.throws(() => calculate('1000, 25, 0.15'), /hours\/day/);
  assert.throws(() => calculate('<b>sample</b>'), /3 or 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
