const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('infers Go struct definitions with json tags safely', () => {
  const go = run('{"user_id":1,"rate":1.5,"ok":true}');
  assert.ok(go.includes('type Root struct'));
  assert.ok(go.includes('UserId int `json:"user_id"`'));
  assert.ok(go.includes('Rate float64'));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
