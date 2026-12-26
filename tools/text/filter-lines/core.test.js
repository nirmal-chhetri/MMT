const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('keeps or removes lines matching search term with case sensitivity options', () => {
  const s = 'err\n---\nINFO ok\nERROR one\nerror two';
  assert.equal(run(s, 'Keep matching (case-insensitive)'), 'ERROR one\nerror two');
  assert.equal(run(s, 'Remove matching (case-insensitive)'), 'INFO ok');
  assert.equal(run(s, 'Keep matching (case-sensitive)'), 'error two');
  assert.throws(() => run('no sep'), /search phrase on line 1/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
