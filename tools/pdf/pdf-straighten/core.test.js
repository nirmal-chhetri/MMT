const { test } = require('node:test');
const assert = require('node:assert/strict');
const { correction } = require('./core.js');

test('line correction uses the same clockwise tenths at either zoom or direction', () => {
  assert.equal(correction(0, 100, 10), -57);
  assert.equal(correction(0, -200, -20), -57);
  assert.equal(correction(0, 300, -30), 57);
  assert.equal(correction(-45, 200, 0), -45);
  assert.equal(correction(-15, 100, 10), -72);
  assert.equal(correction(150, 500, 0), 150);
});

test('rejects short, vertical and out-of-range traces instead of silently clamping', () => {
  for (const args of [[0,1,0],[0,0,100],[0,90,50],[149,100,-5],[-149,100,5]]) {
    assert.throws(() => correction(...args), /longer line|horizontal/);
  }
});
