const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('illuminance-converter: converts exact unit ratios and formats output', () => {
  { const r = convert("1 fc");
  assert.ok(Math.abs(r.values["lx"] - (10.763910416709722)) < 0.000001, 'expected lx ≈ 10.763910416709722, got ' + r.values["lx"]);
  }
  { const r = convert("1 phot");
  assert.ok(Math.abs(r.values["lx"] - (10000)) < 0.000001, 'expected lx ≈ 10000, got ' + r.values["lx"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('illuminance-converter: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
