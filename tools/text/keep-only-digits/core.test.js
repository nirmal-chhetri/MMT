const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts only digits per line, merged, or preserving decimal points', () => {
  assert.equal(run('+1 (555) 014-8920\nSKU-42', 'Digits per line'), '15550148920\n42');
  assert.equal(run('a1b2\nc3', 'All digits merged'), '123');
  assert.equal(run('Price: $19.95', 'Digits & decimals'), '19.95');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
