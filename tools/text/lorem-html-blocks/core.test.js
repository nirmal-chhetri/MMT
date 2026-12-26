const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates bounded semantic HTML5 placeholder blocks', () => {
  const html = run('2');
  assert.ok(html.includes('<h2>Section 1</h2>'));
  assert.ok(html.includes('<h2>Section 2</h2>'));
  assert.throws(() => run('0'), /between 1 and 20/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
