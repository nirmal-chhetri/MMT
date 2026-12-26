const test = require('node:test');
const assert = require('node:assert/strict');
const { binaryToIpv4, MAX_INPUT_BYTES } = require('./core.js');
test('decodes 32-bit binary to dotted IPv4', () => {
  assert.equal(binaryToIpv4('11000000.10101000.00000001.00000001'), '192.168.1.1');
  assert.throws(() => binaryToIpv4('1010'), /exactly 32 binary/);
  assert.throws(() => binaryToIpv4('0'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
