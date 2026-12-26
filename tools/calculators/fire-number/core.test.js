const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('fire-number calculates 25x target, lean/fat tiers, and progress', () => {
  const r = calculate('48000, 4%, 300000');
  assert.equal(r.fireNumber, 1200000);
  assert.equal(r.leanFire, 900000);
  assert.equal(r.fatFire, 1800000);
  assert.equal(r.progressPct, 25);
  assert.equal(r.remaining, 900000);
  assert.equal(Object.is(calculate('40000, 4%, -0').progressPct, 0), true);
  assert.match(format('48000, 4%, 250000'), /FIRE number\s+: 1200000\.00/);
  assert.throws(() => calculate('48000, 0%'), /withdrawal rate/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
