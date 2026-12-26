const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('splits delimited strings and joins lines cleanly', () => {
  assert.equal(run('a, b, c', 'Comma to lines'), 'a\nb\nc');
  assert.equal(run('a; b; c', 'Semicolon to lines'), 'a\nb\nc');
  assert.equal(run('a\nb\nc', 'Lines to comma'), 'a, b, c');
  assert.equal(run('a\nb\nc', 'Lines to pipe (|)'), 'a | b | c');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
