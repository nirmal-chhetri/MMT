const test = require('node:test');
const assert = require('node:assert/strict');
const { nextCronRuns, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact upcoming UTC runs for 5-field cron expressions', () => {
  const r = nextCronRuns('*/30 9 * * 1-5\n2026-06-15T08:00:00Z', 3);
  assert.deepEqual(r.runs, ['2026-06-15T09:00:00Z','2026-06-15T09:30:00Z','2026-06-16T09:00:00Z']);
  assert.throws(() => nextCronRuns('60 * * * *'), /Out-of-range/);
  assert.throws(() => nextCronRuns('a'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
