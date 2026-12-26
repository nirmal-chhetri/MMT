const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('voltage-divider computes Vout, current, power, and Rth accurately', () => {
  const r = calculate('12, 10k, 10k');
  assert.equal(r.vout, 6);
  assert.equal(r.ratio, 0.5);
  assert.equal(r.currentMa, 0.6);
  assert.equal(r.theveninOhms, 5000);
  assert.match(format('12, 10k, 10k'), /Output \(Vout\)\s+: 6 V/);
  assert.throws(() => calculate('12, 0, 0'), /R1 \+ R2 > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
