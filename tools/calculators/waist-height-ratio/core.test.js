const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('waist-height-ratio: exact math, modes, and boundary guards', () => {
  const r = calculate('80, 160');
  assert.equal(r.ratio, 0.5); assert.match(r.band, /Increased/);
  assert.equal(calculate('75, 175').targetMaxWaist, 87.5);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
