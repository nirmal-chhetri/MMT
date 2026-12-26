const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('ratio-proportion: exact math, modes, and boundary guards', () => {
  const r = calculate('3, 4, 15');
  assert.equal(r.x, 20);
  const s = calculate('1920, 1080', 'Simplify Ratio (a, b)');
  assert.equal(s.simplifiedA, 16); assert.equal(s.simplifiedB, 9);
  assert.throws(() => calculate('0, 4, 15'), /cannot be 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
