const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('retirement-nest-egg projects compound balance and 4% withdrawal', () => {
  const z = calculate('10000, 500, 0%, 10');
  assert.equal(z.nestEgg, 70000);
  assert.equal(z.totalGrowth, 0);

  const r = calculate('50000, 1000, 7%, 25');
  assert.ok(r.nestEgg > 1000000 && r.totalGrowth > 650000);
  assert.equal(r.totalContributed, 350000);
  assert.equal(Object.is(calculate('-0, 0, 0%, 10').nestEgg, 0), true);
  assert.match(format('50000, 1000, 7%, 25'), /Projected balance/);
  assert.throws(() => calculate('50000, 1000, 7%, 0'), /years in/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
