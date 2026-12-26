const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('gforce-to-ms2: converts exact forward and reverse ratios', () => {
  const fwd = convert('1');
  assert.ok(Math.abs(fwd.values["ms2"] - (9.80665)) < 9.80665e-9);
  const rev = convert('1', "m/s² → g");
  assert.ok(Math.abs(rev.values["g0"] - (0.10197162129779283)) < 1e-9);
  assert.ok(format(panelConfig.sample).includes(':'));
});

test('gforce-to-ms2: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.ok(Math.abs(convert('-5').values["ms2"] - (-5 * 9.80665)) < 9.806650000000001e-8);
  assert.throws(() => convert(''), /Enter a value/);
  assert.throws(() => convert('5 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid number/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
