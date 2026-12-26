const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('psi-to-bar: converts exact unit ratios and formats output', () => {
  { const r = convert("1 atm");
  assert.ok(Math.abs(r.values["bar"] - (1.01325)) < 0.000001, 'expected bar ≈ 1.01325, got ' + r.values["bar"]);
  assert.ok(Math.abs(r.values["kpa"] - (101.325)) < 0.000001, 'expected kpa ≈ 101.325, got ' + r.values["kpa"]);
  assert.ok(Math.abs(r.values["mmhg"] - (760)) < 0.000001, 'expected mmhg ≈ 760, got ' + r.values["mmhg"]);
  }
  { const r = convert("32 psi");
  assert.ok(Math.abs(r.values["bar"] - (2.2063223338138753)) < 0.000001, 'expected bar ≈ 2.2063223338138753, got ' + r.values["bar"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('psi-to-bar: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
