const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('joins lines with commas, spaces, tabs, or SQL single quotes', () => {
  assert.equal(run('a\nb\nc', 'Comma + space (, )'), 'a, b, c');
  assert.equal(run("a\nb'c", 'Single-quoted CSV'), "'a', 'b''c'");
  assert.equal(run('a\nb', 'No separator'), 'ab');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
