const test = require('node:test');
const assert = require('node:assert/strict');
const { calcYearProgress, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact year progress percentage for leap and common years', () => {
  assert.equal(calcYearProgress('2026-12-31').percentComplete, 100);
  assert.equal(calcYearProgress('2024-07-01').dayOfYear, 183);
  assert.equal(calcYearProgress('2024-07-01').percentComplete, 50);
  assert.throws(() => calcYearProgress('2025-02-29'), /valid calendar date/);
  assert.throws(() => calcYearProgress('2'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
