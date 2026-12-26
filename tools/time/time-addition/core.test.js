const test = require('node:test');
const assert = require('node:assert/strict');
const { sumDurations, MAX_INPUT_BYTES } = require('./core.js');
test('sums signed HH:MM:SS and unit durations accurately and normalizes -0', () => {
  const r = sumDurations('01:45:30\n+02:20:45\n-00:30:15\n+45m');
  assert.equal(r.formatted, '04:21:00');
  assert.equal(r.totalSeconds, 15660);
  assert.equal(r.decimalHours, 4.35);
  const zero = sumDurations('00:30:00\n-00:30:00');
  assert.equal(Object.is(zero.totalSeconds, 0), true);
  assert.equal(sumDurations('00:10:00\n-00:40:00').formatted, '-00:30:00');
});
test('rejects invalid lines and oversized input', () => {
  assert.throws(() => sumDurations('01:75:00'), /Invalid duration/);
  assert.throws(() => sumDurations('00:01:00\n'.repeat(2000)), /16,384 byte limit/);
});
