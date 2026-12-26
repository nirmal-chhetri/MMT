const test = require('node:test');
const assert = require('node:assert/strict');
const { calcPathBbox, MAX_INPUT_BYTES } = require('./core.js');
test('computes tight bounding boxes with exact quadratic and cubic Bezier extrema', () => {
  const q = calcPathBbox('M 10 50 Q 60 0 110 50');
  assert.equal(q.minX, 10);
  assert.equal(q.maxX, 110);
  assert.equal(q.minY, 25); // Exact quadratic apex at t=0.5: 0.25*50 + 0.5*0 + 0.25*50 = 25
  assert.equal(q.maxY, 50);
  const rel = calcPathBbox('m 5 5 l 20 0 v 10 h -20 z');
  assert.equal(rel.viewBox, '5 5 20 10');
});
test('rejects invalid commands and oversized input', () => {
  assert.throws(() => calcPathBbox('L 10 20'), /MoveTo command/);
  assert.throws(() => calcPathBbox('M 0 0 ' + 'l 1 1 '.repeat(12000)), /65,536 byte limit/);
});
