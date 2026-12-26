const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('ideal-gas-law matches STP molar volume and solves all 4 variables', () => {
  const stp = calculate('1, 273.15, 22.41396954');
  assert.ok(Math.abs(stp.pressureKpa - 101.325) < 1e-3);
  assert.ok(Math.abs(stp.pressureAtm - 1) < 1e-5);

  const vol = calculate('1, 273.15, 101.325', 'Solve V in L (n mol, T K, P kPa)');
  assert.ok(Math.abs(vol.volumeL - 22.41396954) < 1e-3);

  const mol = calculate('101.325, 22.41396954, 273.15', 'Solve n in mol (P kPa, V L, T K)');
  assert.ok(Math.abs(mol.moles - 1) < 1e-5);

  const temp = calculate('101.325, 22.41396954, 1', 'Solve T in K (P kPa, V L, n mol)');
  assert.ok(Math.abs(temp.tempK - 273.15) < 1e-3);
  assert.match(format('1, 273.15, 22.414'), /Pressure \(P\)/);
  assert.throws(() => calculate('1, 0, 22.4'), /strictly greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
