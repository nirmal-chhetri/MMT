const test = require('node:test');
const assert = require('node:assert/strict');
const { convertTime, MAX_INPUT_BYTES } = require('./core.js');
test('converts hours and days bidirectionally with +0 normalization', () => {
  const fwd = convertTime("72", 'hours → days');
  assert.equal(fwd.result, 3);
  const rev = convertTime(String(3), 'days → hours');
  assert.ok(Math.abs(rev.result - Number("72")) < 1e-4);
  assert.equal(Object.is(convertTime('-0').result, 0), true);
});
test('rejects invalid input and oversized strings', () => {
  assert.throws(() => convertTime('abc'), /finite number/);
  assert.throws(() => convertTime('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
