const test = require('node:test');
const assert = require('node:assert/strict');
const { convertEnergy, formatEnergy, MAX_INPUT_BYTES } = require('./core.js');

test('converts J, kJ, cal, kcal, Wh, kWh, BTU, and eV accurately', () => {
  const kwh = convertEnergy('1 kWh');
  assert.equal(kwh.J, 3600000);
  assert.equal(kwh.kJ, 3600);
  assert.equal(kwh.Wh, 1000);
  assert.ok(Math.abs(kwh.BTU - 3412.14163313) < 1e-6);

  const kcal = convertEnergy('1 kcal');
  assert.equal(kcal.J, 4184);
  assert.equal(kcal.cal, 1000);

  const ev = convertEnergy('1 eV');
  assert.equal(ev.J, 1.602176634e-19);
  assert.equal(ev.eV, 1);

  const delta = convertEnergy('-50 kJ');
  assert.equal(delta.J, -50000);

  const out = formatEnergy('1 kWh');
  assert.match(out, /Joules \(J\)\s+: 3600000 J/);
  assert.match(out, /Watt-hours \(Wh\)\s+: 1000 Wh/);
});

test('normalizes -0 and rejects malformed, unknown, overflow, HTML, and oversized inputs', () => {
  const z = convertEnergy('-0 J');
  assert.equal(Object.is(z.J, 0), true);
  assert.equal(Object.is(z.eV, 0), true);
  assert.ok(!formatEnergy('-0').includes('-0'));

  assert.throws(() => convertEnergy(''), /Enter an energy/);
  assert.throws(() => convertEnergy('10 ergs'), /Unknown energy unit/);
  assert.throws(() => convertEnergy('1e305 J'), /too large/);
  assert.throws(() => convertEnergy('<b>sample</b>'), /valid energy/);
  assert.throws(() => convertEnergy('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
