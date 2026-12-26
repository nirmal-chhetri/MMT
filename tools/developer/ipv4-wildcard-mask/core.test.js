const test = require('node:test');
const assert = require('node:assert/strict');
const { calcWildcard, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact ACL wildcard masks from CIDR or dotted mask', () => {
  assert.equal(calcWildcard('/24').wildcardMask, '0.0.0.255');
  assert.equal(calcWildcard('255.255.252.0').wildcardMask, '0.0.3.255');
  assert.throws(() => calcWildcard('255.0.255.0'), /not a contiguous/);
  assert.throws(() => calcWildcard('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
