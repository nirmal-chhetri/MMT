const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('rad-to-deg: converts exact forward and reverse ratios', () => {
  const fwd = convert('1');
  assert.ok(Math.abs(fwd.values["deg"] - (57.29577951308232)) < 5.7295779513082324e-8);
  const rev = convert('1', "° → rad");
  assert.ok(Math.abs(rev.values["rad"] - (0.017453292519943295)) < 1e-9);
  assert.ok(format(panelConfig.sample).includes(':'));
});

test('rad-to-deg: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.ok(Math.abs(convert('-5').values["deg"] - (-5 * 57.29577951308232)) < 5.729577951308232e-7);
  assert.throws(() => convert(''), /Enter a value/);
  assert.throws(() => convert('5 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid number/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
