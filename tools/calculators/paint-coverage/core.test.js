const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('paint-coverage estimates gallons and liters by area or room size', () => {
  const r = calculate('700, 2, 350');
  assert.equal(r.totalAreaSqft, 1400);
  assert.equal(r.gallonsExact, 4);
  assert.equal(r.gallonsToBuy, 4);

  const room = calculate('15, 10, 8, 2', 'By Room (lenFt, widFt, heightFt, coats?)');
  assert.equal(room.wallAreaSqft, 400);
  assert.equal(room.totalAreaSqft, 800);
  assert.equal(room.gallonsToBuy, 3);
  assert.match(format('600, 2, 350'), /Gallons to buy\s+: 4 gal/);
  assert.throws(() => calculate('0, 2'), /must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
