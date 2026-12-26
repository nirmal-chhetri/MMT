const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('encodes and decodes classic and advanced leetspeak', () => {
  assert.equal(run('Elite tools', 'Classic 1337 (readable)'), '3l173 700l5');
  assert.equal(run('Bazinga', 'Advanced 1337'), '8421n64');
  assert.equal(run('7357', 'Decode 1337 to text'), 'test');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
