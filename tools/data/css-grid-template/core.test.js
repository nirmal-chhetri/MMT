const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates responsive auto-fit, fixed-column, and named-area CSS Grid rules', () => {
  assert.ok(run('min: 220px\ngap: 12px', 'Responsive auto-fit grid').includes('minmax(min(100%, 220px), 1fr)'));
  assert.ok(run('cols: 4\ngap: 1rem', 'Fixed column grid').includes('repeat(4, minmax(0, 1fr))'));
  assert.ok(run('', 'Holy-grail named areas').includes('grid-template-areas:'));
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
