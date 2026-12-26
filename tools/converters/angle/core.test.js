const test = require('node:test');
const assert = require('node:assert/strict');
const { convertAngle, formatAngle, MAX_INPUT_BYTES } = require('./core.js');

test('converts degrees, radians, gradians, turns, pi expressions, and DMS accurately', () => {
  const right = convertAngle('90 deg');
  assert.ok(Math.abs(right.rad - Math.PI / 2) < 1e-12);
  assert.equal(right.grad, 100);
  assert.equal(right.turns, 0.25);
  assert.equal(right.dms.text, '90° 0\' 0"');

  const fromPi = convertAngle('pi/4 rad');
  assert.ok(Math.abs(fromPi.deg - 45) < 1e-12);
  assert.ok(Math.abs(fromPi.grad - 50) < 1e-12);

  const fromDms = convertAngle('45° 30\' 0"');
  assert.equal(fromDms.deg, 45.5);
  assert.equal(fromDms.dms.text, '45° 30\' 0"');

  const negDms = convertAngle('-45° 30\' 0"');
  assert.equal(negDms.deg, -45.5);
  assert.equal(negDms.dms.text, '-45° 30\' 0"');
  assert.equal(negDms.normalizedDeg, 314.5);

  const fromTurn = convertAngle('1', 'Turns (rev)');
  assert.equal(fromTurn.deg, 360);
  assert.equal(fromTurn.grad, 400);
  assert.equal(fromTurn.normalizedDeg, 0);

  const out = formatAngle('45.5 deg');
  assert.match(out, /Degrees \(°\)\s+: 45\.5°/);
  assert.match(out, /DMS\s+: 45° 30' 0"/);
});

test('handles DMS rollover, -0 normalization, and invalid or oversized inputs', () => {
  const near = convertAngle('1.999999 deg');
  assert.equal(near.dms.text, '2° 0\' 0"');

  const z = convertAngle('-0 deg');
  assert.equal(Object.is(z.deg, 0), true);
  assert.equal(Object.is(z.rad, 0), true);
  assert.equal(z.dms.text, '0° 0\' 0"');
  assert.ok(!formatAngle('-0').includes('-0'));

  assert.throws(() => convertAngle(''), /Enter an angle/);
  assert.throws(() => convertAngle('45° 65\' 0"'), /less than 60/);
  assert.throws(() => convertAngle('90 mils'), /Unknown angle unit/);
  assert.throws(() => convertAngle('<b>sample</b>'), /valid angle/);
  assert.throws(() => convertAngle('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
