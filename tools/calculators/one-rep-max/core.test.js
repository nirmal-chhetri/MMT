const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('one-rep-max calculates Epley, Brzycki, and Lombardi accurately', () => {
  const single = calculate('315, 1');
  assert.equal(single.epley, 315);
  assert.equal(single.brzycki, 315);
  assert.equal(single.average, 315);

  const r = calculate('225, 5');
  assert.ok(Math.abs(r.epley - 225 * (1 + 5 / 30)) < 1e-9);
  assert.ok(Math.abs(r.brzycki - (225 * 36) / 32) < 1e-9);
  assert.match(format('225, 5'), /Average 1RM/);
  assert.throws(() => calculate('225, 31'), /between 1 and 30/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
