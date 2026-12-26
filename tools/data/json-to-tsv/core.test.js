const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('exports nested JSON arrays to clean TSV and blocks prototype keys', () => {
  assert.equal(run('[{"a":1,"b":{"c":"x\\ty"}}]'), 'a\tb.c\n1\tx y');
  assert.throws(() => run('[{"__proto__":{"x":1}}]'), /Unsafe key/);
  assert.throws(() => run('{}'), /JSON root must be an array/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
