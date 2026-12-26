const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts NDJSON streams into flattened CSV blocking prototype keys', () => {
  assert.equal(run('{"a":1,"b":{"c":"x,y"}}\n{"a":2,"b":{"c":"z"}}'), 'a,b.c\n1,"x,y"\n2,z');
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
