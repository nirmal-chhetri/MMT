const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectIpv6, formatIpv6, MAX_INPUT_BYTES } = require('./core.js');

test('compresses per RFC 5952 (longest run >= 2, leftmost tie-break) and expands to 32-hex', () => {
  const doc = inspectIpv6('2001:0db8:0000:0000:0000:ff00:0042:8329');
  assert.equal(doc.compressed, '2001:db8::ff00:42:8329');
  assert.equal(doc.expanded, '2001:0db8:0000:0000:0000:ff00:0042:8329');
  assert.equal(doc.hex32.length, 32);
  assert.match(doc.scope, /Documentation/);

  // Single 0 group MUST NOT be compressed per RFC 5952 §4.2.2
  assert.equal(inspectIpv6('2001:db8:0:1:1:1:1:1').compressed, '2001:db8:0:1:1:1:1:1');

  // Equal-length zero runs: leftmost wins per RFC 5952 §4.2.3
  assert.equal(inspectIpv6('2001:0:0:1:0:0:0:1').compressed, '2001:0:0:1::1');
  assert.equal(inspectIpv6('2001:db8:0:0:1:0:0:1').compressed, '2001:db8::1:0:0:1');

  // Loopback, Unspecified, ULA, Link-local, Multicast
  assert.equal(inspectIpv6('0:0:0:0:0:0:0:1').compressed, '::1');
  assert.match(inspectIpv6('::1').scope, /Loopback/);
  assert.equal(inspectIpv6('0:0:0:0:0:0:0:0').compressed, '::');
  assert.match(inspectIpv6('fe80::1').scope, /Link-local/);
  assert.match(inspectIpv6('fd12:3456::1').scope, /Unique local/);
});

test('handles IPv4-mapped IPv6 ::ffff: and bare IPv4 conversion cleanly', () => {
  const mapped = inspectIpv6('::ffff:192.0.2.128');
  assert.equal(mapped.compressed, '::ffff:192.0.2.128');
  assert.equal(mapped.expanded, '0000:0000:0000:0000:0000:ffff:c000:0280');
  assert.equal(mapped.mappedIpv4, '192.0.2.128');

  const fromV4 = inspectIpv6('192.0.2.128');
  assert.equal(fromV4.compressed, '::ffff:192.0.2.128');
  assert.equal(formatIpv6('[::1]', 'Expand (Full)'), '0000:0000:0000:0000:0000:0000:0000:0001');
});

test('rejects double ::, >8 groups, invalid hex, and oversized inputs', () => {
  assert.throws(() => inspectIpv6('2001::db8::1'), /at most one "::"/);
  assert.throws(() => inspectIpv6('1:2:3:4:5:6:7:8:9'), /exactly 8 groups/);
  assert.throws(() => inspectIpv6('2001:zzzz::1'), /Invalid IPv6 hextet/);
  assert.throws(() => inspectIpv6('::ffff:999.0.0.1'), /between 0 and 255/);
  assert.throws(() => inspectIpv6('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
