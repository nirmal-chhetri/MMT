const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('shuffles lines and words preserving all elements without loss', () => {
  const src = 'a\nb\nc\nd\ne';
  const out = run(src, 'Shuffle lines').split('\n');
  assert.deepEqual(out.slice().sort(), ['a', 'b', 'c', 'd', 'e']);
  const det1 = run(src, 'Deterministic shuffle (sorted hash)');
  const det2 = run(src, 'Deterministic shuffle (sorted hash)');
  assert.equal(det1, det2);
  assert.deepEqual(det1.split('\n').sort(), ['a', 'b', 'c', 'd', 'e']);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
