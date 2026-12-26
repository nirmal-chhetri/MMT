const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('profiles CSV columns with missing counts and numeric min/max/avg', () => {
  const rep = JSON.parse(run('name,score\nAda,10\nLin,20\nSam,', 'JSON report'));
  assert.equal(rep.rows, 3);
  assert.equal(rep.stats[1].empty, 1);
  assert.equal(rep.stats[1].avg, 15);
  assert.throws(() => run('a,"unclosed'), /Unterminated quoted/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
