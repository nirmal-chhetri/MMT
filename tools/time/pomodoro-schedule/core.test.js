const test = require('node:test');
const assert = require('node:assert/strict');
const { buildPomodoro, MAX_INPUT_BYTES } = require('./core.js');
test('builds exact timestamped Pomodoro schedule with short and long breaks', () => {
  const r = buildPomodoro('09:00, 4, 25, 5, 15');
  assert.equal(r.totalFocusMinutes, 100);
  assert.equal(r.totalBreakMinutes, 15);
  assert.equal(r.end, '10:55');
  const r5 = buildPomodoro('09:00, 5, 25, 5, 15');
  assert.equal(r5.blocks.some(b => b.label === 'Long break'), true);
});
test('rejects invalid times, session counts, and oversized input', () => {
  assert.throws(() => buildPomodoro('25:00, 4'), /start time HH:MM/);
  assert.throws(() => buildPomodoro('09:00, 20'), /1–16/);
  assert.throws(() => buildPomodoro('0'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
