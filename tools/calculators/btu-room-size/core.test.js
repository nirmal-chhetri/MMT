const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('btu-room-size computes BTU/h, tonnage, and exposure adjustments', () => {
  const r = calculate('15, 20, 8');
  assert.equal(r.areaSqft, 300);
  assert.equal(r.btuPerHour, 6000);
  assert.equal(r.tons, 0.5);

  const sunny = calculate('15, 20, 8', 'Sunny / Kitchen (+10%)');
  assert.ok(Math.abs(sunny.btuPerHour - 6600) < 1e-9);

  const tall = calculate('15, 20, 10');
  assert.equal(tall.btuPerHour, 7500);
  assert.match(format('15, 20, 8'), /6000 BTU\/h/);
  assert.throws(() => calculate('0, 20'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /2 or 3 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
