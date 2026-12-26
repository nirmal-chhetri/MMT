const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('btu-to-joules: converts exact forward and reverse ratios', () => {
  const fwd = convert('1');
  assert.ok(Math.abs(fwd.values["J"] - (1055.05585262)) < 0.00000105505585262);
  const rev = convert('1', "J → BTU");
  assert.ok(Math.abs(rev.values["BTU"] - (0.0009478171203133172)) < 1e-9);
  assert.ok(format(panelConfig.sample).includes(':'));
});

test('btu-to-joules: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.ok(Math.abs(convert('-5').values["J"] - (-5 * 1055.05585262)) < 0.0000105505585262);
  assert.throws(() => convert(''), /Enter a value/);
  assert.throws(() => convert('5 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid number/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
