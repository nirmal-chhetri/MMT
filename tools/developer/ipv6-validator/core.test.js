const test = require('node:test');
const assert = require('node:assert/strict');
const { validateIpv6, MAX_INPUT_BYTES } = require('./core.js');
test('validates, expands, compresses per RFC 5952, and classifies IPv6 scopes', () => {
  const r = validateIpv6('2001:0db8:0000:0000:0000:ff00:0042:8329');
  assert.equal(r.valid, true);
  assert.equal(r.compressed, '2001:db8::ff00:42:8329');
  assert.match(r.scope, /Documentation/);
  const v4m = validateIpv6('::ffff:192.0.2.1');
  assert.equal(v4m.valid, true);
  assert.match(v4m.scope, /IPv4-mapped/);
  assert.equal(validateIpv6('2001::1::2').valid, false);
});
test('rejects oversized input', () => {
  assert.throws(() => validateIpv6('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
