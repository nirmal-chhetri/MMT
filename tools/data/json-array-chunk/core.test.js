const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('splits JSON arrays into fixed-size chunks safely', () => {
  assert.deepEqual(JSON.parse(run('2\n---\n[1,2,3,4,5]')), [[1, 2], [3, 4], [5]]);
  assert.throws(() => run('0\n---\n[1]'), /whole number >= 1/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
