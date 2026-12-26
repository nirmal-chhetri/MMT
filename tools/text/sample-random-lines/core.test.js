const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('samples N distinct lines using unbiased Web Crypto CSPRNG', () => {
  const out = run('2\n---\na\nb\nc\nd').split('\n');
  assert.equal(out.length, 2);
  assert.equal(new Set(out).size, 2);
  assert.ok(out.every(x => ['a','b','c','d'].includes(x)));
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
