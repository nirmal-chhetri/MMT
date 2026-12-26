const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('base-log-change: exact math, modes, and boundary guards', () => {
  const r = calculate('81, 3');
  assert.ok(Math.abs(r.result - 4) < 1e-12);
  assert.equal(Object.is(calculate('1, 5').result, 0), true);
  assert.throws(() => calculate('81, 1'), /b ≠ 1/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
