const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('concrete-volume calculates cubic yards, meters, and bag counts', () => {
  const r = calculate('9, 9, 4');
  assert.equal(r.cubicFeet, 27);
  assert.equal(r.cubicYards, 1);
  assert.equal(r.bags80lb, 45);
  assert.equal(r.bags60lb, 60);

  const met = calculate('5, 4, 10', 'Metric (length m, width m, thickness cm)');
  assert.equal(met.cubicMeters, 2);
  assert.match(format('12, 10, 4'), /Volume \(cu ft\)\s+: 40 ft³/);
  assert.throws(() => calculate('12, 0, 4'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
