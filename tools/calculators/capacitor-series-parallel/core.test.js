const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('capacitor-series-parallel computes exact SI series and parallel equivalents', () => {
  const r = calculate('10uF, 10uF');
  assert.ok(Math.abs(r.parallelF - 20e-6) < 1e-12);
  assert.ok(Math.abs(r.seriesF - 5e-6) < 1e-12);

  const mixed = calculate('1000nF, 1uF');
  assert.ok(Math.abs(mixed.parallelF - 2e-6) < 1e-12);
  assert.match(format('10uF, 22uF, 47uF'), /Parallel \(C_par\)\s+: 79 µF/);
  assert.throws(() => calculate('0uF, 10uF'), /must be > 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid capacitance/);
  assert.throws(() => calculate('1uF,'.repeat(MAX_INPUT_BYTES)), /byte limit/);
});
