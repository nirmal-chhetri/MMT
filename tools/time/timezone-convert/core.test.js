const test = require('node:test');
const assert = require('node:assert/strict');
const { convertTimezones, formatTimezones, MAX_INPUT_BYTES } = require('./core.js');

test('converts ISO timestamps and Unix epochs across IANA zones including DST and half-hour offsets', () => {
  const summer = convertTimezones('2026-06-15T12:00:00Z');
  const byTz = Object.fromEntries(summer.conversions.map(c => [c.timeZone, c.formatted]));
  assert.match(byTz['UTC'], /^2026-06-15 12:00:00/);
  assert.match(byTz['America/New_York'], /^2026-06-15 08:00:00/); // EDT (UTC-4)
  assert.match(byTz['Asia/Kolkata'], /^2026-06-15 17:30:00/); // IST (UTC+5:30)
  assert.match(byTz['Asia/Tokyo'], /^2026-06-15 21:00:00/); // JST (UTC+9)

  // Winter DST shift in New York (EST UTC-5)
  const winter = convertTimezones('2026-01-15T12:00:00Z -> America/New_York');
  assert.equal(winter.conversions.length, 1);
  assert.match(winter.conversions[0].formatted, /^2026-01-15 07:00:00/);

  assert.equal(JSON.parse(formatTimezones('1700000000', 'JSON')).isoUtc, '2023-11-14T22:13:20.000Z');
});

test('rejects invalid dates, unknown IANA zones, and oversized input', () => {
  assert.throws(() => convertTimezones('not-a-timestamp'), /ISO 8601/);
  assert.throws(() => convertTimezones('2026-02-30T00:00:00Z'), /not a valid calendar date/);
  assert.throws(() => convertTimezones('2026-06-15T12:00:00Z -> Mars/Olympus'), /Unknown IANA timezone/);
  assert.throws(() => convertTimezones('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
