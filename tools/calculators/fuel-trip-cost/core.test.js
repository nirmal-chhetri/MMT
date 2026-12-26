const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('fuel-trip-cost: exact math, modes, and boundary guards', () => {
  const us = calculate('320, 32, 3.50, 2');
  assert.equal(us.fuelNeeded, 10); assert.equal(us.totalCost, 35); assert.equal(us.costPerPerson, 17.5);
  const m = calculate('200, 7.5, 1.80', 'Metric (km, L/100km, $/L)');
  assert.equal(m.fuelNeeded, 15); assert.equal(m.totalCost, 27);
  assert.equal(Object.is(calculate('-0, 30, 3').totalCost, 0), true);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
