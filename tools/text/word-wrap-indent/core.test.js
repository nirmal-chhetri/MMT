const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('wraps lines preserving leading and hanging bullet indentation', () => {
  const out = run('  - alpha beta gamma delta epsilon zeta eta theta iota kappa lambda', 'Wrap 60 cols (hanging indent)');
  const lines = out.split('\n');
  assert.ok(lines.length >= 2);
  assert.ok(lines[1].startsWith('    '));
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
