const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('solar-panel-sizing: exact math, modes, and boundary guards', () => {
  const r = calculate('30, 5, 400, 80%');
  assert.equal(r.requiredKw, 7.5); assert.equal(r.panelCount, 19); assert.equal(r.actualKw, 7.6);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
