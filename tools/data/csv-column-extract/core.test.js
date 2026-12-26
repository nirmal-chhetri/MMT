const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts CSV columns by header name or 1-based index and blocks prototype headers', () => {
  const src = 'name, 3\n---\nname,role,city\nAda,Eng,London\nLin,Arch,"New York"';
  assert.equal(run(src, 'Extract as CSV'), 'name,city\nAda,London\nLin,New York');
  assert.deepEqual(JSON.parse(run(src, 'Extract as JSON')), [{ name: 'Ada', city: 'London' }, { name: 'Lin', city: 'New York' }]);
  assert.throws(() => run('__proto__\n---\n__proto__,a\n1,2', 'Extract as JSON'), /Unsafe column header/);
  assert.throws(() => run('missing\n---\na,b\n1,2'), /not found/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
