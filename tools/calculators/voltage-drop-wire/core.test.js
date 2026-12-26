const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('voltage-drop-wire: exact math, modes, and boundary guards', () => {
  const r = calculate('120, 15, 100, 12');
  assert.ok(r.dropV > 4.5 && r.dropV < 5.2); assert.equal(r.necOk, false);
  assert.equal(Object.is(calculate('120, -0, 100, 12').dropV, 0), true);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
