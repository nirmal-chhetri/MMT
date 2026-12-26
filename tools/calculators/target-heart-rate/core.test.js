const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('target-heart-rate computes Max HR and Karvonen training zones', () => {
  const r = calculate('40, 60');
  assert.equal(r.maxHr, 180);
  assert.equal(r.hrr, 120);
  assert.equal(r.zones[0].minBpm, 120);
  assert.equal(r.zones[0].maxBpm, 132);

  const simple = calculate('40');
  assert.equal(simple.zones[0].minBpm, 90);
  assert.match(format('35, 62'), /Max HR \(220-age\)\s+: 185 bpm/);
  assert.throws(() => calculate('5'), /between 10 and 110/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
