const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('keeps only Unicode or ASCII letters with optional spacing', () => {
  assert.equal(run('Café 123! Test?', 'Letters & spaces'), 'Café Test');
  assert.equal(run('Café 123! Test?', 'Letters only (no spaces)'), 'CaféTest');
  assert.equal(run('Café 123! Test?', 'ASCII A-Z & spaces'), 'Caf Test');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
