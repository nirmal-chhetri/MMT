const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('sqm-to-sqft: converts exact unit ratios and formats output', () => {
  { const r = convert("1 ft2");
  assert.ok(Math.abs(r.values["m2"] - (0.09290304)) < 0.000001, 'expected m2 ≈ 0.09290304, got ' + r.values["m2"]);
  assert.ok(Math.abs(r.values["in2"] - (144)) < 0.000001, 'expected in2 ≈ 144, got ' + r.values["in2"]);
  }
  { const r = convert("100 m2");
  assert.ok(Math.abs(r.values["ft2"] - (1076.391041670972)) < 0.000001, 'expected ft2 ≈ 1076.391041670972, got ' + r.values["ft2"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('sqm-to-sqft: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
