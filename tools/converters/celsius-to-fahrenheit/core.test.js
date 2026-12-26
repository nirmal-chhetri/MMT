const test = require('node:test');
const assert = require('node:assert/strict');
const { convertTemperature, formatTemperature, MAX_INPUT_BYTES } = require('./core.js');

test('converts Celsius, Fahrenheit, and Kelvin accurately across key reference points', () => {
  const freeze = convertTemperature('0');
  assert.equal(freeze.celsius, 0);
  assert.equal(freeze.fahrenheit, 32);
  assert.equal(freeze.kelvin, 273.15);

  const boil = convertTemperature('100 °C');
  assert.equal(boil.fahrenheit, 212);
  assert.equal(boil.kelvin, 373.15);

  const cross = convertTemperature('-40 F');
  assert.equal(cross.celsius, -40);
  assert.equal(cross.fahrenheit, -40);
  assert.equal(cross.kelvin, 233.15);

  const fromK = convertTemperature('300 K');
  assert.ok(Math.abs(fromK.celsius - 26.85) < 1e-10);
  assert.ok(Math.abs(fromK.fahrenheit - 80.33) < 1e-10);

  const out = formatTemperature('25');
  assert.match(out, /Celsius \(°C\)\s+: 25 °C/);
  assert.match(out, /Fahrenheit \(°F\)\s+: 77 °F/);
  assert.match(out, /Kelvin \(K\)\s+: 298\.15 K/);
});

test('enforces exact absolute-zero boundaries and normalizes -0', () => {
  const azC = convertTemperature('-273.15 C');
  assert.equal(azC.celsius, -273.15);
  assert.equal(azC.fahrenheit, -459.67);
  assert.equal(Object.is(azC.kelvin, 0), true);

  const azF = convertTemperature('-459.67', 'Fahrenheit (°F)');
  assert.equal(azF.celsius, -273.15);
  assert.equal(Object.is(azF.kelvin, 0), true);

  const azK = convertTemperature('0 K');
  assert.equal(azK.celsius, -273.15);
  assert.equal(azK.fahrenheit, -459.67);

  const negZero = convertTemperature('-0');
  assert.equal(Object.is(negZero.celsius, 0), true);
  assert.ok(!formatTemperature('-0').includes('-0'));

  assert.throws(() => convertTemperature('-273.16'), /below absolute zero/);
  assert.throws(() => convertTemperature('-459.68 F'), /below absolute zero/);
  assert.throws(() => convertTemperature('-0.01 K'), /below absolute zero/);
  assert.throws(() => convertTemperature(''), /Enter a temperature/);
  assert.throws(() => convertTemperature('25 R'), /Unknown temperature unit/);
  assert.throws(() => convertTemperature('<b>sample</b>'), /valid temperature/);
  assert.throws(() => convertTemperature('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
