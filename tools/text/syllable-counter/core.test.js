const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('counts English syllables, checks 5-7-5 haiku pattern, and computes readability', () => {
  const haiku = run('An old silent pond\nA frog jumps into the pond\nSplash silence again');
  assert.match(haiku, /5-7-5 Haiku match!/);
  assert.match(run('table', 'Per-word breakdown'), /table \(2\)/);
  assert.match(run('Simple words read well.', 'Readability summary'), /Flesch Reading Ease:/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
