const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('merges CSV columns keeping or dropping source columns', () => {
  const s = 'a, b -> ab | "-"\n---\na,b,c\n1,2,3';
  assert.equal(run(s, 'Merge & keep originals'), 'a,b,c,ab\n1,2,3,1-2');
  assert.equal(run(s, 'Merge & drop source columns'), 'c,ab\n3,1-2');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
