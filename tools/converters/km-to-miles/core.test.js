const test = require('node:test');
const assert = require('node:assert/strict');
const { convertDistance, formatDistance, MAX_INPUT_BYTES } = require('./core.js');

test('converts km, statute miles, nautical miles, and meters accurately', () => {
  const oneMi = convertDistance('1', 'Miles to Kilometers');
  assert.equal(oneMi.km, 1.609344);
  assert.equal(oneMi.meters, 1609.344);
  assert.equal(oneMi.ft, 5280);
  assert.equal(oneMi.yd, 1760);

  const oneNmi = convertDistance('1 nmi');
  assert.equal(oneNmi.meters, 1852);
  assert.equal(oneNmi.km, 1.852);

  const tenKm = convertDistance('10');
  assert.ok(Math.abs(tenKm.mi - 6.2137119224) < 1e-9);
  assert.ok(Math.abs(tenKm.nmi - 5.3995680346) < 1e-9);
  assert.equal(tenKm.meters, 10000);

  const out = formatDistance('10');
  assert.match(out, /Kilometers \(km\)\s+: 10 km/);
  assert.match(out, /Miles \(mi\)\s+: 6\.213712 mi/);
  assert.match(out, /Nautical miles\s+: 5\.399568 nmi/);
});

test('normalizes -0 and rejects negative, unknown, HTML, and oversized inputs', () => {
  const z = convertDistance('-0 km');
  assert.equal(Object.is(z.km, 0), true);
  assert.equal(Object.is(z.mi, 0), true);
  assert.ok(!formatDistance('-0').includes('-0'));

  assert.throws(() => convertDistance(''), /Enter a distance/);
  assert.throws(() => convertDistance('-1 km'), /cannot be negative/);
  assert.throws(() => convertDistance('5 parsecs'), /Unknown distance unit/);
  assert.throws(() => convertDistance('<b>sample</b>'), /valid distance/);
  assert.throws(() => convertDistance('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
