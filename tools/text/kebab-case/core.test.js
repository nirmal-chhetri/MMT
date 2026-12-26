const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts camel, snake, and phrases to kebab-case and COBOL-CASE', () => {
  assert.equal(run('PrimaryActionButton\nmax_upload'), 'primary-action-button\nmax-upload');
  assert.equal(run('helloWorld', 'COBOL-CASE (UPPER-KEBAB)'), 'HELLO-WORLD');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
