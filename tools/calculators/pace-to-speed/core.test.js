const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('pace-to-speed: exact math, modes, and boundary guards', () => {
  const r = calculate('5:00');
  assert.equal(r.kmh, 12); assert.equal(r.paceKmStr, '5:00');
  const mi = calculate('8:00', 'min/mile → Speed');
  assert.equal(mi.mph, 7.5);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
