const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('frequency-converter: converts exact unit ratios and formats output', () => {
  { const r = convert("60 Hz");
  assert.ok(Math.abs(r.values["rpm"] - (3600)) < 0.000001, 'expected rpm ≈ 3600, got ' + r.values["rpm"]);
  assert.ok(Math.abs(r.values["rads"] - (376.99111843077515)) < 0.000001, 'expected rads ≈ 376.99111843077515, got ' + r.values["rads"]);
  }
  { const r = convert("2.4 GHz");
  assert.ok(Math.abs(r.values["MHz"] - (2400)) < 0.000001, 'expected MHz ≈ 2400, got ' + r.values["MHz"]);
  assert.ok(Math.abs(r.values["kHz"] - (2400000)) < 0.000001, 'expected kHz ≈ 2400000, got ' + r.values["kHz"]);
  }
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(out.includes(':'));
});

test('frequency-converter: normalizes -0 and rejects invalid, HTML, and oversized inputs', () => {
  const z = convert('-0');
  assert.equal(Object.is(z.base, 0), true);
  assert.ok(!format('-0').includes('-0'));
  assert.throws(() => convert('-5'), /cannot be negative/);
  assert.throws(() => convert(''), /Enter/);
  assert.throws(() => convert('10 bogusunit'), /Unknown unit/);
  assert.throws(() => convert('<b>sample</b>'), /valid|Unknown/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
