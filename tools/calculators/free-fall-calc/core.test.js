const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('free-fall-calc computes height, time, and impact velocity', () => {
  const r = calculate('45, 10');
  assert.equal(r.time, 3);
  assert.equal(r.velocity, 30);

  const byT = calculate('3, 10', 'From Fall Time (s)');
  assert.equal(byT.height, 45);

  const byV = calculate('30, 10', 'From Impact Velocity (m/s)');
  assert.equal(byV.height, 45);
  assert.equal(Object.is(calculate('-0').time, 0), true);
  assert.match(format('45'), /Impact speed/);
  assert.throws(() => calculate('-5'), /must be >= 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
