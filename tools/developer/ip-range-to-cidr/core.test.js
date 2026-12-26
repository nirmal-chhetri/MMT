const test = require('node:test');
const assert = require('node:assert/strict');
const { ipRangeToCidrs, MAX_INPUT_BYTES } = require('./core.js');
test('decomposes IPv4 ranges into minimal exact CIDR blocks including full 0.0.0.0-255.255.255.255', () => {
  assert.deepEqual(ipRangeToCidrs('192.168.1.1 - 192.168.1.5').cidrs, ['192.168.1.1/32','192.168.1.2/31','192.168.1.4/31']);
  assert.deepEqual(ipRangeToCidrs('10.0.0.0 - 10.0.3.255').cidrs, ['10.0.0.0/22']);
  assert.deepEqual(ipRangeToCidrs('0.0.0.0 - 255.255.255.255').cidrs, ['0.0.0.0/0']);
});
test('rejects reversed ranges and oversized input', () => {
  assert.throws(() => ipRangeToCidrs('10.0.0.5 - 10.0.0.1'), /less than or equal/);
  assert.throws(() => ipRangeToCidrs('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
