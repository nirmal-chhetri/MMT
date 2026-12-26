const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('computes list intersection across case-insensitive and exact modes', () => {
  assert.equal(run('b\nA\nc\n---\na\nb', 'Case-insensitive'), 'b\nA');
  assert.equal(run('b\nA\nc\n---\na\nb', 'Case-sensitive'), 'b');
  assert.equal(run('b\nA\nc\n---\na\nb', 'Sorted A–Z'), 'A\nb');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
