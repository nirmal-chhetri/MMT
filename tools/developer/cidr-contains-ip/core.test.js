const test = require('node:test');
const assert = require('node:assert/strict');
const { checkCidrContains, MAX_INPUT_BYTES } = require('./core.js');
test('tests IPv4 membership against CIDR blocks accurately including /0 and /32', () => {
  const r = checkCidrContains('10.20.0.0/16, 10.20.5.42, 10.21.0.1');
  assert.equal(r.results[0].inside, true);
  assert.equal(r.results[1].inside, false);
  assert.equal(checkCidrContains('0.0.0.0/0, 255.255.255.255').results[0].inside, true);
  assert.equal(checkCidrContains('192.168.1.9/32, 192.168.1.9').results[0].inside, true);
});
test('rejects invalid IPs, bad prefixes, and oversized input', () => {
  assert.throws(() => checkCidrContains('10.0.0.0/33, 10.0.0.1'), /valid IPv4 CIDR/);
  assert.throws(() => checkCidrContains('10.0.0.0/8, 10.01.0.1'), /Invalid octet/);
  assert.throws(() => checkCidrContains('10.0.0.0/8,' + '1.1.1.1,'.repeat(3000)), /16,384 byte limit/);
});
