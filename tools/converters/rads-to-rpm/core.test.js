const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('rads-to-rpm: converts exact forward and reverse ratios', () => {
  const fwd = convert('1');
  assert.ok(Math.abs(fwd.values["rpm"] - (9.549296585513721)) < 9.549296585513722e-9);
  const rev = convert('1', "RPM → rad/s");
  assert.ok(Math.abs(rev.values["rads"] - (0.10471975511965977)) < 1e-9);
  assert.ok(format(panelConfig.sample).includes(':'));
});

test('rads-to-rpm: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter a value/);
  assert.throws(() => convert('5 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid number/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
