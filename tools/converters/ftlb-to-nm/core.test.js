const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('ftlb-to-nm: converts exact forward and reverse ratios', () => {
  const fwd = convert('1');
  assert.ok(Math.abs(fwd.values["Nm"] - (1.3558179483314003)) < 1.3558179483314005e-9);
  const rev = convert('1', "N·m → ft·lb");
  assert.ok(Math.abs(rev.values["ftlb"] - (0.7375621492772654)) < 1e-9);
  assert.ok(format(panelConfig.sample).includes(':'));
});

test('ftlb-to-nm: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.ok(Math.abs(convert('-5').values["Nm"] - (-5 * 1.3558179483314003)) < 1.3558179483314004e-8);
  assert.throws(() => convert(''), /Enter a value/);
  assert.throws(() => convert('5 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid number/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
