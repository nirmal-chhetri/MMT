const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts TSV to typed JSON objects and blocks prototype headers', () => {
  assert.deepEqual(JSON.parse(run('id\tname\tok\n1\tAda\ttrue')), [{ id: 1, name: 'Ada', ok: true }]);
  assert.deepEqual(JSON.parse(run('a\tb\n1\t2', '2D JSON array')), [['a', 'b'], ['1', '2']]);
  assert.throws(() => run('__proto__\ta\n1\t2'), /Unsafe column header/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
