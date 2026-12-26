const test = require('node:test');
const assert = require('node:assert/strict');
const { parseMac, MAX_INPUT_BYTES } = require('./core.js');
test('normalizes MAC formats, flags, and RFC 4291 EUI-64 link-local IPv6', () => {
  const r = parseMac('001a.2b3c.4d5e');
  assert.equal(r.colonUpper, '00:1A:2B:3C:4D:5E');
  assert.equal(r.hyphenUpper, '00-1A-2B-3C-4D-5E');
  assert.equal(r.cast, 'Unicast');
  assert.match(r.admin, /Universally/);
  assert.equal(r.ipv6LinkLocal, 'fe80::21a:2bff:fe3c:4d5e');
  const laa = parseMac('02-00-00-00-00-01');
  assert.match(laa.admin, /Locally/);
  assert.equal(laa.ipv6LinkLocal, 'fe80::0:ff:fe00:1');
});
test('rejects invalid MAC strings and oversized input', () => {
  assert.throws(() => parseMac('00:11:22:33:44'), /valid 48-bit MAC/);
  assert.throws(() => parseMac('zz:11:22:33:44:55'), /valid 48-bit MAC/);
  assert.throws(() => parseMac('a'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
