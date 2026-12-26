const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('isolates repeated lines or strictly unique lines', () => {
  assert.equal(run('a\nb\na\nc\nb'), 'a\nb');
  assert.equal(run('a\nb\na\nc', 'Only unique (non-repeated) lines'), 'b\nc');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
