const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateCidr, formatCidr, MAX_INPUT_BYTES } = require('./core.js');

test('calculates standard IPv4 subnet breakdown and RFC 1918 scope', () => {
  const res = calculateCidr('192.168.1.10/24');
  assert.equal(res.cidr, '192.168.1.0/24');
  assert.equal(res.network, '192.168.1.0');
  assert.equal(res.broadcast, '192.168.1.255');
  assert.equal(res.netmask, '255.255.255.0');
  assert.equal(res.wildcard, '0.0.0.255');
  assert.equal(res.firstUsable, '192.168.1.1');
  assert.equal(res.lastUsable, '192.168.1.254');
  assert.equal(res.usableHosts, 254);
  assert.equal(res.totalAddresses, 256);
  assert.equal(res.ipClass, 'Class C');
  assert.equal(res.scope, 'Private (RFC 1918)');

  const pub = calculateCidr('8.8.8.8/8');
  assert.equal(pub.scope, 'Public');
  assert.equal(pub.ipClass, 'Class A');
  assert.equal(JSON.parse(formatCidr('192.168.1.10/24', 'JSON')).network, '192.168.1.0');
});

test('handles RFC 3021 /31, /32 host routes, and /0 default route accurately', () => {
  const p31 = calculateCidr('10.0.0.0/31');
  assert.equal(p31.usableHosts, 2);
  assert.equal(p31.firstUsable, '10.0.0.0');
  assert.equal(p31.lastUsable, '10.0.0.1');
  assert.equal(p31.broadcast, null);
  assert.match(p31.note, /RFC 3021/);

  const p32 = calculateCidr('172.16.5.9/32');
  assert.equal(p32.usableHosts, 1);
  assert.equal(p32.firstUsable, '172.16.5.9');
  assert.equal(p32.lastUsable, '172.16.5.9');
  assert.equal(p32.broadcast, null);
  assert.equal(p32.scope, 'Private (RFC 1918)');

  const p0 = calculateCidr('0.0.0.0/0');
  assert.equal(p0.netmask, '0.0.0.0');
  assert.equal(p0.wildcard, '255.255.255.255');
  assert.equal(p0.totalAddresses, 4294967296);
  assert.equal(p0.usableHosts, 4294967294);
});

test('rejects invalid octets, leading zeros, invalid prefixes, and oversized inputs', () => {
  assert.throws(() => calculateCidr('256.0.0.1/24'), /between 0 and 255/);
  assert.throws(() => calculateCidr('010.0.0.1/24'), /Leading zero/);
  assert.throws(() => calculateCidr('192.168.1.1/33'), /between 0 and 32/);
  assert.throws(() => calculateCidr('192.168.1.1'), /IPv4 CIDR format/);
  assert.throws(() => calculateCidr('192.168.1.1/08'), /Leading zero/);
  assert.throws(() => calculateCidr('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
