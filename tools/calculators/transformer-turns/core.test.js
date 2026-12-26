const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('transformer-turns: exact math, modes, and boundary guards', () => {
  const r = calculate('120, 1000, 100');
  assert.equal(r.vs, 12); assert.equal(r.turnsRatio, 10); assert.equal(r.impedanceRatio, 100);
  assert.equal(calculate('120, 12, 1000', 'Solve Secondary Turns Ns (Vp, Vs, Np)').ns, 100);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
