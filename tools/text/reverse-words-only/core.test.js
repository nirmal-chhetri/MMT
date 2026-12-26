const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('reverses word order per line and globally', () => {
  assert.equal(run('one two three\nfour five'), 'three two one\nfive four');
  assert.equal(run('a b\nc d', 'Reverse all words across text'), 'd c b a');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
