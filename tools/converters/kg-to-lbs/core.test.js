const test = require('node:test');
const assert = require('node:assert/strict');
const { convertMass, formatMass, MAX_INPUT_BYTES } = require('./core.js');

test('converts kg, lb, oz, stone, and compound imperial masses accurately', () => {
  const fromKg = convertMass('1');
  assert.ok(Math.abs(fromKg.lb - 2.2046226218) < 1e-9);
  assert.ok(Math.abs(fromKg.oz - 35.2739619496) < 1e-8);
  assert.ok(Math.abs(fromKg.st - 0.1574730444) < 1e-9);
  assert.equal(fromKg.g, 1000);

  const exactLb = convertMass('1', 'Pounds to Kilograms');
  assert.equal(exactLb.kg, 0.45359237);
  assert.equal(exactLb.lb, 1);
  assert.equal(exactLb.oz, 16);

  const exactSt = convertMass('1 st');
  assert.equal(exactSt.kg, 6.35029318);
  assert.equal(exactSt.lb, 14);
  assert.equal(exactSt.stLbText, '1 st 0 lb');

  const compound = convertMass('11 st 4 lb');
  assert.equal(compound.lb, 158);
  assert.ok(Math.abs(compound.kg - 71.66759446) < 1e-7);

  const lbOz = convertMass('5 lb 8 oz');
  assert.equal(lbOz.lb, 5.5);
  assert.equal(lbOz.lbOzText, '5 lb 8 oz');

  const out = formatMass('70');
  assert.match(out, /Kilograms \(kg\)\s+: 70 kg/);
  assert.match(out, /Pounds \(lb\)\s+: 154\.323584 lb/);
  assert.match(out, /Stone & pounds\s+: 11 st 0\.32 lb/);
});

test('normalizes -0 and rejects negative, malformed, HTML, and oversized inputs', () => {
  const z = convertMass('-0');
  assert.equal(Object.is(z.kg, 0), true);
  assert.equal(Object.is(z.lb, 0), true);
  assert.ok(!formatMass('-0').includes('-0'));

  assert.throws(() => convertMass(''), /Enter a mass/);
  assert.throws(() => convertMass('-5'), /cannot be negative/);
  assert.throws(() => convertMass('12abc'), /Unknown mass unit/);
  assert.throws(() => convertMass('<b>sample</b>'), /valid number/);
  assert.throws(() => convertMass('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
  assert.throws(() => convertMass('😀'.repeat(130)), /512 byte limit/);
});
