const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts RGB channels to exact HEX and HSL values', () => {
  assert.equal(run('rgb(37, 99, 235)', 'HEX only'), '#2563eb');
  assert.match(run('255, 0, 0'), /hsl\(0, 100%, 50%\)/);
  assert.throws(() => run('300, 0, 0'), /between 0 and 255/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
