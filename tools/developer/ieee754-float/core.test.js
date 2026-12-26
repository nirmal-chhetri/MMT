const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectFloat, MAX_INPUT_BYTES } = require('./core.js');
test('matches exact IEEE-754 Float32 & Float64 bit patterns for normal, -0, subnormal, Inf, NaN, and hex decode', () => {
  const f32 = inspectFloat('3.1415927', 'Float32 (single)');
  assert.equal(f32.hex, '0x40490fdb');
  assert.equal(f32.sign, 0);
  assert.equal(f32.exponentUnbiased, 1);
  const f64 = inspectFloat(String(Math.PI), 'Float64 (double)');
  assert.equal(f64.hex, '0x400921fb54442d18');
  const negZero = inspectFloat('-0', 'Float32 (single)');
  assert.equal(negZero.hex, '0x80000000');
  assert.equal(negZero.storedValue, '-0');
  assert.equal(inspectFloat('1e-40', 'Float32 (single)').kind, 'Subnormal');
  assert.equal(inspectFloat('-Infinity', 'Float32 (single)').hex, '0xff800000');
  assert.equal(inspectFloat('NaN', 'Float32 (single)').kind, 'NaN');
  assert.equal(inspectFloat('0x3f800000', 'Hex to Float').storedValue, '1');
});
test('rejects invalid input and oversized strings', () => {
  assert.throws(() => inspectFloat('abc', 'Float32 (single)'), /Invalid floating-point/);
  assert.throws(() => inspectFloat('0x1234', 'Hex to Float'), /8 hex digits .*16 hex digits/);
  assert.throws(() => inspectFloat('1'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
