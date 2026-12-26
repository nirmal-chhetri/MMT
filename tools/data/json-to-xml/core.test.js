const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts JSON objects and arrays to escaped XML with safety guards', () => {
  const xml = run('{"doc":{"msg":"a & <b>","list":[1,2]}}');
  assert.ok(xml.includes('<msg>a &amp; &lt;b&gt;</msg>'));
  assert.ok(xml.includes('<list>1</list>'));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
