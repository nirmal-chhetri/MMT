const test = require('node:test');
const assert = require('node:assert/strict');
const { calcGifBudget, MAX_INPUT_BYTES } = require('./core.js');
test('computes GIF frame counts, ms delay, and animated format estimates', () => {
  const r = calcGifBudget('480x270, 15, 4');
  assert.equal(r.totalFrames, 60);
  assert.equal(r.frameDelayMs, 67);
  assert.ok(r.estMp4KiB < r.estAnimatedWebpKiB && r.estAnimatedWebpKiB < r.estGifKiB);
  assert.throws(() => calcGifBudget('480x270, 60, 5'), /GIF bounds/);
  assert.throws(() => calcGifBudget('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
