const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('queries XML elements by exact path and // descendant path cleanly', () => {
  const xml = '<a><b><c>1</c></b><b><c>2</c></b></a>';
  assert.equal(run('/a/b/c\n---\n' + xml), '1\n2');
  assert.deepEqual(JSON.parse(run('//c\n---\n' + xml, 'JSON array')), ['1', '2']);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
