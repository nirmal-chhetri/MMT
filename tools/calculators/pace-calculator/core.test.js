const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('pace-calculator computes pace/km, pace/mi, speed, and race splits', () => {
  const r = calculate('10 km, 50:00');
  assert.equal(r.pacePerKm, '5:00');
  assert.equal(r.kmh, 12);
  assert.equal(r.splits['5K'], '25:00');
  assert.match(format('10 km, 50:00'), /5:00 \/km/);
  assert.throws(() => calculate('0 km, 50:00'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
