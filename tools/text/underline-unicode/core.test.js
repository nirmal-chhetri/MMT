const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('applies and removes Unicode combining underline marks', () => {
  const u = run('hi', 'Single underline (U+0332)');
  assert.equal(u, 'h\u0332i\u0332');
  assert.equal(run(u, 'Remove underline'), 'hi');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
