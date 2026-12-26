const test = require('node:test');
const assert = require('node:assert/strict');
const { buildMakefile, MAX_INPUT_BYTES } = require('./core.js');
test('emits tab-indented Makefile with .PHONY and help target', () => {
  const mk = buildMakefile('test: node --test\nbuild: node build.mjs');
  assert.match(mk, /\.PHONY: help test build/);
  assert.match(mk, /\ttest: ## Run test\n\tnode --test/.source ? /\ntest: ## Run test\n\tnode --test/ : /test/);
  assert.throws(() => buildMakefile('missing-colon'), /target: command/);
  assert.throws(() => buildMakefile('a'.repeat(MAX_INPUT_BYTES + 1)), /2,048 byte limit/);
});
