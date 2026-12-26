const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('applies and generates RFC 7396 JSON Merge Patches while blocking prototype pollution', () => {
  const merged = JSON.parse(run('{"a":1,"b":{"x":1,"y":2}}\n---\n{"b":{"y":null,"z":3}}'));
  assert.deepEqual(merged, { a: 1, b: { x: 1, z: 3 } });
  const patch = JSON.parse(run('{"a":1,"b":2}\n---\n{"a":1,"c":3}', 'Generate merge patch (old -> new)'));
  assert.deepEqual(patch, { b: null, c: 3 });
  assert.throws(() => run('{}\n---\n{"__proto__":{"polluted":true}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
