const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('TEST_PATTERNS and nextPatternIndex cycle cleanly forward and backward', () => {
  assert.equal(core.TEST_PATTERNS.length, 8);
  assert.equal(core.TEST_PATTERNS[0].name, 'Black');
  assert.equal(core.nextPatternIndex(7, 1), 0);
  assert.equal(core.nextPatternIndex(0, -1), 7);
  assert.equal(core.nextPatternIndex(2, 3), 5);
});

test('estimateRefreshRate filters invalid frame deltas and computes median Hz', () => {
  // 16.67ms => 60Hz, ignoring outlier 0.2ms and 250ms
  assert.equal(core.estimateRefreshRate([0.2, 16.6, 16.7, 16.65, 250]), 60);
  // 8.33ms => 120Hz
  assert.equal(core.estimateRefreshRate([8.3, 8.33, 8.35, 8.32]), 120);
  // Only invalid samples => 0
  assert.equal(core.estimateRefreshRate([0.5, 150]), 0);
  assert.equal(core.estimateRefreshRate([]), 0);
});
