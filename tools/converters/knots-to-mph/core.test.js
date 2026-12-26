const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('knots-to-mph: converts exact unit ratios and formats output', () => {
  { const r = convert("1");
  assert.ok(Math.abs(r.values["kmh"] - (1.852)) < 0.000001, 'expected kmh ≈ 1.852, got ' + r.values["kmh"]);
  assert.ok(Math.abs(r.values["mph"] - (1.1507794480235425)) < 0.000001, 'expected mph ≈ 1.1507794480235425, got ' + r.values["mph"]);
  }
  { const r = convert("100 kn");
  assert.ok(Math.abs(r.values["kmh"] - (185.2)) < 0.000001, 'expected kmh ≈ 185.2, got ' + r.values["kmh"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('knots-to-mph: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
