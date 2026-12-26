const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates preset and regular N-gon CSS clip-path polygons', () => {
  assert.ok(run('diamond').includes('50% 0%, 100% 50%, 50% 100%, 0% 50%'));
  assert.ok(run('5', 'Regular N-gon polygon (enter sides 3–24)').includes('clip-path: polygon('));
  assert.throws(() => run('2', 'Regular N-gon polygon (enter sides 3–24)'), /3 and 24/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
