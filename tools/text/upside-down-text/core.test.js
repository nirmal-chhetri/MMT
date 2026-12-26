const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('flips ASCII text upside down preserving emoji and restores cleanly', () => {
  const flipped = run('hello! 🚀', 'Flip & reverse');
  assert.ok(flipped.startsWith('🚀 ¡'));
  assert.equal(run('abc', 'Flip in place'), 'ɐqɔ');
  assert.equal(run(run('hello!', 'Flip & reverse'), 'Restore flipped'), 'hello!');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
