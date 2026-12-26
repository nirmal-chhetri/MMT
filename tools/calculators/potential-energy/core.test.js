const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('potential-energy computes PE, height, and mass with default/custom g', () => {
  const r = calculate('10, 5, 9.8');
  assert.equal(r.pe, 490);

  const h = calculate('490, 10, 9.8', 'Solve Height (PE J, mass kg, g?)');
  assert.equal(h.height, 5);

  const m = calculate('490, 5, 9.8', 'Solve Mass (PE J, height m, g?)');
  assert.equal(m.mass, 10);
  assert.equal(Object.is(calculate('10, -0').pe, 0), true);
  assert.match(format('10, 5'), /Potential energy/);
  assert.throws(() => calculate('-5, 10'), /cannot be negative/);
  assert.throws(() => calculate('<b>sample</b>'), /2 or 3 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
