const test = require('node:test');
const assert = require('node:assert/strict');
const { MODES, run } = require('./core.js');

test('cgpa-calc: weighted CGPA from semesters', () => {
  const out = run('8.2, 20\nSem 2: 8.6, 22\n9.0, 24', MODES[0]);
  // (8.2*20 + 8.6*22 + 9.0*24) / 66 = 569.2 / 66 = 8.6242...
  assert.match(out, /CGPA \(10-point\): 8\.62/);
  assert.match(out, /Total credits: 66/);
  assert.match(out, /Semesters: 3/);
  assert.throws(() => run('11, 20', MODES[0]), /between 0 and 10/);
  assert.throws(() => run('8.5, 0', MODES[0]), /greater than 0/);
  assert.throws(() => run('8.5', MODES[0]), /use "SGPA, credits"/);
});

test('cgpa-calc: CGPA to percentage and back', () => {
  const toPct = run('8.0', MODES[1]);
  assert.match(toPct, /76\.00%/);
  assert.match(toPct, /75\.00%/);
  assert.match(toPct, /80\.00%/);
  assert.match(run('0', MODES[1]), /0\.00%/);
  assert.match(run('10', MODES[1]), /95\.00%/);
  assert.throws(() => run('10.5', MODES[1]), /between 0 and 10/);

  const toCgpa = run('95', MODES[2]);
  assert.match(toCgpa, /CGPA \(÷ 9\.5, max 10\): 10\.00/);
  assert.match(toCgpa, /CGPA \(÷ 10\): 9\.50/);
  assert.match(run('100', MODES[2]), /max 10\): 10\.00/);
  assert.throws(() => run('105', MODES[2]), /between 0 and 100/);
});
