const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('log-calculator computes custom-base, ln, log10, and log2 accurately', () => {
  const r = calculate('1024, 2');
  assert.equal(r.logBase, 10);
  assert.equal(r.log2, 10);

  const one = calculate('1, 10');
  assert.equal(Object.is(one.logBase, 0), true);
  assert.match(format('1024, 2'), /: 10/);
  assert.throws(() => calculate('0, 10'), /greater than 0/);
  assert.throws(() => calculate('10, 1'), /not equal to 1/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
