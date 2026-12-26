const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('ohms-law solves all 6 parameter pairs with SI prefixes accurately', () => {
  const vr = calculate('V=12, R=4');
  assert.equal(vr.I, 3); assert.equal(vr.P, 36);

  const vi = calculate('V=5, I=20mA');
  assert.equal(vi.R, 250); assert.equal(vi.P, 0.1);

  const ir = calculate('I=2A, R=1k');
  assert.equal(ir.V, 2000); assert.equal(ir.P, 4000);

  const pv = calculate('P=60, V=120');
  assert.equal(pv.I, 0.5); assert.equal(pv.R, 240);

  const pi = calculate('P=100, I=5');
  assert.equal(pi.V, 20); assert.equal(pi.R, 4);

  const pr = calculate('P=16, R=4');
  assert.equal(pr.V, 8); assert.equal(pr.I, 2);

  assert.match(format('V=12, R=470'), /Voltage \(V\)\s+: 12 V/);
  assert.throws(() => calculate('V=12, R=0'), /greater than 0/);
  assert.throws(() => calculate('V=12'), /exactly 2/);
  assert.throws(() => calculate('<b>sample</b>'), /exactly 2/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
