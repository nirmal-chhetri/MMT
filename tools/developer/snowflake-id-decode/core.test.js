const test = require('node:test');
const assert = require('node:assert/strict');
const { decodeSnowflake, MAX_INPUT_BYTES } = require('./core.js');
test('decodes Discord and Twitter Snowflake 64-bit IDs with BigInt precision', () => {
  const d = decodeSnowflake('175928847299117063', 'Discord (2015)');
  assert.equal(d.isoUtc, '2016-04-30T11:18:25.796Z');
  assert.equal(d.datacenterId, 1);
  assert.equal(d.workerId, 0);
  assert.equal(d.sequence, 7);
  const t = decodeSnowflake('1541815603606036480', 'Twitter / X (2010)');
  assert.equal(t.isoUtc, '2022-06-28T16:07:40.105Z');
});
test('rejects invalid Snowflake strings and oversized input', () => {
  assert.throws(() => decodeSnowflake('abc'), /unsigned 64-bit/);
  assert.throws(() => decodeSnowflake('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
