const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('water-intake calculates daily liters, mL, fl oz, and glasses', () => {
  const r = calculate('70 kg, 30 min');
  assert.equal(r.totalMl, 2805);
  assert.equal(r.liters, 2.81);
  assert.match(format('70 kg, 45 min'), /Daily target \(L\)/);
  assert.throws(() => calculate('5 kg'), /15 and 400 kg/);
  assert.throws(() => calculate('<b>sample</b>'), /valid weight/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
