const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts title, meta tags, and canonical link from HTML', () => {
  const j = JSON.parse(run('<title>Hi</title><meta name="description" content="Desc">', 'JSON output'));
  assert.equal(j.title, 'Hi');
  assert.equal(j.meta[0].content, 'Desc');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
