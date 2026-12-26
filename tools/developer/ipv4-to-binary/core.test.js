const test = require('node:test');
const assert = require('node:assert/strict');
const { ipv4ToBinary, MAX_INPUT_BYTES } = require('./core.js');
test('converts IPv4 to dotted and continuous 32-bit binary', () => {
  assert.equal(ipv4ToBinary('10.0.0.1'), '00001010.00000000.00000000.00000001');
  assert.equal(ipv4ToBinary('10.0.0.1', '32-bit continuous').length, 32);
  assert.throws(() => ipv4ToBinary('10.0.0.256'), /Invalid octet/);
  assert.throws(() => ipv4ToBinary('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
