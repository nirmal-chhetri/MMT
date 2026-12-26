const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('exp-moving-avg: exact math, modes, and boundary guards', () => {
  const r = calculate('3; 10, 12, 14, 18');
  assert.equal(r.alpha, 0.5); assert.deepEqual(r.ema, [12, 15]);
  assert.throws(() => calculate('0; 10, 12'), /between 1/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
