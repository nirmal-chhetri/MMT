const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('computes PARIS Morse dit/dah durations accurately', () => {
  const out = run('20\n---\nPARIS');
  assert.match(out, /Dit \(1 unit\):\s+60\.0 ms/);
  assert.match(out, /Dah \(3 units\):\s+180\.0 ms/);
  assert.throws(() => run('0\n---\nSOS'), /between 1 and 200/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
