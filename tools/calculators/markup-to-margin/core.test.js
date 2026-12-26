const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('markup-to-margin: exact math, modes, and boundary guards', () => {
  const r = calculate('50%');
  assert.ok(Math.abs(r.marginPct - 100 / 3) < 1e-9); assert.equal(r.multiplier, 1.5);
  const rev = calculate('25%', 'Margin % → Markup %');
  assert.ok(Math.abs(rev.markupPct - 100 / 3) < 1e-9);
  assert.equal(Object.is(calculate('-0').marginPct, 0), true);
  assert.throws(() => calculate('100%', 'Margin % → Markup %'), /0%.*100%/);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
