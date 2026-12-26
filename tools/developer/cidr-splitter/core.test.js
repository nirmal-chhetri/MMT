const test = require('node:test');
const assert = require('node:assert/strict');
const { splitCidr, MAX_INPUT_BYTES } = require('./core.js');
test('splits /24 into 4 exact /26 subnets and supports /31 RFC 3021', () => {
  const r = splitCidr('192.168.10.5/24 -> /26');
  assert.equal(r.count, 4);
  assert.deepEqual(r.subnets.map(s => s.cidr), ['192.168.10.0/26','192.168.10.64/26','192.168.10.128/26','192.168.10.192/26']);
  assert.equal(r.subnets[0].usableHosts, 62);
  const p31 = splitCidr('10.0.0.0/30 -> /31');
  assert.equal(p31.subnets[0].usableHosts, 2);
  assert.equal(p31.subnets[0].broadcast, null);
});
test('rejects >256 subnets, smaller target prefix, and oversized input', () => {
  assert.throws(() => splitCidr('10.0.0.0/16 -> /26'), /256 subnets/);
  assert.throws(() => splitCidr('10.0.0.0/24 -> /20'), /between \/24 and \/32/);
  assert.throws(() => splitCidr('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
