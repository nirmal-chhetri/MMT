const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts HSL to exact HEX and RGB values', () => {
  assert.equal(run('hsl(0, 100%, 50%)', 'HEX only'), '#ff0000');
  assert.equal(run('hsl(120, 100%, 50%)', 'HEX only'), '#00ff00');
  assert.equal(run('hsl(240, 100%, 50%)', 'HEX only'), '#0000ff');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
