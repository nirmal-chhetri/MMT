const test = require('node:test');
const assert = require('node:assert/strict');
const { ipv6ToBigInt, MAX_INPUT_BYTES } = require('./core.js');
test('converts IPv6 to exact 128-bit unsigned BigInt', () => {
  assert.equal(ipv6ToBigInt('::1').decimal, '1');
  assert.equal(ipv6ToBigInt('2001:db8::1').decimal, '42540766411282592856903984951653826561');
  assert.throws(() => ipv6ToBigInt('2001::1::2'), /Invalid IPv6/);
  assert.throws(() => ipv6ToBigInt('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
