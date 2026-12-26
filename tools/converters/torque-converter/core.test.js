const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('torque-converter: converts exact unit ratios and formats output', () => {
  { const r = convert("1 lb-ft");
  assert.ok(Math.abs(r.values["lbin"] - (12)) < 0.000001, 'expected lbin ≈ 12, got ' + r.values["lbin"]);
  assert.ok(Math.abs(r.values["Nm"] - (1.3558179483314003)) < 0.000001, 'expected Nm ≈ 1.3558179483314003, got ' + r.values["Nm"]);
  }
  { const r = convert("9.80665 Nm");
  assert.ok(Math.abs(r.values["kgfm"] - (1)) < 0.000001, 'expected kgfm ≈ 1, got ' + r.values["kgfm"]);
  assert.ok(Math.abs(r.values["kgfcm"] - (100)) < 0.000001, 'expected kgfcm ≈ 100, got ' + r.values["kgfcm"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('torque-converter: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.ok(convert('-5').values["Nm"] === -5);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
