const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('db-spl-distance: exact math, modes, and boundary guards', () => {
  const r = calculate('95, 1, 10');
  assert.equal(r.deltaDb, -20); assert.equal(r.spl2, 75);
  assert.equal(calculate('95, 1, 10', 'Line Source (−10 log10(d2/d1))').spl2, 85);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
