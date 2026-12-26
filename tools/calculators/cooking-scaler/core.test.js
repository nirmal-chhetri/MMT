const test = require('node:test');
const assert = require('node:assert/strict');
const { scaleRecipe, format, MAX_INPUT_BYTES } = require('./core.js');

test('cooking-scaler scales whole, decimal, and mixed fractions accurately', () => {
  const r = scaleRecipe('4 -> 6\n2 cups flour\n1/2 tsp salt\n1 1/4 cups milk');
  assert.equal(r.factor, 1.5);
  assert.deepEqual(r.lines, ['3 cups flour', '3/4 tsp salt', '1 7/8 cups milk']);

  const dbl = scaleRecipe('2x\n1/3 cup sugar');
  assert.deepEqual(dbl.lines, ['2/3 cup sugar']);
  assert.match(format('2x\n1 cup water'), /2 cup water/);
  assert.throws(() => scaleRecipe('0 -> 4\n1 cup'), /greater than 0/);
  assert.throws(() => scaleRecipe('<b>sample</b>'), /Line 1: scale/);
  assert.throws(() => scaleRecipe('2x\n' + '1 cup a\n'.repeat(600)), /4,096 byte limit/);
});
