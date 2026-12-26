const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('body-fat computes US Navy body fat % for male and female', () => {
  const m = calculate('sex=male, height=175, neck=38, waist=85');
  assert.ok(m.bodyFatPct > 14 && m.bodyFatPct < 18);
  assert.equal(m.category, 'Fitness');

  const f = calculate('sex=female, height=165, neck=33, waist=72, hip=96');
  assert.ok(f.bodyFatPct > 20 && f.bodyFatPct < 30);

  assert.match(format('sex=male, height=175, neck=38, waist=85'), /US Navy/);
  assert.throws(() => calculate('sex=male, height=175, neck=50, waist=45'), /must exceed neck/);
  assert.throws(() => calculate('sex=female, height=165, neck=33, waist=72'), /requires "hip"/);
  assert.throws(() => calculate('<b>sample</b>'), /key=value/);
  assert.throws(() => calculate('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
