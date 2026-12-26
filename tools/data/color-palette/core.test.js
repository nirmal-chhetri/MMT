const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates 9-step tint/shade palettes, harmonies, and CSS variables', () => {
  const scale = run('#2557DB', 'Tints & shades (100–900)');
  assert.equal(scale.split('\n').length, 9);
  assert.match(run('#FF0000', 'Color harmonies'), /Complementary:\s+#00FFFF/);
  assert.match(run('#2557DB', 'CSS custom properties'), /--brand-500:/);
  assert.throws(() => run('not-hex'), /valid 3- or 6-digit hex/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
