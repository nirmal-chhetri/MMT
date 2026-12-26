const test = require('node:test');
const assert = require('node:assert/strict');
const { bigIntToIpv6, MAX_INPUT_BYTES } = require('./core.js');
test('converts 128-bit BigInt to compressed and expanded IPv6', () => {
  assert.equal(bigIntToIpv6('1').compressed, '::1');
  assert.equal(bigIntToIpv6('42540766411282592856903984951653826561').compressed, '2001:db8::1');
  assert.throws(() => bigIntToIpv6('-1'), /unsigned 128-bit/);
  assert.throws(() => bigIntToIpv6('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
