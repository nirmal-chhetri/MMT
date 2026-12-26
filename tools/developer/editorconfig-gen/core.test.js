const test = require('node:test');
const assert = require('node:assert/strict');
const { generateEditorConfig, MAX_INPUT_BYTES } = require('./core.js');
test('generates LF-enforced .editorconfig presets with overrides', () => {
  const out = generateEditorConfig('indent_size=4\nmax_line_length=120', 'JS / TS (2 spaces)');
  assert.match(out, /end_of_line = lf/);
  assert.match(out, /indent_size = 4/);
  assert.match(out, /max_line_length = 120/);
  assert.match(generateEditorConfig('', 'Go (tabs)'), /indent_style = tab/);
});
test('rejects oversized input', () => {
  assert.throws(() => generateEditorConfig('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
