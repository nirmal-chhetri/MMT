const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('oz-to-grams: converts exact unit ratios and formats output', () => {
  { const r = convert("1");
  assert.ok(Math.abs(r.values["g"] - (28.349523125)) < 0.000001, 'expected g ≈ 28.349523125, got ' + r.values["g"]);
  assert.ok(Math.abs(r.values["lb"] - (0.0625)) < 0.000001, 'expected lb ≈ 0.0625, got ' + r.values["lb"]);
  }
  { const r = convert("1 ozt");
  assert.ok(Math.abs(r.values["g"] - (31.1034768)) < 0.000001, 'expected g ≈ 31.1034768, got ' + r.values["g"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('oz-to-grams: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
