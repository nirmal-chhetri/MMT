const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates CSS border-trick and clip-path triangles cleanly', () => {
  assert.ok(run('size: 10\ncolor: #ff0000', 'Down arrow (border trick)').includes('border-top: 10px solid #ff0000;'));
  assert.ok(run('size: 10', 'Modern clip-path triangle').includes('clip-path: polygon'));
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
