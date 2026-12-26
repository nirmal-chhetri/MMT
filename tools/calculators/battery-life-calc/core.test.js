const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('battery-life-calc estimates ideal and efficiency-adjusted runtime', () => {
  const r = calculate('2500, 125, 85%');
  assert.equal(r.idealHours, 20);
  assert.equal(r.effectiveHours, 17);

  const wh = calculate('50, 10, 80%', 'Wh & Watts Load');
  assert.equal(wh.effectiveHours, 4);
  assert.match(format('2500, 125, 85%'), /Estimated runtime: 17 hours/);
  assert.throws(() => calculate('2500, 0'), /must be > 0/);
  assert.throws(() => calculate('2500, 100, 120%'), /efficiency/);
  assert.throws(() => calculate('<b>sample</b>'), /2 or 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
