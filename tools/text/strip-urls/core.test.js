const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('removes or replaces http, https, and www URLs in prose', () => {
  assert.equal(run('Check https://example.invalid/a and www.example.invalid now.'), 'Check and now.');
  assert.equal(run('See https://example.invalid/x.', 'Replace with [link]'), 'See [link].');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
