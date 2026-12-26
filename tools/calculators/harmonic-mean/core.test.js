const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('harmonic-mean computes exact HM <= GM <= AM', () => {
  const r = calculate('40, 60');
  assert.ok(Math.abs(r.harmonicMean - 48) < 1e-12);
  assert.equal(r.arithmeticMean, 50);
  assert.ok(r.harmonicMean <= r.geometricMean && r.geometricMean <= r.arithmeticMean);
  assert.match(format('40, 60'), /Harmonic mean\s+: 48/);
  assert.throws(() => calculate('40, 0'), /all values to be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('2,'.repeat(MAX_INPUT_BYTES)), /byte limit/);
});
