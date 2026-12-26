const test = require('node:test');
const assert = require('node:assert/strict');
const { calculatePercent, maxInputBytes, panelConfig } = require('./core.js');

test('percent: calculates percentage of numbers including decimals and zero', () => {
  assert.equal(calculatePercent(15, 200), 30);
  assert.equal(calculatePercent(0, 500), 0);
  assert.equal(calculatePercent(12.5, 80), 10);
  assert.equal(panelConfig.run(15, 200), 30);
});

test('percent: rejects non-finite, overflow, and oversized inputs', () => {
  assert.throws(() => calculatePercent(Infinity, 100), /finite number/);
  assert.throws(() => calculatePercent(15, NaN), /finite number/);
  assert.throws(() => calculatePercent(1e308, 1e10), /smaller number/);
  assert.throws(() => calculatePercent('1'.repeat(maxInputBytes + 1), 100), /1,024 bytes/);
});

test('regression: avoids binary float drift on exact percentages and normalizes -0', () => {
  assert.equal(calculatePercent(14, 100), 14);
  assert.equal(Object.is(calculatePercent(10, -0), 0), true);
  assert.equal(calculatePercent(1e308, 10), 1e307);
});
