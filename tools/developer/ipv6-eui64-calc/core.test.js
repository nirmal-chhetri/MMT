const test = require('node:test');
const assert = require('node:assert/strict');
const { calcEui64, MAX_INPUT_BYTES } = require('./core.js');
test('derives RFC 4291 EUI-64 interface IDs with U/L bit flip', () => {
  const r = calcEui64('2001:db8:acad:1::/64, 00:1a:2b:3c:4d:5e');
  assert.equal(r.interfaceId, '21a:2bff:fe3c:4d5e');
  assert.equal(calcEui64('00:1a:2b:3c:4d:5e').ipv6Address, 'fe80::21a:2bff:fe3c:4d5e');
  assert.throws(() => calcEui64('bad-mac'), /valid 48-bit MAC/);
  assert.throws(() => calcEui64('a'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
