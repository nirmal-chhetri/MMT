const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates bounded deterministic synthetic JSON datasets', () => {
  const users = JSON.parse(run('3', 'Users array'));
  assert.equal(users.length, 3);
  assert.match(users[0].email, /@example\.invalid$/);
  assert.equal(JSON.parse(run('2', 'Products array')).length, 2);
  assert.throws(() => run('0'), /between 1 and 100/);
  assert.throws(() => run('101'), /between 1 and 100/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
