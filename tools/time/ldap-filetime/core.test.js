const test = require('node:test');
const assert = require('node:assert/strict');
const { convertFiletime, MAX_INPUT_BYTES } = require('./core.js');
test('converts 1601-epoch 100ns LDAP FILETIME bidirectionally with BigInt accuracy', () => {
  assert.equal(convertFiletime('132223104000000000').isoUtc, '2020-01-01T00:00:00.000Z');
  assert.equal(convertFiletime('2020-01-01T00:00:00Z').filetime, '132223104000000000');
  assert.equal(convertFiletime('116444736000000000').isoUtc, '1970-01-01T00:00:00.000Z');
});
test('rejects pre-1601 dates and oversized input', () => {
  assert.throws(() => convertFiletime('1500-01-01'), /on or after 1601/);
  assert.throws(() => convertFiletime('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
