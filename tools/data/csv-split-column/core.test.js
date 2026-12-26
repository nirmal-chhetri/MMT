const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('splits a CSV column into two named columns cleanly', () => {
  const s = 'email | "@" -> user, domain\n---\nemail,id\nada@example.invalid,1';
  assert.equal(run(s), 'user,domain,id\nada,example.invalid,1');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
