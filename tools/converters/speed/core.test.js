const test = require('node:test');
const assert = require('node:assert/strict');
const { convertSpeed, formatSpeed, MAX_INPUT_BYTES } = require('./core.js');

test('converts km/h, mph, m/s, knots, ft/s, and Mach accurately', () => {
  const r = convertSpeed('36 km/h');
  assert.equal(r.mps, 10);
  assert.ok(Math.abs(r.mph - 22.3693629205) < 1e-9);
  assert.ok(Math.abs(r.knots - 19.4384449244) < 1e-9);
  assert.ok(Math.abs(r.fps - 32.8083989501) < 1e-9);

  const mph = convertSpeed('60', 'mph');
  assert.ok(Math.abs(mph.fps - 88) < 1e-10);
  assert.ok(Math.abs(mph.mps - 26.8224) < 1e-10);

  const kn = convertSpeed('1 knot');
  assert.ok(Math.abs(kn.kmh - 1.852) < 1e-10);

  const mach = convertSpeed('1 Mach');
  assert.equal(mach.mps, 340.29);

  const out = formatSpeed('100 km/h');
  assert.match(out, /Kilometers\/hour\s+: 100 km\/h/);
  assert.match(out, /Miles\/hour\s+: 62\.137119 mph/);
});

test('normalizes -0 and rejects negative, unknown, HTML, and oversized inputs', () => {
  const z = convertSpeed('-0 m/s');
  assert.equal(Object.is(z.mps, 0), true);
  assert.equal(Object.is(z.kmh, 0), true);
  assert.ok(!formatSpeed('-0').includes('-0'));

  assert.throws(() => convertSpeed(''), /Enter a speed/);
  assert.throws(() => convertSpeed('-10 mph'), /cannot be negative/);
  assert.throws(() => convertSpeed('5 warp'), /Unknown speed unit/);
  assert.throws(() => convertSpeed('<b>sample</b>'), /valid speed/);
  assert.throws(() => convertSpeed('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
