const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('computes max JSON depth, deepest path, and type counts iteratively', () => {
  const r = JSON.parse(run('{"a":{"b":[{"c":1}]}}', 'JSON report'));
  assert.equal(r.maxDepth, 4);
  assert.equal(r.deepestPath, '$.a.b[0].c');
  assert.equal(r.counts.number, 1);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
