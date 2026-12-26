const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('unions two lists removing duplicates with optional sorting', () => {
  assert.equal(run('b\nA\n---\na\nc', 'Unique (preserve order)'), 'b\nA\nc');
  assert.equal(run('b\nA\n---\na\nc', 'Unique sorted A–Z'), 'A\nb\nc');
  assert.equal(run('A\n---\na', 'Case-sensitive unique'), 'A\na');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
