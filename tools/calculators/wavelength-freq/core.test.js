const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('wavelength-freq converts light and sound waves accurately', () => {
  const fm = calculate('100000000');
  assert.ok(Math.abs(fm.wavelengthM - 2.99792458) < 1e-8);

  const rev = calculate('2.99792458', 'Light/RF: Wavelength (m) → Freq');
  assert.ok(Math.abs(rev.freqHz - 1e8) < 1e-3);

  const snd = calculate('343', 'Sound (343 m/s): Freq (Hz) → Wavelength');
  assert.equal(snd.wavelengthM, 1);
  assert.match(format('100000000'), /Wavelength \(λ\)/);
  assert.throws(() => calculate('0'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
