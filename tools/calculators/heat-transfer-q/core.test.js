const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('heat-transfer-q: exact math, modes, and boundary guards', () => {
  const r = calculate('2, 4184, 25');
  assert.equal(r.joules, 209200); assert.equal(r.kcal, 50);
  assert.equal(calculate('2, 25', 'Water (c=4184 J/kg·K)').kcal, 50);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
