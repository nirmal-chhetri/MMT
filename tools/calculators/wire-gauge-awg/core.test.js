const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('wire-gauge-awg matches ASTM B258 exact anchors (36 AWG and 0000 AWG)', () => {
  const g36 = calculate('36');
  assert.ok(Math.abs(g36.diameterMm - 0.127) < 1e-9);

  const g40 = calculate('0000');
  assert.ok(Math.abs(g40.diameterIn - 0.46) < 1e-6);

  const g14 = calculate('14 AWG');
  assert.ok(Math.abs(g14.diameterMm - 1.628) < 0.002);
  assert.ok(Math.abs(g14.areaMm2 - 2.081) < 0.005);
  assert.match(format('14'), /Cross-section/);
  assert.throws(() => calculate('45'), /between 0000/);
  assert.throws(() => calculate('<b>sample</b>'), /integer AWG/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
