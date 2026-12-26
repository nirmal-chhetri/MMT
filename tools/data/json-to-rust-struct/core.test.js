const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates Rust serde structs with rename attributes safely', () => {
  const rs = run('{"userId":7,"type":"a","vals":[1]}');
  assert.ok(rs.includes('pub struct Root'));
  assert.ok(rs.includes('pub user_id: i64,'));
  assert.ok(rs.includes('pub r#type: String,'));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
