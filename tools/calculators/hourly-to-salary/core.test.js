const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('hourly-to-salary converts forward and reverse wage periods', () => {
  const r = calculate('35, 40, 52');
  assert.equal(r.annual, 72800);
  assert.equal(r.weekly, 1400);
  assert.equal(r.biweekly, 2800);

  const rev = calculate('72800, 40, 52', 'Salary → Hourly');
  assert.equal(rev.hourly, 35);
  assert.equal(Object.is(calculate('-0').annual, 0), true);
  assert.match(format('35, 40, 52'), /Annual salary\s+: 72800\.00/);
  assert.throws(() => calculate('-10'), /Rate must be >= 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
