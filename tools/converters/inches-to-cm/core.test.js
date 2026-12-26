const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('inches-to-cm: converts exact unit ratios and formats output', () => {
  { const r = convert("1");
  assert.ok(Math.abs(r.values["cm"] - (2.54)) < 0.000001, 'expected cm ≈ 2.54, got ' + r.values["cm"]);
  assert.ok(Math.abs(r.values["mm"] - (25.4)) < 0.000001, 'expected mm ≈ 25.4, got ' + r.values["mm"]);
  }
  { const r = convert("12 in");
  assert.ok(Math.abs(r.values["ft"] - (1)) < 0.000001, 'expected ft ≈ 1, got ' + r.values["ft"]);
  assert.ok(Math.abs(r.values["cm"] - (30.48)) < 0.000001, 'expected cm ≈ 30.48, got ' + r.values["cm"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('inches-to-cm: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
