const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('lcm-gcd-multi computes exact BigInt GCD and LCM across lists', () => {
  const r = calculate('12, 18, 24, 36');
  assert.equal(r.gcd, '6');
  assert.equal(r.lcm, '72');
  assert.equal(r.coprime, false);

  const co = calculate('7 11 13');
  assert.equal(co.gcd, '1');
  assert.equal(co.lcm, '1001');
  assert.equal(co.coprime, true);

  const z = calculate('-0, 15');
  assert.equal(z.gcd, '15');
  assert.equal(z.lcm, '0');
  assert.match(format('12, 18, 24, 36'), /LCM\s+: 72/);
  assert.throws(() => calculate('12'), /between 2 and 50/);
  assert.throws(() => calculate('<b>sample</b>'), /between 2 and 50|Invalid integer/);
  assert.throws(() => calculate('1,'.repeat(MAX_INPUT_BYTES)), /byte limit/);
});
