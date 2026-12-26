const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateBmiMetric, calculateBmiImperial, classifyBmi, MAX_INPUT_BYTES } = require('./core.js');

test('calculates metric and imperial BMI, WHO categories, and healthy weight ranges', () => {
  const m = calculateBmiMetric(175, 70);
  assert.equal(m.bmiText, '22.9');
  assert.equal(m.category, 'Normal weight');
  assert.equal(m.healthyRangeKg, '56.7 – 76.3 kg');

  const imp = calculateBmiImperial(5, 9, 154);
  assert.equal(imp.bmiText, '22.7');
  assert.equal(imp.category, 'Normal weight');
  assert.match(imp.healthyRangeLb, /lb$/);

  assert.equal(classifyBmi(18.4), 'Underweight');
  assert.equal(classifyBmi(18.5), 'Normal weight');
  assert.equal(classifyBmi(25), 'Overweight');
  assert.equal(classifyBmi(30), 'Obesity class I');
  assert.equal(classifyBmi(35), 'Obesity class II');
  assert.equal(classifyBmi(40), 'Obesity class III');
});

test('rejects invalid dimensions, weights, and oversized inputs', () => {
  assert.throws(() => calculateBmiMetric(0, 70), /between 30 and 300/);
  assert.throws(() => calculateBmiMetric(175, -5), /between 1 and 700/);
  assert.throws(() => calculateBmiImperial(5, 12, 150), /between 0 and 11\.9/);
  assert.throws(() => calculateBmiImperial(5.5, 0, 150), /whole feet/);
  assert.throws(() => calculateBmiMetric('1'.repeat(MAX_INPUT_BYTES + 1), '70'), /1,024 byte limit/);
});
