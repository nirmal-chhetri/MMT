const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('infers GraphQL SDL type and input definitions cleanly', () => {
  const g = run('{"id":1,"score":4.5,"ok":true}');
  assert.ok(g.includes('type Root {'));
  assert.ok(g.includes('id: Int!'));
  assert.ok(g.includes('score: Float!'));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
