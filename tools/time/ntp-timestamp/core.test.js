const test = require('node:test');
const assert = require('node:assert/strict');
const { convertNtp, MAX_INPUT_BYTES } = require('./core.js');
test('converts RFC 5905 NTP Era 0 seconds and 64-bit hex accurately', () => {
  const u = convertNtp('1970-01-01T00:00:00Z');
  assert.equal(u.ntpSeconds, 2208988800);
  assert.equal(u.ntpHex, '0x83aa7e80.00000000');
  assert.equal(convertNtp('0x83aa7e80.80000000').isoUtc, '1970-01-01T00:00:00.500Z');
});
test('rejects invalid formats and oversized input', () => {
  assert.throws(() => convertNtp('xyz'), /NTP decimal seconds/);
  assert.throws(() => convertNtp('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
