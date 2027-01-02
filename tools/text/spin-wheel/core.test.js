const test = require('node:test');
const assert = require('node:assert/strict');
const { parseEntries, winnerIndexForAngle, pickSlice } = require('./core.js');

test('spin-wheel: parseEntries trims, filters blanks and enforces bounds', () => {
  assert.deepEqual(parseEntries(' A \n\nB\n C '), ['A', 'B', 'C']);
  assert.throws(() => parseEntries('Only one'), /at least 2/);
  assert.throws(() => parseEntries(Array(101).fill('x').join('\n')), /100 choices/);
});

test('spin-wheel: winnerIndexForAngle maps pointer at top across rotations', () => {
  // 4 slices: [0,PI/2)=0, [PI/2,PI)=1, [PI,3PI/2)=2, [3PI/2,2PI)=3
  // At rotation=0, top pointer (-PI/2 = 3PI/2) sits in slice 3
  assert.equal(winnerIndexForAngle(0, 4), 3);
  assert.equal(winnerIndexForAngle(Math.PI / 2, 4), 2);
  assert.equal(winnerIndexForAngle(Math.PI, 4), 1);
  assert.equal(winnerIndexForAngle(Math.PI * 1.5, 4), 0);
  assert.equal(winnerIndexForAngle(Math.PI * 2, 4), 3);
});

test('spin-wheel: pickSlice stays in bounds with deterministic draw', () => {
  let calls = 0;
  const draw = () => (calls++ === 0 ? 0xffffffff : 5);
  assert.equal(pickSlice(6, draw), 5);
  assert.equal(pickSlice(4, () => 2), 2);
  assert.throws(() => pickSlice(0), /positive integer/);
});
