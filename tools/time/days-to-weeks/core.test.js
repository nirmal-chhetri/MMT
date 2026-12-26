const test = require('node:test');
const assert = require('node:assert/strict');
const { convertTime, MAX_INPUT_BYTES } = require('./core.js');
test('converts days and weeks bidirectionally with +0 normalization', () => {
  const fwd = convertTime("42", 'days → weeks');
  assert.equal(fwd.result, 6);
  const rev = convertTime(String(6), 'weeks → days');
  assert.ok(Math.abs(rev.result - Number("42")) < 1e-4);
  assert.equal(Object.is(convertTime('-0').result, 0), true);
});
test('rejects invalid input and oversized strings', () => {
  assert.throws(() => convertTime('abc'), /finite number/);
  assert.throws(() => convertTime('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
