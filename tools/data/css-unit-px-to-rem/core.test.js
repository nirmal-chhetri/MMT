const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts CSS px to rem and rem to px accurately', () => {
  assert.equal(run('padding: 24px 8px;'), 'padding: 1.5rem 0.5rem;');
  assert.equal(run('padding: 1.5rem;', 'rem -> px (16px base)'), 'padding: 24px;');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
