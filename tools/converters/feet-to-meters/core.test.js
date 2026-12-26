const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('feet-to-meters: converts exact unit ratios and formats output', () => {
  { const r = convert("1");
  assert.ok(Math.abs(r.values["m"] - (0.3048)) < 0.000001, 'expected m ≈ 0.3048, got ' + r.values["m"]);
  assert.ok(Math.abs(r.values["in"] - (12)) < 0.000001, 'expected in ≈ 12, got ' + r.values["in"]);
  }
  { const r = convert("3 ft");
  assert.ok(Math.abs(r.values["yd"] - (1)) < 0.000001, 'expected yd ≈ 1, got ' + r.values["yd"]);
  assert.ok(Math.abs(r.values["m"] - (0.9144)) < 0.000001, 'expected m ≈ 0.9144, got ' + r.values["m"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('feet-to-meters: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
