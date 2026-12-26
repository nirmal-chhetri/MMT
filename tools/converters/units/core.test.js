const test = require('node:test');
const assert = require('node:assert/strict');
const { units, convertUnit, maxInputBytes, panelConfig } = require('./core.js');

test('units: converts linear measurements and temperature offsets', () => {
  assert.equal(convertUnit(1.25, 'Weight', 'Kilograms', 'Grams'), 1250);
  assert.equal(convertUnit(1, 'Length', 'Miles', 'Meters'), 1609.344);
  assert.equal(convertUnit(32, 'Temperature', 'Fahrenheit', 'Celsius'), 0);
  assert.equal(convertUnit(0, 'Temperature', 'Celsius', 'Kelvin'), 273.15);
  assert.equal(convertUnit(25, 'Temperature', 'Celsius', 'Celsius'), 25);
  assert.ok('Length' in units && 'Weight' in units && 'Temperature' in units);
  assert.equal(panelConfig.run(1.25, 'Weight', 'Kilograms', 'Grams'), 1250);
});

test('units: rejects below absolute zero, invalid units, and oversized inputs', () => {
  assert.throws(() => convertUnit(-1, 'Temperature', 'Kelvin', 'Celsius'), /absolute zero/);
  assert.throws(() => convertUnit(-273.16, 'Temperature', 'Celsius', 'Kelvin'), /absolute zero/);
  assert.throws(() => convertUnit(NaN, 'Length', 'Meters', 'Feet'), /finite number/);
  assert.throws(() => convertUnit(1, 'Mass', 'Meters', 'Feet'), /valid measurement/);
  assert.throws(() => convertUnit('1'.repeat(maxInputBytes + 1), 'Length', 'Meters', 'Feet'), /1,024 bytes/);
});

test('regression: rejects prototype keys and non-finite temperature overflow', () => {
  assert.throws(() => convertUnit(1, 'toString', 'call', 'apply'), /valid measurement/);
  assert.throws(() => convertUnit(1, 'Length', 'toString', 'Meters'), /valid measurement/);
  assert.throws(() => convertUnit(1e308, 'Temperature', 'Celsius', 'Fahrenheit'), /smaller number/);
});
