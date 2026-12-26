const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts nested JSON objects into valid TOML tables and arrays', () => {
  const toml = run('{"title":"MMT","pkg":{"name":"core","tags":["a","b"]}}');
  assert.ok(toml.includes('title = "MMT"'));
  assert.ok(toml.includes('[pkg]\nname = "core"\ntags = ["a", "b"]'));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
