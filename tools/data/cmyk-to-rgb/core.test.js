const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts CMYK to RGB/HEX and HEX back to CMYK accurately', () => {
  assert.match(run('0, 100, 100, 0'), /#ff0000/);
  assert.match(run('0, 0, 0, 100'), /#000000/);
  assert.match(run('#00ffff', 'HEX / RGB to CMYK (%)'), /100%, 0%, 0%, 0%/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
