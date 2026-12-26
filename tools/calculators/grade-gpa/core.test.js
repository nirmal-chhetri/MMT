const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateGradeGpa, formatGradeGpa, MAX_INPUT_BYTES } = require('./core.js');

test('calculates weighted percentage grades accurately including partial weights', () => {
  const full = calculateGradeGpa('90:30%, 85:70%');
  assert.equal(full.kind, 'weighted');
  assert.equal(full.weightedPct, 86.5);
  assert.equal(full.totalWeight, 100);
  assert.equal(full.letter, 'B');
  assert.equal(full.gpa, 3.0);

  const partial = calculateGradeGpa('90:30%, 80:20%');
  assert.equal(partial.weightedPct, 86);
  assert.equal(partial.totalWeight, 50);
  assert.equal(partial.remainingWeight, 50);

  const zeroWeightItem = calculateGradeGpa('0:0%, 95:100%');
  assert.equal(zeroWeightItem.weightedPct, 95);
  assert.equal(zeroWeightItem.letter, 'A');

  const out = formatGradeGpa('90:30%, 80:20%');
  assert.match(out, /Weighted average\s+: 86\.00%/);
  assert.match(out, /Weight note\s+: Weights sum to 50% \(50% remaining\)/);
});

test('calculates 4.0 course GPA from letter grades, percentages, and direct grade points', () => {
  const sample = calculateGradeGpa('Math, 3, A\nPhysics, 4, B+\nHistory, 3, A-');
  assert.equal(sample.kind, 'gpa');
  assert.equal(sample.totalCredits, 10);
  assert.equal(sample.qualityPoints, 36.3);
  assert.equal(sample.gpa, 3.63);

  const mixed = calculateGradeGpa('Art, 2, 91%\nLab, 1, 3.5\nPE, 1, F');
  // (2*3.7 + 1*3.5 + 1*0) / 4 = 10.9 / 4 = 2.725
  assert.equal(mixed.totalCredits, 4);
  assert.equal(mixed.gpa, 2.725);

  const twoCol = calculateGradeGpa('3, A+\n3, B', 'Course GPA (4.0)');
  assert.equal(twoCol.gpa, 3.5);

  const out = formatGradeGpa('Math, 3, A\nPhysics, 4, B+\nHistory, 3, A-');
  assert.match(out, /Cumulative GPA\s+: 3\.63 \/ 4\.00/);
  assert.match(out, /Total credits\s+: 10/);
  assert.equal(JSON.parse(formatGradeGpa('Math, 3, A', 'JSON')).gpa, 4);
});

test('normalizes -0 and rejects zero total weight, bad grades/credits, HTML, and oversized inputs', () => {
  const zeroScore = calculateGradeGpa('-0:100%');
  assert.equal(Object.is(zeroScore.weightedPct, 0), true);
  assert.equal(zeroScore.letter, 'F');
  assert.ok(!formatGradeGpa('-0:100%').includes('-0'));

  assert.throws(() => calculateGradeGpa(''), /Enter weighted scores/);
  assert.throws(() => calculateGradeGpa('90:0%, 80:0%'), /Total weight must be greater than 0/);
  assert.throws(() => calculateGradeGpa('90:-10%, 80:100%'), /cannot be negative/);
  assert.throws(() => calculateGradeGpa('-5:50%, 80:50%'), /between 0 and 200/);
  assert.throws(() => calculateGradeGpa('250:100%'), /between 0 and 200/);
  assert.throws(() => calculateGradeGpa('Math, 0, A'), /greater than 0/);
  assert.throws(() => calculateGradeGpa('Math, -3, A'), /greater than 0/);
  assert.throws(() => calculateGradeGpa('Math, 3, Z'), /Unknown grade/);
  assert.throws(() => calculateGradeGpa('Math, 3, A++'), /Unknown grade/);
  assert.throws(() => calculateGradeGpa('<b>sample</b>'), /Course, Credits, Grade/);
  assert.throws(() => calculateGradeGpa('Math, 3, A\n'.repeat(400)), /4,096 byte limit/);
});
