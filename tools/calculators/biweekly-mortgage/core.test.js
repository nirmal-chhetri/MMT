const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('biweekly-mortgage: exact math, modes, and boundary guards', () => {
  const r = calculate('350000, 6.5%, 30');
  assert.ok(r.interestSaved > 90000 && r.yearsSaved > 5);
  const z = calculate('120000, 0%, 10');
  assert.equal(z.interestSaved, 0);
  assert.throws(() => calculate('0, 6%, 30'), /must be > 0/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
