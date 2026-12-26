const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('sorts JSON keys recursively and blocks prototype pollution and deep nesting', () => {
  assert.equal(run('{"b":1,"a":{"y":2,"x":1}}', 'Sort A–Z (minified)'), '{"a":{"x":1,"y":2},"b":1}');
  assert.deepEqual(Object.keys(JSON.parse(run('{"a":1,"b":2}', 'Sort Z–A (recursive)'))), ['b', 'a']);
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
  assert.throws(() => run('['.repeat(40) + '1' + ']'.repeat(40)), /32-level depth limit/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
