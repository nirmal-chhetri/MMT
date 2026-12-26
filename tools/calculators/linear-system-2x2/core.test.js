const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('linear-system-2x2: exact math, modes, and boundary guards', () => {
  const r = calculate('2, 3, 13\n4, -1, 5');
  assert.equal(r.x, 2); assert.equal(r.y, 3);
  const par = calculate('1, 2, 3, 2, 4, 7');
  assert.equal(par.unique, false); assert.match(par.status, /No solution/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
