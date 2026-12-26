const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts JSON arrays to escaped GitHub Markdown tables', () => {
  const md = run('[{"a":"x|y","n":5}]', 'Right-align numbers');
  assert.ok(md.includes('x\\|y'));
  assert.match(md, /--+:/);
  assert.throws(() => run('[{"__proto__":{"a":1}}]'), /Unsafe key/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
