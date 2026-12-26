const test = require('node:test');
const assert = require('node:assert/strict');
const { parseCron, nextCronRuns, explainCron, MAX_INPUT_BYTES } = require('./core.js');

test('explains 5-field cron expressions and computes next 5 UTC run times', () => {
  const from = new Date('2026-01-15T10:07:30Z');
  const runs = nextCronRuns('*/15 10-11 * * *', from, 5);
  assert.deepEqual(runs, [
    '2026-01-15T10:15:00.000Z',
    '2026-01-15T10:30:00.000Z',
    '2026-01-15T10:45:00.000Z',
    '2026-01-15T11:00:00.000Z',
    '2026-01-15T11:15:00.000Z'
  ]);

  const explained = explainCron('30 8 * * MON-FRI');
  assert.match(explained.summary, /08:30 UTC/);
  assert.match(explained.summary, /Mon, Tue, Wed, Thu, Fri/);
});

test('supports leap-day schedules within 8 years and macros', () => {
  const from = new Date('2026-01-01T00:00:00Z');
  const runs = nextCronRuns('0 0 29 2 *', from, 2);
  assert.deepEqual(runs, [
    '2028-02-29T00:00:00.000Z',
    '2032-02-29T00:00:00.000Z'
  ]);
  const partialRuns = nextCronRuns('0 0 29 2 *', from, 5);
  assert.deepEqual(partialRuns, [
    '2028-02-29T00:00:00.000Z',
    '2032-02-29T00:00:00.000Z'
  ]);
  assert.equal(parseCron('@daily').normalized, '0 0 * * *');
});

test('fails fast on impossible dates within 8-year horizon and invalid expressions', () => {
  const from = new Date('2026-01-01T00:00:00Z');
  assert.throws(() => nextCronRuns('0 0 31 2 *', from, 5), /8-year search horizon/);
  assert.throws(() => parseCron('* * *'), /5 fields/);
  assert.throws(() => parseCron('60 * * * *'), /between 0 and 59/);
  assert.throws(() => parseCron('0 0 * * * ' + ' '.repeat(MAX_INPUT_BYTES)), /1,024 byte limit/);
});

test('regression: day-of-week ranges/steps (FRI-SUN, 1/2, 2/5, 7/2) and */1 wildcard semantics', () => {
  assert.deepEqual(parseCron('0 9 * * FRI-SUN').dow.sorted, [0, 5, 6]);
  assert.deepEqual(parseCron('0 9 * * 7-7').dow.sorted, [0]);
  assert.deepEqual(parseCron('0 9 * * 7-2').dow.sorted, [0, 1, 2]);
  assert.deepEqual(parseCron('0 9 * * 1/2').dow.sorted, [1, 3, 5]);
  assert.deepEqual(parseCron('0 9 * * 2/5').dow.sorted, [2]);
  assert.deepEqual(parseCron('0 9 * * 7/2').dow.sorted, [0, 2, 4, 6]);
  assert.throws(() => parseCron('0 9 * * FRI-MON'), /Range start exceeds end/);

  const runs = nextCronRuns('0 9 */1 * MON', new Date('2026-01-01T00:00:00Z'), 2);
  assert.deepEqual(runs, ['2026-01-05T09:00:00.000Z', '2026-01-12T09:00:00.000Z']);
});
