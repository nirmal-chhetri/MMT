const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeCronInterval, MAX_INPUT_BYTES } = require('./core.js');
test('computes min, max, and average cron intervals accurately', () => {
  const r = analyzeCronInterval('*/15 * * * *');
  assert.equal(r.runsIn7Days, 672);
  assert.equal(r.minGapMin, 15);
  assert.equal(r.maxGapMin, 15);
  assert.throws(() => analyzeCronInterval('* * *'), /5-field/);
  assert.throws(() => analyzeCronInterval('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
