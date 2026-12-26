const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('meters-to-feet: converts exact unit ratios and formats output', () => {
  { const r = convert("0.3048");
  assert.ok(Math.abs(r.values["ft"] - (1)) < 0.000001, 'expected ft ≈ 1, got ' + r.values["ft"]);
  assert.ok(Math.abs(r.values["in"] - (12)) < 0.000001, 'expected in ≈ 12, got ' + r.values["in"]);
  }
  { const r = convert("100 m");
  assert.ok(Math.abs(r.values["km"] - (0.1)) < 0.000001, 'expected km ≈ 0.1, got ' + r.values["km"]);
  assert.ok(Math.abs(r.values["ft"] - (328.0839895013123)) < 0.000001, 'expected ft ≈ 328.0839895013123, got ' + r.values["ft"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('meters-to-feet: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
