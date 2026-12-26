const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('pads lines with zeros or spaces on left or right', () => {
  assert.equal(run('7\n42\n100', 'Zero-pad left (longest line)'), '007\n042\n100');
  assert.equal(run('a\nbbb', 'Space-pad right (longest line)'), 'a  \nbbb');
  assert.equal(run('5', 'Zero-pad left to 8 chars'), '00000005');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
