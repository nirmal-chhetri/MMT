const test = require('node:test');
const assert = require('node:assert/strict');
const { findOverlap, MAX_INPUT_BYTES } = require('./core.js');
test('finds exact overlapping working hours across multiple UTC offsets including half-hour zones', () => {
  const r = findOverlap('UTC-5, UTC+0, UTC+1');
  assert.equal(r.totalOverlapMinutes, 120);
  assert.equal(r.windows[0].utcWindow, '14:00–16:00 UTC');
  const ist = findOverlap('UTC+0, UTC+5:30');
  assert.equal(ist.totalOverlapMinutes, 150);
  assert.equal(ist.windows[0].utcWindow, '09:00–11:30 UTC');
  assert.equal(findOverlap('UTC-6, UTC+6').totalOverlapMinutes, 0);
});
test('rejects invalid offsets and oversized input', () => {
  assert.throws(() => findOverlap('UTC+0'), /2 to 6 UTC offsets/);
  assert.throws(() => findOverlap('UTC+15, UTC+0'), /out of range/);
  assert.throws(() => findOverlap('UTC+0,'.repeat(100)), /512 byte limit/);
});
