const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('maps lowercase letters to Unicode Small Caps', () => {
  assert.equal(run('Hi', 'Small Caps (preserve capitals)'), 'Hɪ');
  assert.equal(run('Hi', 'All Small Caps'), 'ʜɪ');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
