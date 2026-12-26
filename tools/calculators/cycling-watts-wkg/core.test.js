const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('cycling-watts-wkg: exact math, modes, and boundary guards', () => {
  const r = calculate('280, 70');
  assert.equal(r.wkg, 4);
  const t20 = calculate('300, 75', '20-min Test Avg Watts & Weight (kg)');
  assert.equal(t20.ftp, 285); assert.equal(t20.wkg, 3.8);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
