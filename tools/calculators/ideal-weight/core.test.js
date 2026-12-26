const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('ideal-weight computes Devine, Robinson, Miller, Hamwi, and BMI range', () => {
  const r = calculate('height=175, sex=male');
  assert.ok(r.devineKg > 68 && r.devineKg < 72);
  assert.equal(r.bmiHealthyKg[0], 56.7);
  assert.match(format('height=175, sex=male'), /Devine formula/);
  assert.throws(() => calculate('height=50, sex=male'), /120 and 240 cm/);
  assert.throws(() => calculate('<b>sample</b>'), /key=value/);
  assert.throws(() => calculate('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
