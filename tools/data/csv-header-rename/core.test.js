const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('renames CSV headers via custom map, snake_case, and camelCase', () => {
  assert.equal(run('a:alpha\n---\na,b\n1,2'), 'alpha,b\n1,2');
  assert.equal(run('First Name,User ID\nAda,1', 'Convert headers to snake_case'), 'first_name,user_id\nAda,1');
  assert.equal(run('first_name,user_id\nAda,1', 'Convert headers to camelCase'), 'firstName,userId\nAda,1');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
