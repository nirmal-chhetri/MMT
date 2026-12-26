const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('pyramid-volume computes exact volume, slant height, and surface area', () => {
  const r = calculate('6, 6, 4');
  assert.equal(r.volume, 48);
  assert.equal(r.slantL, 5);
  assert.equal(r.lateralArea, 60);
  assert.equal(r.surfaceArea, 96);

  const sq = calculate('6, 4');
  assert.equal(sq.volume, 48);
  assert.match(format('6, 6, 4'), /Total surface SA : 96/);
  assert.throws(() => calculate('6, 6, 0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
