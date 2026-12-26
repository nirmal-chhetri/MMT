const test = require('node:test');
const assert = require('node:assert/strict');
const { generateGitignore, MAX_INPUT_BYTES } = require('./core.js');
test('combines templates and deduplicates overlapping ignore rules', () => {
  const out = generateGitignore('node, python, macos');
  assert.match(out, /node_modules\//);
  assert.match(out, /__pycache__\//);
  assert.match(out, /\.DS_Store/);
  assert.equal((out.match(/^dist\/$/gm) || []).length, 1);
});
test('rejects unknown/prototype template names and oversized input', () => {
  assert.throws(() => generateGitignore('toString'), /Unknown template/);
  assert.throws(() => generateGitignore('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
