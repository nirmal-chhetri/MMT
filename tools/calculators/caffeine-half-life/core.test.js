const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('caffeine-half-life: exact math, modes, and boundary guards', () => {
  const r = calculate('200, 10, 5');
  assert.equal(r.remainingMg, 50); assert.equal(r.hoursToBelow50, 10);
  assert.equal(Object.is(calculate('-0, 5').remainingMg, 0), true);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
