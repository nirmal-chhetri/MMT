const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('gross-net-pay computes forward and reverse take-home pay accurately', () => {
  const g2n = calculate('5000, 24%, 200');
  assert.equal(g2n.tax, 1200);
  assert.equal(g2n.net, 3600);
  assert.equal(g2n.effectiveRatePct, 28);

  const n2g = calculate('3600, 24%, 200', 'Net → Gross');
  assert.equal(n2g.gross, 5000);
  assert.match(format('5000, 24%, 200'), /Net take-home\s+: 3600\.00/);
  assert.throws(() => calculate('5000, 100%'), /less than 100%/);
  assert.throws(() => calculate('<b>sample</b>'), /2 or 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
