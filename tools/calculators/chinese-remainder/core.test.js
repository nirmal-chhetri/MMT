const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('chinese-remainder: exact math, modes, and boundary guards', () => {
  const r = calculate('2, 3\n3, 5\n2, 7');
  assert.equal(r.x, '23'); assert.equal(r.modulus, '105');
  assert.throws(() => calculate('1, 4\n2, 4'), /no solution/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
