const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('pool-volume-calc: exact math, modes, and boundary guards', () => {
  const r = calculate('20, 10, 4, 6');
  assert.equal(r.cuFt, 1000); assert.ok(Math.abs(r.usGallons - 7480.51948) < 0.01);
  assert.ok(calculate('18, 4', 'Round (diameter ft, avgDepth ft)').usGallons > 7600);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
