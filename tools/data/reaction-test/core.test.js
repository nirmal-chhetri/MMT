const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('pickDelayMs returns delays within [minMs, maxMs]', () => {
  assert.equal(core.pickDelayMs(1500, 4500, () => 0), 1500);
  assert.equal(core.pickDelayMs(1500, 4500, () => 3000), 4500);
  assert.equal(core.pickDelayMs(1500, 4500, () => 500), 2000);
});

test('summarizeTimes calculates count, mean, median, best and worst', () => {
  const s = core.summarizeTimes([280, 210, 250, 220, 340]);
  assert.deepEqual(s, {
    count: 5,
    meanMs: 260,
    medianMs: 250,
    bestMs: 210,
    worstMs: 340
  });
  const even = core.summarizeTimes([200, 240]);
  assert.equal(even.medianMs, 220);
  assert.deepEqual(core.summarizeTimes([]), {
    count: 0, meanMs: 0, medianMs: 0, bestMs: 0, worstMs: 0
  });
});

test('analyzeClickDeltas flags double-clicks under threshold', () => {
  const r = core.analyzeClickDeltas([120, 45, 200, 79, 80], 80);
  assert.deepEqual(r, {
    totalClicks: 6,
    doubleClicks: 2,
    minDeltaMs: 45
  });
  assert.deepEqual(core.analyzeClickDeltas([], 80), {
    totalClicks: 1,
    doubleClicks: 0,
    minDeltaMs: 0
  });
});
