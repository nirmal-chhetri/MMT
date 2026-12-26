const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('wraps lines in single quotes with JS or SQL escaping', () => {
  assert.equal(run("a\nb'c", "'line' (SQL '' escape)"), "'a'\n'b''c'");
  assert.equal(run('x\ny', "'line', (comma-separated)"), "'x',\n'y'");
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
