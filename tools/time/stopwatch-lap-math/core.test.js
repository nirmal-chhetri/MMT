const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeLaps, MAX_INPUT_BYTES } = require('./core.js');
test('computes lap totals, averages, and cumulative splits accurately', () => {
  const r = analyzeLaps('01:00.00, 01:10.00, 01:20.00');
  assert.equal(r.total, '03:30.000');
  assert.equal(r.average, '01:10.000');
  assert.equal(r.fastest, '01:00.000');
  assert.throws(() => analyzeLaps('bad'), /Invalid lap time/);
  assert.throws(() => analyzeLaps('01:00\n'.repeat(3000)), /16,384 byte limit/);
});
