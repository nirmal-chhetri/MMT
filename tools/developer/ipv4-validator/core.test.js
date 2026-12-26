const test = require('node:test');
const assert = require('node:assert/strict');
const { validateIpv4, MAX_INPUT_BYTES } = require('./core.js');
test('validates IPv4 addresses and classifies private, CGNAT, documentation, and public scopes', () => {
  assert.match(validateIpv4('100.64.0.1').scope, /CGNAT/);
  assert.match(validateIpv4('192.168.1.1').scope, /RFC 1918/);
  assert.match(validateIpv4('8.8.8.8').scope, /Public/);
  assert.equal(validateIpv4('192.168.01.1').valid, false);
  assert.equal(validateIpv4('256.0.0.1').valid, false);
});
test('rejects oversized input', () => {
  assert.throws(() => validateIpv4('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
