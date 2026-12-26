const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('blends two HEX colors at midpoint and generates 5-step ramps', () => {
  assert.match(run('#000000, #ffffff, 50'), /#808080/);
  assert.match(run('#000000, #ffffff', '5-step blend ramp (0%–100%)'), /100%  #ffffff/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
