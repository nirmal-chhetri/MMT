const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('renames JSON keys recursively via map, camelCase, and snake_case with proto guards', () => {
  assert.deepEqual(JSON.parse(run('a:x\n---\n{"a":1,"nested":{"a":2}}')), { x: 1, nested: { x: 2 } });
  assert.deepEqual(JSON.parse(run('{"user_id":1}', 'Convert all keys to camelCase')), { userId: 1 });
  assert.deepEqual(JSON.parse(run('{"userId":1}', 'Convert all keys to snake_case')), { user_id: 1 });
  assert.throws(() => run('a:__proto__\n---\n{"a":1}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
