const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates an 11-step Tailwind 50–950 shade scale preserving 500 base hex', () => {
  const css = run('#2563eb');
  assert.ok(css.includes('--color-brand-50:'));
  assert.ok(css.includes('--color-brand-500: #2563eb;'));
  assert.ok(css.includes('--color-brand-950:'));
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
