const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('sleep-cycle-calc computes exact 90-minute cycles with 24h wraparound', () => {
  const wake = calculate('07:00');
  assert.equal(wake.options[0].minutes, 21 * 60 + 45); // 6 cycles (9h) + 15m before 07:00 = 21:45
  assert.equal(wake.options[1].minutes, 23 * 60 + 15); // 5 cycles (7.5h) + 15m = 23:15

  const bed = calculate('11:00 PM, 0', 'Bedtime → Wake-up Times');
  assert.equal(bed.options[1].minutes, 6 * 60 + 30); // 23:00 + 7.5h = 06:30
  assert.match(format('07:00'), /21:45/);
  assert.throws(() => calculate('25:00'), /0–23/);
  assert.throws(() => calculate('<b>sample</b>'), /HH:MM/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
