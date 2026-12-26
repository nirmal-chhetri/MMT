const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('boyles-law: exact math, modes, and boundary guards', () => {
  assert.equal(calculate('100, 2, 4').p2, 50);
  assert.equal(calculate('100, 2, 50', 'Solve V2 (P1, V1, P2)').v2, 4);
  assert.throws(() => calculate('100, 2, 0'), /must be > 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
