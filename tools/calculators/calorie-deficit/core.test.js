const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('calorie-deficit: exact math, modes, and boundary guards', () => {
  const imp = calculate('2400, 500, 10', 'Imperial (TDEE, deficit kcal, goalLoss lb)');
  assert.equal(imp.dailyTarget, 1900); assert.equal(imp.weeklyLoss, 1); assert.equal(imp.weeks, 10);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
