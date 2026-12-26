const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('law-of-cosines solves SAS and SSS triangles accurately', () => {
  const sas = calculate('3, 4, 90');
  assert.ok(Math.abs(sas.c - 5) < 1e-10);
  assert.equal(sas.area, 6);

  const sss = calculate('5, 5, 5', 'SSS: Find Angles (a, b, c)');
  assert.ok(Math.abs(sss.angleA - 60) < 1e-9);
  assert.ok(Math.abs(sss.angleC - 60) < 1e-9);
  assert.match(format('8, 11, 37'), /Sides \(a, b, c\)/);
  assert.throws(() => calculate('8, 11, 180'), /strictly between 0° and 180°/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 3 positive/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
