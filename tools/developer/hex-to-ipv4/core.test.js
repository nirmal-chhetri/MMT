const test = require('node:test');
const assert = require('node:assert/strict');
const { hexToIpv4, MAX_INPUT_BYTES } = require('./core.js');
test('decodes 32-bit hex to dotted IPv4', () => {
  assert.equal(hexToIpv4('0xc0a80101'), '192.168.1.1');
  assert.equal(hexToIpv4('ffffffff'), '255.255.255.255');
  assert.throws(() => hexToIpv4('123456789'), /up to 8 hex/);
  assert.throws(() => hexToIpv4('f'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
