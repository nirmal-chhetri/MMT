const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts nested JSON to YAML quoting ambiguous strings and blocking prototype keys', () => {
  const y = run('{"ok":true,"str":"true","arr":[1,"a:b"]}');
  assert.ok(y.includes('ok: true'));
  assert.ok(y.includes('str: "true"'));
  assert.ok(y.includes('  - "a:b"'));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
