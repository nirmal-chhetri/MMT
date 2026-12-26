const test = require('node:test');
const assert = require('node:assert/strict');
const { estimateSavings, MAX_INPUT_BYTES } = require('./core.js');
test('estimates WebP and AVIF per-image and monthly CDN bandwidth savings accurately', () => {
  const r = estimateSavings('500, 100000', 'JPEG source');
  assert.equal(r.webpKb, 350);
  assert.equal(r.avifKb, 250);
  assert.equal(r.webpSavedPct, 30);
  assert.equal(r.avifSavedPct, 50);
  assert.equal(r.avifMonthlySavedGb, 25);
  assert.throws(() => estimateSavings('0, 100'), /between 0.1/);
  assert.throws(() => estimateSavings('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
