const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('splits text into N-character chunks, N-line batches, and N-word lines', () => {
  assert.equal(run('3\n---\nABCDEFG', 'Split by N characters'), 'ABC\nDEF\nG');
  assert.equal(run('2\n---\na\nb\nc', 'Group into batches of N lines'), 'a\nb\n\n---\n\nc');
  assert.equal(run('2\n---\none two three four five', 'Split every N words'), 'one two\nthree four\nfive');
  assert.throws(() => run('0\n---\nabc'), /between 1 and 10,000/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
