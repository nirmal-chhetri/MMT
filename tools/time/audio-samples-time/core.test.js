const test = require('node:test');
const assert = require('node:assert/strict');
const { convertSamples, MAX_INPUT_BYTES } = require('./core.js');
test('converts DSP sample counts and ms latency accurately', () => {
  assert.equal(convertSamples('48000', '48 kHz').seconds, 1);
  assert.equal(convertSamples('10ms', '48 kHz').samples, 480);
  assert.throws(() => convertSamples('abc'), /Enter sample count/);
  assert.throws(() => convertSamples('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
