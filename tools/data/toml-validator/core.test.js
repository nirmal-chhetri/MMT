const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('validates TOML tables, assignments, and duplicate keys cleanly', () => {
  assert.match(run('a = "ok"\n[sec]\nb = 1'), /VALID TOML/);
  assert.match(run('a = 1\na = 2'), /Duplicate key/);
  assert.match(run('[bad header'), /Malformed table/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
