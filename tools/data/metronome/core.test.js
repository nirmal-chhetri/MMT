const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('clampBpm and intervalMs enforce 30..260 BPM range', () => {
  assert.equal(core.clampBpm(10), 30);
  assert.equal(core.clampBpm(400), 260);
  assert.equal(core.clampBpm(120.4), 120);
  assert.equal(core.clampBpm(NaN), 120);
  assert.equal(core.intervalMs(120), 500);
  assert.equal(core.intervalMs(60), 1000);
});

test('computeTapBpm averages last 6 taps and ignores gaps > 2500ms', () => {
  assert.equal(core.computeTapBpm([1000]), null);
  assert.equal(core.computeTapBpm([0, 500, 1000, 1500]), 120);
  // Gap of 4000ms resets the tempo window
  assert.equal(core.computeTapBpm([0, 1000, 5000, 5500, 6000]), 120);
  // Uses only last 6 taps
  assert.equal(core.computeTapBpm([0, 100, 200, 1000, 1500, 2000, 2500, 3000, 3500]), 120);
});

test('beatPattern returns accents for 2/4, 3/4, 4/4 and 6/8', () => {
  assert.equal(core.beatPattern('2/4').beats, 2);
  assert.equal(core.beatPattern('3/4').beats, 3);
  assert.equal(core.beatPattern('4/4').beats, 4);
  assert.equal(core.beatPattern('6/8').beats, 6);
  assert.equal(core.beatPattern('4/4').accents[0], 2);
});
