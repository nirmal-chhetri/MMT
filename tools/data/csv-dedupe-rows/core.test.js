const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('deduplicates CSV rows by key column or full row and reports duplicates', () => {
  const src = 'id\n---\nid,val\n1,a\n1,b\n2,c';
  assert.equal(run(src), 'id,val\n1,a\n2,c');
  assert.equal(run(src, 'Report duplicates only'), 'id,val\n1,b');
  assert.equal(run('a,b\n1,2\n1,2\n3,4', 'Dedupe exact full rows'), 'a,b\n1,2\n3,4');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
