const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('percentage-point: exact math, modes, and boundary guards', () => {
  const r = calculate('4%, 5%');
  assert.equal(r.percentagePoints, 1); assert.equal(r.basisPoints, 100); assert.equal(r.relativeChangePct, 25);
  assert.equal(Object.is(calculate('5%, 5%').percentagePoints, 0), true);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
