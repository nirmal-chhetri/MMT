const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('pps-to-bps calculates exact payload and L1 wire bitrate', () => {
  const r = convert('10000, 1500');
  assert.equal(r.bps, 120000000);
  assert.equal(r.mbps, 120);
  assert.equal(Object.is(convert('-0').bps, 0), true);
  assert.match(format('10000, 1500'), /120 Mbps/);
  assert.throws(() => convert('-10, 1500'), /non-negative/);
  assert.throws(() => convert('<b>sample</b>'), /non-negative/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
