const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupCrontab, PRESETS, MAX_INPUT_BYTES } = require('./core.js');
test('searches crontab presets accurately', () => {
  assert.ok(PRESETS.length >= 15);
  assert.equal(lookupCrontab('weekday')[0].expr, '0 9 * * 1-5');
  assert.equal(lookupCrontab('@reboot')[0].expr, '@reboot');
});
test('rejects unmatched queries and oversized input', () => {
  assert.throws(() => lookupCrontab('zzznotacron'), /No crontab preset/);
  assert.throws(() => lookupCrontab('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
