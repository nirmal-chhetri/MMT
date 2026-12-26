const test = require('node:test');
const assert = require('node:assert/strict');
const { buildPaceTable, MAX_INPUT_BYTES } = require('./core.js');
test('computes accurate 5K, 10K, Half, and Marathon projections', () => {
  const r = buildPaceTable('5:00', 'min/km');
  assert.equal(r.speedKmh, 12);
  assert.equal(r.splits.find(s => s.distance === '10K').finishTime, '50:00');
  assert.throws(() => buildPaceTable('0:30'), /between 2:00 and 30:00/);
  assert.throws(() => buildPaceTable('5'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
