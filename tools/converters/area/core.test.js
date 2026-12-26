const test = require('node:test');
const assert = require('node:assert/strict');
const { convertArea, formatArea, MAX_INPUT_BYTES } = require('./core.js');

test('converts m², ft², yd², acres, hectares, km², and mi² accurately', () => {
  const acre = convertArea('1 acre');
  assert.ok(Math.abs(acre.ft2 - 43560) < 1e-8);
  assert.ok(Math.abs(acre.yd2 - 4840) < 1e-9);
  assert.equal(acre.m2, 4046.8564224);

  const sqMi = convertArea('1 mi²');
  assert.ok(Math.abs(sqMi.acres - 640) < 1e-9);
  assert.ok(Math.abs(sqMi.km2 - 2.589988110336) < 1e-10);

  const ha = convertArea('1', 'Hectares (ha)');
  assert.equal(ha.m2, 10000);
  assert.equal(ha.km2, 0.01);

  const out = formatArea('100 m2');
  assert.match(out, /Square meters\s+: 100 m²/);
  assert.match(out, /Square feet\s+: 1076\.391042 ft²/);
});

test('normalizes -0 and rejects negative, unknown, HTML, and oversized inputs', () => {
  const z = convertArea('-0 ft2');
  assert.equal(Object.is(z.m2, 0), true);
  assert.equal(Object.is(z.acres, 0), true);
  assert.ok(!formatArea('-0').includes('-0'));

  assert.throws(() => convertArea(''), /Enter an area/);
  assert.throws(() => convertArea('-10 m2'), /cannot be negative/);
  assert.throws(() => convertArea('5 dunams'), /Unknown area unit/);
  assert.throws(() => convertArea('<b>sample</b>'), /valid area/);
  assert.throws(() => convertArea('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
