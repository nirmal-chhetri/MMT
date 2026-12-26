const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('mph-to-kmh: converts exact unit ratios and formats output', () => {
  { const r = convert("60");
  assert.ok(Math.abs(r.values["fps"] - (88)) < 0.000001, 'expected fps ≈ 88, got ' + r.values["fps"]);
  assert.ok(Math.abs(r.values["kmh"] - (96.56064)) < 0.000001, 'expected kmh ≈ 96.56064, got ' + r.values["kmh"]);
  }
  { const r = convert("100 km/h");
  assert.ok(Math.abs(r.values["mph"] - (62.13711922373339)) < 0.000001, 'expected mph ≈ 62.13711922373339, got ' + r.values["mph"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('mph-to-kmh: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
