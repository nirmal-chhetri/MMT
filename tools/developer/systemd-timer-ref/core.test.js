const test = require('node:test');
const assert = require('node:assert/strict');
const { lookupTimer, run, MAX_INPUT_BYTES } = require('./core.js');
test('searches systemd OnCalendar presets and builds unit snippets', () => {
  assert.equal(lookupTimer('daily')[0].expanded, '*-*-* 00:00:00');
  assert.match(run('weekday', 'Unit snippet'), /OnCalendar=Mon\.\.Fri/);
});
test('rejects unmatched queries and oversized input', () => {
  assert.throws(() => lookupTimer('no_such_timer'), /No systemd timer/);
  assert.throws(() => lookupTimer('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
