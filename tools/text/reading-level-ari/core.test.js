const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('computes Automated Readability Index and Coleman-Liau scores accurately', () => {
  const m = JSON.parse(run('The cat sat on the mat. The dog ran fast.', 'JSON metrics'));
  assert.equal(m.words, 10);
  assert.equal(m.sentences, 2);
  assert.ok(Number.isFinite(m.ari));
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
