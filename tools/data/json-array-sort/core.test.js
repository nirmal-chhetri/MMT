const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('sorts JSON arrays of primitives and objects ascending and descending', () => {
  assert.deepEqual(JSON.parse(run('n\n---\n[{"n":3},{"n":1},{"n":2}]')), [{ n: 1 }, { n: 2 }, { n: 3 }]);
  assert.deepEqual(JSON.parse(run('[3,1,2]', 'Descending')), [3, 2, 1]);
  assert.throws(() => run('__proto__\n---\n[]'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
