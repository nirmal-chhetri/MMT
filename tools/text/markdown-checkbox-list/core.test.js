const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('builds and toggles GitHub Markdown task checklists', () => {
  assert.equal(run('a\nb'), '- [ ] a\n- [ ] b');
  assert.equal(run('- [ ] a\n- [x] b', 'Toggle existing checkboxes'), '- [x] a\n- [ ] b');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
