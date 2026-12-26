const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('decibel-calculator computes dB, ratios, and dBm accurately', () => {
  const r = calculate('10');
  assert.equal(r.powerRatio, 10);
  assert.ok(Math.abs(r.voltageRatio - Math.sqrt(10)) < 1e-10);
  assert.equal(calculate('100', 'Power Ratio → dB').db, 20);
  assert.equal(calculate('10', 'Voltage Ratio → dB').db, 20);
  assert.equal(calculate('30', 'dBm → mW / W').watts, 1);
  assert.equal(calculate('1000', 'mW → dBm').dbm, 30);
  assert.match(format('3'), /Power ratio/);
  assert.throws(() => calculate('0', 'Power Ratio → dB'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /valid finite number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
