const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('led-resistor computes exact ohms, E24 standard value, and power rating', () => {
  const r = calculate('5, 2.0, 20');
  assert.equal(r.exactOhms, 150);
  assert.equal(r.e24Ohms, 150);
  assert.equal(r.actualMa, 20);
  assert.equal(r.powerMw, 60);
  assert.equal(r.recommendedWatts, 0.125);
  assert.match(format('5, 2.0, 20'), /Next E24 value\s+: 150 Ω/);
  assert.throws(() => calculate('3, 3.3, 20'), /must exceed total LED/);
  assert.throws(() => calculate('<b>sample</b>'), /3 or 4 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
