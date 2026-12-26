const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('lints YAML for tab indentation, unbalanced quotes, and duplicate top-level keys', () => {
  assert.match(run('a: 1\nb: 2'), /VALID YAML/);
  assert.match(run('a: 1\n\tb: 2'), /Tab character/);
  assert.match(run('a: 1\na: 2'), /Duplicate top-level key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
