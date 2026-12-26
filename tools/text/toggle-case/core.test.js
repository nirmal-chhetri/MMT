const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('inverts uppercase and lowercase letters accurately', () => {
  assert.equal(run('hELLO wORLD 123'), 'Hello World 123');
  assert.equal(run('Hello world', 'Invert first letter of each word'), 'hello World');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
