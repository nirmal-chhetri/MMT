const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('macro-split computes exact protein, carb, and fat grams', () => {
  const r = calculate('2000, 30, 40, 30');
  assert.equal(r.proteinGrams, 150);
  assert.equal(r.carbsGrams, 200);
  assert.ok(Math.abs(r.fatGrams - 600 / 9) < 1e-9);

  const hp = calculate('2000', 'High Protein (40P/35C/25F)');
  assert.equal(hp.proteinGrams, 200);
  assert.match(format('2200'), /Daily target\s+: 2200 kcal/);
  assert.throws(() => calculate('2000, 50, 50, 10'), /sum to 100%/);
  assert.throws(() => calculate('<b>sample</b>'), /Invalid number/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
