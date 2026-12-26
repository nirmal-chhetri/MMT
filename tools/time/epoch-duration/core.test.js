const test = require('node:test');
const assert = require('node:assert/strict');
const { parseToMs, convertDuration, MAX_INPUT_BYTES } = require('./core.js');

test('parses human durations, ISO 8601, clock HH:MM:SS, and numeric unit modes', () => {
  assert.equal(parseToMs('2d 4h 30m 15s').ms, 189015000);
  assert.equal(parseToMs('PT1H30M').ms, 5400000);
  assert.equal(parseToMs('P1W').ms, 604800000);
  assert.equal(parseToMs('01:30:45.5').ms, 5445500);
  assert.equal(parseToMs('02:15').ms, 135000);
  assert.equal(parseToMs('1500', 'From milliseconds').ms, 1500);
  assert.equal(parseToMs('2.5', 'From hours').ms, 9000000);
  assert.equal(parseToMs('-0').ms, 0);
  assert.equal(Object.is(parseToMs('-0').ms, -0), false);
});

test('formats human breakdown, clock, ISO 8601, and unit equivalents', () => {
  const out = convertDuration('2d 4h 30m 15s');
  assert.match(out, /Human readable:\s+2d 4h 30m 15s/);
  assert.match(out, /Clock:\s+52:30:15/);
  assert.match(out, /ISO 8601:\s+P2DT4H30M15S/);
  assert.match(out, /Seconds:\s+189015/);
});

test('rejects invalid ISO months/years, bad clock fields, unsupported units, and oversized input', () => {
  assert.throws(() => parseToMs('P1Y2M'), /variable lengths/);
  assert.throws(() => parseToMs('01:75:00'), /below 60/);
  assert.throws(() => parseToMs('5 lightyears'), /Unsupported unit/);
  assert.throws(() => parseToMs('PT'), /Invalid ISO 8601/);
  assert.throws(() => parseToMs('1'.repeat(MAX_INPUT_BYTES + 1)), /4,096 byte limit/);
  assert.throws(() => parseToMs(123), TypeError);
});
