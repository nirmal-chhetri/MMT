const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('removes or replaces punctuation across all three modes', () => {
  assert.equal(run("Hello, world! It's well-built."), 'Hello world Its wellbuilt');
  assert.equal(run('a,b;c', 'Replace with spaces'), 'a b c');
  assert.equal(run("Hello, it's well-built!", 'Keep hyphens & apostrophes'), "Hello it's well-built");
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
