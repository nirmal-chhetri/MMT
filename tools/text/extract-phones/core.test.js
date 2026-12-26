const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts phone numbers while skipping ISO dates', () => {
  const s = 'Date 2026-05-14 call +1 (555) 014-8920 or 555-0199.';
  assert.equal(run(s, 'Unique as found'), '+1 (555) 014-8920\n555-0199');
  assert.equal(run(s, 'Normalized digits / E.164'), '+15550148920\n5550199');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
