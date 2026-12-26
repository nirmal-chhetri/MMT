const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('builds SQL VALUES tuples escaping single quotes and casting literals', () => {
  const sql = run("1, O'Brien, null\n2, Ada, true");
  assert.equal(sql, "VALUES\n  (1, 'O''Brien', NULL),\n  (2, 'Ada', TRUE);");
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
