const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('percentile-rank: exact math, modes, and boundary guards', () => {
  const r = calculate('85; 60, 70, 75, 80, 85, 90, 95');
  assert.ok(Math.abs(r.percentileRank - (4.5 / 7) * 100) < 1e-9);
  const p = calculate('50; 10, 20, 30, 40, 50', 'Value at Percentile (p%; data...)');
  assert.equal(p.value, 30);
  const out = format(panelConfig.sample, panelConfig.modes[0]);
  assert.ok(typeof out === 'string' && out.length > 5 && !out.includes('NaN'));
  assert.throws(() => calculate('<b>sample</b>'), /Invalid|Enter|format|pair|row|date|values|numbers|Separate/i);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
