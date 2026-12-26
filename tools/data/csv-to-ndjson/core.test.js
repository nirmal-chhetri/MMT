const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts CSV rows into NDJSON lines and blocks unsafe prototype headers', () => {
  assert.equal(run('id,ok\n1,true\n2,false'), '{"id":1,"ok":true}\n{"id":2,"ok":false}');
  assert.throws(() => run('__proto__,a\n1,2'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
