const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates short and legacy PHP arrays from JSON safely', () => {
  const php = run('{"a":"o\'k","b":[1,null]}');
  assert.ok(php.includes("'a' => 'o\\'k'"));
  assert.ok(run('{"a":1}', 'Legacy syntax (array(...))').startsWith('array('));
  assert.throws(() => run('{"__proto__":{"a":1}}'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
