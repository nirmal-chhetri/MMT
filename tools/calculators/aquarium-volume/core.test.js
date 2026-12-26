const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('aquarium-volume: exact math, modes, and boundary guards', () => {
  const r = calculate('24, 12, 16');
  assert.ok(Math.abs(r.usGallons - (24 * 12 * 16) / 231) < 1e-6);
  assert.equal(calculate('100, 50, 40', 'Centimeters (L, W, H)').liters, 200);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
