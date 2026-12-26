const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('rc-time-constant computes tau, 5*tau, and -3dB cutoff accurately', () => {
  const r = calculate('10k, 100nF');
  assert.ok(Math.abs(r.tauSeconds - 0.001) < 1e-12);
  assert.ok(Math.abs(r.fiveTauSeconds - 0.005) < 1e-12);
  assert.ok(Math.abs(r.cutoffHz - 1000 / (2 * Math.PI)) < 1e-9);
  assert.match(format('10k, 100nF'), /1 ms/);
  assert.throws(() => calculate('0, 100nF'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
