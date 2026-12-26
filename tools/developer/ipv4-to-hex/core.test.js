const test = require('node:test');
const assert = require('node:assert/strict');
const { ipv4ToHex, MAX_INPUT_BYTES } = require('./core.js');
test('converts IPv4 to exact 32-bit hex', () => {
  assert.equal(ipv4ToHex('192.168.1.1').hexLower, '0xc0a80101');
  assert.throws(() => ipv4ToHex('192.168.01.1'), /Invalid octet/);
  assert.throws(() => ipv4ToHex('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
