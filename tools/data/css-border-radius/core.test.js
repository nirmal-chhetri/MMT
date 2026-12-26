const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('simplifies CSS border-radius shorthand, elliptical syntax, and design tokens', () => {
  assert.ok(run('12 12 12 12 px').includes('border-radius: 12px;'));
  assert.ok(run('12 0 12 0 px').includes('border-radius: 12px 0;'));
  assert.ok(run('30 70 70 30 / 30 30 70 70 %', 'Elliptical (horizontal / vertical)').includes('30% 70% 70% 30% / 30% 30% 70% 70%'));
  assert.ok(run('8', 'Design-system scale tokens').includes('--radius-pill: 9999px;'));
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
