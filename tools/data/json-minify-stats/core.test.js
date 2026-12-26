const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('minifies JSON and reports exact UTF-8 byte savings and structure counts', () => {
  const out = run('{\n  "a": 1,\n  "b": [2, 3]\n}');
  assert.match(out, /Minified bytes: 17/);
  assert.match(out, /1 objects · 1 arrays · 2 keys/);
  assert.equal(run('{ "x": 1 }', 'Minified JSON only'), '{"x":1}');
  assert.throws(() => run('{"__proto__":{"x":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
