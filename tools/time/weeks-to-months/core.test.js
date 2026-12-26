const test = require('node:test');
const assert = require('node:assert/strict');
const { convertTime, MAX_INPUT_BYTES } = require('./core.js');
test('converts weeks and months bidirectionally with +0 normalization', () => {
  const fwd = convertTime("8.69625", 'weeks → months');
  assert.equal(fwd.result, 2);
  const rev = convertTime(String(2), 'months → weeks');
  assert.ok(Math.abs(rev.result - Number("8.69625")) < 1e-4);
  assert.equal(Object.is(convertTime('-0').result, 0), true);
});
test('rejects invalid input and oversized strings', () => {
  assert.throws(() => convertTime('abc'), /finite number/);
  assert.throws(() => convertTime('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
