const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('decomposes characters to NFD and inspects code points', () => {
  assert.equal(run('\u00e9', 'Normalize to NFD'), 'e\u0301');
  assert.match(run('\u00e9', 'Inspect NFD code points'), /U\+0301/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
