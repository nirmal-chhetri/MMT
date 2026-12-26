const test = require('node:test');
const assert = require('node:assert/strict');
const { TABLE, lookupSubnet, MAX_INPUT_BYTES } = require('./core.js');
test('maps all 33 IPv4 CIDR prefixes, masks, wildcards, and minimum-host fits', () => {
  assert.equal(TABLE.length, 33);
  assert.equal(lookupSubnet('/24')[0].mask, '255.255.255.0');
  assert.equal(lookupSubnet('/24')[0].usable, 254);
  assert.equal(lookupSubnet('255.255.252.0')[0].prefix, '/22');
  assert.equal(lookupSubnet('500 hosts')[0].prefix, '/23');
  assert.equal(lookupSubnet('/31')[0].usable, 2);
});
test('rejects invalid prefixes and oversized input', () => {
  assert.throws(() => lookupSubnet('/33'), /between \/0 and \/32/);
  assert.throws(() => lookupSubnet('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
