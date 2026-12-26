const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, US_FACTOR, UK_FACTOR, MAX_INPUT_BYTES } = require('./core.js');

test('fuel-economy converts US MPG, UK MPG, L/100km, and km/L accurately', () => {
  const r = convert('30 mpg');
  assert.ok(Math.abs(r.l100km - US_FACTOR / 30) < 1e-9);
  assert.ok(Math.abs(r.ukMpg - 30 * (UK_FACTOR / US_FACTOR)) < 1e-9);
  assert.ok(Math.abs(r.kmL - 100 / r.l100km) < 1e-9);

  const rt = convert(r.l100km + ' L/100km');
  assert.ok(Math.abs(rt.usMpg - 30) < 1e-9);

  const kmL = convert('20 km/L');
  assert.equal(kmL.l100km, 5);
  assert.match(format('30 mpg'), /Liters \/ 100 km\s+: 7\.8405 L\/100km/);
});

test('fuel-economy rejects zero, negative, invalid, HTML, and oversized inputs', () => {
  assert.throws(() => convert('0'), /greater than 0/);
  assert.throws(() => convert('-10 mpg'), /greater than 0/);
  assert.throws(() => convert('<b>sample</b>'), /valid number/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
