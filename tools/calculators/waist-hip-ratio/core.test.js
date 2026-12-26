const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('waist-hip-ratio: exact math, modes, and boundary guards', () => {
  const r = calculate('34, 40');
  assert.equal(r.whr, 0.85); assert.equal(r.risk, 'Low risk');
  assert.match(calculate('36, 40', 'Female Thresholds (WHO 0.85)').risk, /High/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
