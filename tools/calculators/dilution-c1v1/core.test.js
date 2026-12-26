const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('dilution-c1v1: exact math, modes, and boundary guards', () => {
  const r = calculate('10, 2, 500');
  assert.equal(r.v1, 100); assert.equal(r.solventToAdd, 400); assert.equal(r.dilutionFactor, 5);
  assert.equal(calculate('10, 100, 500', 'Solve Final C2 (C1, V1, V2)').c2, 2);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
