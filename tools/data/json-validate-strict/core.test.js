const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('validates RFC 8259 JSON and detects duplicate object keys and unsafe prototype keys', () => {
  assert.match(run('{"a":1,"a":2}'), /Duplicate keys:\s+WARNING \(\$\.a\)/);
  assert.match(run('{"a":1,"b":2}'), /Duplicate keys:\s+None/);
  assert.throws(() => run('{"__proto__":{"x":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
