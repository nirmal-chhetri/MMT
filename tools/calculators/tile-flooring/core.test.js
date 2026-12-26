const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('tile-flooring calculates exact and waste-adjusted tile counts', () => {
  const r = calculate('12, 10, 12, 10%');
  assert.equal(r.roomAreaSqft, 120);
  assert.equal(r.tilesNet, 120);
  assert.equal(r.tilesWithWaste, 132);

  const rect = calculate('12, 10, 12, 24, 0%', 'Rect Tiles (lenFt, widFt, tileWIn, tileLIn, waste%?)');
  assert.equal(rect.tilesWithWaste, 60);
  assert.equal(Object.is(calculate('10, 10, 12, -0').wastePct, 0), true);
  assert.match(format('12, 10, 12, 10%'), /132 tiles/);
  assert.throws(() => calculate('12, 10, 0'), /must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /3 or 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
