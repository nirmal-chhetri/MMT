const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts NDJSON to JSON array, back to NDJSON, and validates line errors', () => {
  const nd = '{"a":1}\n{"a":2}';
  const arr = run(nd, 'NDJSON to JSON array');
  assert.deepEqual(JSON.parse(arr), [{ a: 1 }, { a: 2 }]);
  assert.equal(run(arr, 'JSON array to NDJSON'), nd);
  assert.match(run(nd, 'Validate NDJSON'), /Records: 2/);
  assert.throws(() => run('{"a":1}\n{bad}'), /line 2/);
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
