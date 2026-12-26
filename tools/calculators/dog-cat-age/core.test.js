const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('dog-cat-age calculates AVMA curves for dog sizes and cats', () => {
  assert.equal(calculate('5').humanYears, 39);
  assert.equal(calculate('5', 'Dog (Small <20 lb)').humanYears, 36);
  assert.equal(calculate('5', 'Dog (Large 50+ lb)').humanYears, 42);
  assert.equal(calculate('5', 'Cat').humanYears, 36);
  assert.equal(calculate('1', 'Cat').humanYears, 15);
  assert.match(format('5'), /Human years AVMA : 39 years/);
  assert.throws(() => calculate('0'), /between 0 and 40/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
