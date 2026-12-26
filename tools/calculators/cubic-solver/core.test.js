const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('cubic-solver: exact math, modes, and boundary guards', () => {
  const r3 = calculate('1, -6, 11, -6');
  assert.equal(r3.realRoots.length, 3);
  assert.ok(Math.abs(r3.realRoots[0] - 1) < 1e-9 && Math.abs(r3.realRoots[1] - 2) < 1e-9 && Math.abs(r3.realRoots[2] - 3) < 1e-9);
  const rc = calculate('1, 0, 0, -8');
  assert.equal(rc.realRoots.length, 1); assert.ok(Math.abs(rc.realRoots[0] - 2) < 1e-9);
  assert.equal(rc.complexRoots.length, 2);
  assert.throws(() => calculate('0, 1, 2, 3'), /non-zero/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
