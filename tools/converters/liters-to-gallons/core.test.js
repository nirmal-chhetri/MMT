const test = require('node:test');
const assert = require('node:assert/strict');
const { convertVolume, formatVolume, MAX_INPUT_BYTES } = require('./core.js');

test('converts liters, US gallons, UK imperial gallons, mL, and fluid ounces accurately', () => {
  const oneUs = convertVolume('1 us gal');
  assert.equal(oneUs.liters, 3.785411784);
  assert.ok(Math.abs(oneUs.usFlOz - 128) < 1e-10);
  assert.ok(Math.abs(oneUs.ml - 3785.411784) < 1e-6);

  const oneUk = convertVolume('1 uk gal');
  assert.equal(oneUk.liters, 4.54609);
  assert.ok(Math.abs(oneUk.ukFlOz - 160) < 1e-10);

  const tenL = convertVolume('10');
  assert.ok(Math.abs(tenL.usGal - 2.6417205236) < 1e-9);
  assert.ok(Math.abs(tenL.ukGal - 2.1996924830) < 1e-9);
  assert.equal(tenL.ml, 10000);

  const out = formatVolume('500 mL');
  assert.match(out, /Liters \(L\)\s+: 0\.5 L/);
  assert.match(out, /Milliliters \(mL\)\s+: 500 mL/);
});

test('normalizes -0 and rejects negative, invalid, HTML, and oversized inputs', () => {
  const z = convertVolume('-0');
  assert.equal(Object.is(z.liters, 0), true);
  assert.equal(Object.is(z.usGal, 0), true);
  assert.ok(!formatVolume('-0').includes('-0'));

  assert.throws(() => convertVolume(''), /Enter a volume/);
  assert.throws(() => convertVolume('-2 L'), /cannot be negative/);
  assert.throws(() => convertVolume('5 barrels'), /Unknown volume unit/);
  assert.throws(() => convertVolume('<b>sample</b>'), /valid volume/);
  assert.throws(() => convertVolume('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
