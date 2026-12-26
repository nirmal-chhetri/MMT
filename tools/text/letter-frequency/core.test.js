const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('analyzes letter and character frequency distributions accurately', () => {
  const out = run('Aaa Bb!');
  assert.match(out, /Total analyzed: 5 · Unique: 2/);
  assert.match(out, /a\s+3\s+60\.0%/);
  assert.equal(run('a!a', 'CSV (char,count,pct)'), 'char,count,percent\na,2,100.00');
  assert.match(run('a!a', 'All non-space characters'), /!\s+1/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
