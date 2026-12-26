const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts double, single, curly, and backtick quoted strings', () => {
  const s = 'a="one" b=\'two\' c=“three”';
  assert.equal(run(s, 'All quoted strings'), 'one\ntwo\nthree');
  assert.equal(run(s, 'Double quotes ("...") only'), 'one');
  assert.deepEqual(JSON.parse(run(s, 'JSON array')), ['one', 'two', 'three']);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
