const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateBmrTdee, formatBmrTdee, MAX_INPUT_BYTES } = require('./core.js');

test('calculates Mifflin-St Jeor BMR and all 5 activity-level TDEE targets accurately', () => {
  const male = calculateBmrTdee('age=30, sex=male, height=175, weight=70');
  assert.equal(male.bmr, 1648.75);
  assert.equal(male.bmrRounded, 1649);
  assert.equal(male.tdee.sedentary.rounded, 1979);
  assert.equal(male.tdee.light.rounded, 2267);
  assert.equal(male.tdee.moderate.rounded, 2556);
  assert.equal(male.tdee.very.rounded, 2844);
  assert.equal(male.tdee.extra.rounded, 3133);

  const female = calculateBmrTdee('age=28\nsex=female\nheight=165\nweight=60');
  assert.equal(female.bmr, 1330.25);
  assert.equal(female.tdee.sedentary.rounded, 1596);

  const imperial = calculateBmrTdee('age=30, sex=m, height=70, weight=154.323584', 'Imperial (in, lb)');
  assert.ok(Math.abs(imperial.heightCm - 177.8) < 0.05);
  assert.ok(Math.abs(imperial.weightKg - 70) < 0.05);

  const out = formatBmrTdee('age=30, sex=male, height=175, weight=70');
  assert.match(out, /Mifflin-St Jeor/);
  assert.match(out, /BMR \(basal\)\s+: 1649 kcal\/day/);
  assert.match(out, /Moderately active.*2556 kcal\/day/);
  assert.equal(JSON.parse(formatBmrTdee('age=30, sex=male, height=175, weight=70', 'JSON')).bmr, 1648.75);
});

test('rejects missing fields, out-of-range measurements, unknown keys, HTML, and oversized inputs', () => {
  assert.throws(() => calculateBmrTdee(''), /Enter age, sex/);
  assert.throws(() => calculateBmrTdee('age=30, sex=male, height=175'), /Missing required field "weight"/);
  assert.throws(() => calculateBmrTdee('age=5, sex=male, height=175, weight=70'), /between 10 and 120/);
  assert.throws(() => calculateBmrTdee('age=30, sex=other, height=175, weight=70'), /male.*female/i);
  assert.throws(() => calculateBmrTdee('age=30, sex=male, height=40, weight=70'), /50 and 280 cm/);
  assert.throws(() => calculateBmrTdee('age=30, sex=male, height=175, weight=5'), /15 and 500 kg/);
  assert.throws(() => calculateBmrTdee('__proto__=1, age=30, sex=male, height=175, weight=70'), /Unknown field/);
  assert.throws(() => calculateBmrTdee('<b>sample</b>'), /Invalid entry/);
  assert.throws(() => calculateBmrTdee('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
