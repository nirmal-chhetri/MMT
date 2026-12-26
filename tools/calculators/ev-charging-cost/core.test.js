const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('ev-charging-cost: exact math, modes, and boundary guards', () => {
  const r = calculate('75, 20%, 80%, 0.15, 7.2, 90%');
  assert.equal(r.addedKwh, 45); assert.equal(r.wallKwh, 50); assert.equal(r.cost, 7.5);
  assert.throws(() => calculate('75, 80%, 20%, 0.15'), /Check ranges/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
