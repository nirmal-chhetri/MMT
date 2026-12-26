const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('deduplicates JSON arrays by deep canonical equality or key field', () => {
  assert.deepEqual(JSON.parse(run('[{"b":2,"a":1},{"a":1,"b":2}]')), [{ b: 2, a: 1 }]);
  assert.deepEqual(JSON.parse(run('[{"id":1,"v":"a"},{"id":1,"v":"b"}]', 'Dedupe by "id" field')), [{ id: 1, v: 'a' }]);
  assert.throws(() => run('__proto__\n---\n[]'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
