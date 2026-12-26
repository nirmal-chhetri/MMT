const test = require('node:test');
const assert = require('node:assert/strict');
const { convertPressure, formatPressure, MAX_INPUT_BYTES } = require('./core.js');

test('converts Pa, kPa, bar, psi, atm, and mmHg accurately', () => {
  const atm = convertPressure('1 atm');
  assert.equal(atm.pa, 101325);
  assert.equal(atm.kpa, 101.325);
  assert.equal(atm.bar, 1.01325);
  assert.ok(Math.abs(atm.mmhg - 760) < 1e-10);
  assert.ok(Math.abs(atm.psi - 14.6959487755) < 1e-8);

  const bar = convertPressure('2', 'Bar');
  assert.equal(bar.pa, 200000);
  assert.equal(bar.kpa, 200);

  const out = formatPressure('1 atm');
  assert.match(out, /Pascals \(Pa\)\s+: 101325 Pa/);
  assert.match(out, /mmHg \(Torr\)\s+: 760 mmHg/);
});

test('normalizes -0 and rejects negative, unknown, HTML, and oversized inputs', () => {
  const z = convertPressure('-0 bar');
  assert.equal(Object.is(z.pa, 0), true);
  assert.equal(Object.is(z.psi, 0), true);
  assert.ok(!formatPressure('-0').includes('-0'));

  assert.throws(() => convertPressure(''), /Enter a pressure/);
  assert.throws(() => convertPressure('-1 atm'), /cannot be negative/);
  assert.throws(() => convertPressure('10 inhg'), /Unknown pressure unit/);
  assert.throws(() => convertPressure('<b>sample</b>'), /valid pressure/);
  assert.throws(() => convertPressure('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
