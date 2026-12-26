const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('wraps lines in JSON-escaped double quotes and JSON arrays', () => {
  assert.equal(run('a\n"b"'), '"a"\n"\\"b\\""');
  assert.deepEqual(JSON.parse(run('a\nb', 'JSON string array')), ['a', 'b']);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
