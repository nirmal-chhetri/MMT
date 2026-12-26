const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('cagr-calculator solves CAGR and projects end value accurately', () => {
  const r = calculate('10000, 16105.1, 5');
  assert.ok(Math.abs(r.cagrPct - 10) < 1e-6);

  const proj = calculate('10000, 10%, 5', 'Project End Value (start, cagr%, years)');
  assert.ok(Math.abs(proj.endValue - 16105.1) < 1e-6);
  assert.match(format('10000, 16105.1, 5'), /CAGR\s+: 10%/);
  assert.throws(() => calculate('0, 100, 5'), /greater than 0/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
