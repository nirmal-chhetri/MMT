const test = require('node:test');
const assert = require('node:assert/strict');
const { planBedtimes, MAX_INPUT_BYTES } = require('./core.js');
test('plans 90-minute sleep cycle bedtimes across midnight wraparound', () => {
  const r = planBedtimes('06:30, 15', 'Wake-up → Bedtimes');
  assert.equal(r.options.find(o => o.cycles === 5).time, '22:45');
  assert.equal(r.options.find(o => o.cycles === 6).time, '21:15');
  assert.throws(() => planBedtimes('25:00'), /Enter time as HH:MM/);
  assert.throws(() => planBedtimes('0'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
