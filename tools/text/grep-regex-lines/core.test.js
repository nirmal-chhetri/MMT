const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('filters lines with regex and blocks nested-quantifier ReDoS patterns', () => {
  assert.equal(run('^err\n---\nINFO ok\nERROR 1', 'Keep matching lines'), 'ERROR 1');
  assert.equal(run('^err\n---\nINFO ok\nERROR 1', 'Exclude matching lines (-v)'), 'INFO ok');
  assert.equal(run('^err\n---\nINFO ok\nERROR 1', 'Matching lines with line numbers (-n)'), '2:ERROR 1');
  assert.throws(() => run('(a+)+\n---\naaa'), /Nested quantifiers/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
