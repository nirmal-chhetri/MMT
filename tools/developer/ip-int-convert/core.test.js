const test = require('node:test');
const assert = require('node:assert/strict');
const { parseIpOrInt, MAX_INPUT_BYTES } = require('./core.js');
test('converts IPv4, uint32, hex, and dotted binary losslessly including 255.255.255.255', () => {
  const a = parseIpOrInt('192.168.1.1');
  assert.equal(a.decimal, 3232235777);
  assert.equal(a.hex, '0xc0a80101');
  assert.equal(parseIpOrInt('3232235777').ipv4, '192.168.1.1');
  assert.equal(parseIpOrInt('0xffffffff').decimal, 4294967295);
  assert.equal(parseIpOrInt('255.255.255.255').decimal, 4294967295);
  assert.equal(parseIpOrInt('00001010.00000000.00000000.00000001').ipv4, '10.0.0.1');
});
test('rejects leading zeros, overflow uint32, and oversized input', () => {
  assert.throws(() => parseIpOrInt('192.168.01.1'), /Invalid IPv4 octet/);
  assert.throws(() => parseIpOrInt('4294967296'), /between 0 and 4294967295/);
  assert.throws(() => parseIpOrInt('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
