const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates bounded deterministic synthetic Markdown documents', () => {
  const md = run('2');
  assert.ok(md.includes('## 1. Overview'));
  assert.ok(md.includes('## 2. Architecture'));
  assert.throws(() => run('25'), /between 1 and 20/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
