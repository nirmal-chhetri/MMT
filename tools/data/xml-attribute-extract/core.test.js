const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts named and all XML attributes cleanly without DOMParser', () => {
  assert.equal(run('id\n---\n<a id="10" k="x"/><b id="20"/>'), '10\n20');
  assert.equal(JSON.parse(run('<a k="v"/>', 'Extract all attributes (JSON)'))[0].value, 'v');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
