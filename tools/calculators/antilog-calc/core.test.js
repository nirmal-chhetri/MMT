const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('antilog-calc computes exact powers for custom, 10, e, and 2 bases', () => {
  const r = calculate('3, 10');
  assert.equal(r.value, 1000);
  assert.equal(r.antilog2, 8);
  assert.equal(calculate('-0, 10').value, 1);
  assert.match(format('3, 10'), /1000/);
  assert.throws(() => calculate('2, 0'), /greater than 0/);
  assert.throws(() => calculate('1000, 10'), /overflows/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
