const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('euler-totient: exact math, modes, and boundary guards', () => {
  const r = calculate('36');
  assert.equal(r.phi, 12); assert.deepEqual(r.distinctPrimes, [2, 3]);
  assert.equal(calculate('1').phi, 1); assert.equal(calculate('97').phi, 96);
  assert.throws(() => calculate('0'), /between 1/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
