const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('counts word frequencies sorted by frequency, alphabetically, and as CSV', () => {
  const out = run('Apple banana apple cherry apple');
  assert.match(out, /Total words: 5 · Unique: 3/);
  assert.match(out, /apple\s+3\s+\(60\.0%\)/);
  assert.equal(run('b a b', 'CSV (word,count,pct)'), 'word,count,percent\nb,2,66.67\na,1,33.33');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
