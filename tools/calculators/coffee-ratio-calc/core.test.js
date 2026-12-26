const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('coffee-ratio-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('30, 16');
  assert.equal(r.waterMl, 480); assert.equal(r.yieldMl, 420);
  assert.equal(calculate('480, 16', 'From Water (mL) & Ratio 1:X').coffeeG, 30);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
