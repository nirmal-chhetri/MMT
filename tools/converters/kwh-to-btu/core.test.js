const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('kwh-to-btu: converts exact forward and reverse ratios', () => {
  const fwd = convert('1');
  assert.ok(Math.abs(fwd.values["BTU"] - (3412.141633127942)) < 0.0000034121416331279423);
  const rev = convert('1', "BTU → kWh");
  assert.ok(Math.abs(rev.values["kWh"] - (0.0002930710701722222)) < 1e-9);
  assert.ok(format(panelConfig.sample).includes(':'));
});

test('kwh-to-btu: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.ok(Math.abs(convert('-5').values["BTU"] - (-5 * 3412.141633127942)) < 0.00003412141633127942);
  assert.throws(() => convert(''), /Enter a value/);
  assert.throws(() => convert('5 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid number/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
