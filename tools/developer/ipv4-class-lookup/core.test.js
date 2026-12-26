const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupIpv4Class, MAX_INPUT_BYTES } = require('./core.js');
test('identifies IPv4 classes A through E accurately', () => {
  assert.equal(lookupIpv4Class('10.0.0.1').class, 'A');
  assert.equal(lookupIpv4Class('172.16.0.1').class, 'B');
  assert.equal(lookupIpv4Class('192.168.1.1').class, 'C');
  assert.equal(lookupIpv4Class('224.0.0.1').class, 'D');
  assert.equal(lookupIpv4Class('240.0.0.1').class, 'E');
  assert.throws(() => lookupIpv4Class('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
