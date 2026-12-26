const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('computes A-B, B-A, and symmetric list differences accurately', () => {
  const s = 'a\nb\nc\n---\nb\nd';
  assert.equal(run(s, 'A minus B (in A, not B)'), 'a\nc');
  assert.equal(run(s, 'B minus A (in B, not A)'), 'd');
  assert.equal(run(s, 'Symmetric difference (A ⊕ B)'), 'a\nc\nd');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
