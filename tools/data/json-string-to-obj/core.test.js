const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('unwraps double-encoded JSON strings recursively and wraps back cleanly', () => {
  const dbl = JSON.stringify(JSON.stringify({ a: 1, inner: JSON.stringify({ b: 2 }) }));
  assert.deepEqual(JSON.parse(run(dbl)), { a: 1, inner: { b: 2 } });
  assert.equal(run('{"a":1}', 'Wrap JSON as escaped string'), JSON.stringify('{"a":1}'));
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
