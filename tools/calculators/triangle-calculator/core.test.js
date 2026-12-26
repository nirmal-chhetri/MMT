const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('triangle-calculator computes Heron area, angles, and validates inequality', () => {
  const r = calculate('3, 4, 5');
  assert.equal(r.area, 6);
  assert.equal(r.perimeter, 12);
  assert.equal(r.classification, 'Scalene, Right');
  assert.ok(Math.abs(r.angles[2] - 90) < 1e-6);

  assert.equal(calculate('10, 6', 'Base & Height (b, h)').area, 30);
  assert.match(format('3, 4, 5'), /Scalene, Right/);
  assert.throws(() => calculate('1, 2, 10'), /triangle inequality/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
