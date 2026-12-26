const test = require('node:test');
const assert = require('node:assert/strict');
const { generateTsconfig, MAX_INPUT_BYTES } = require('./core.js');
test('emits valid strict tsconfig.json with optional overrides', () => {
  const cfg = JSON.parse(generateTsconfig('outDir=build\nsourceMap=true', 'Node 24 ESM'));
  assert.equal(cfg.compilerOptions.strict, true);
  assert.equal(cfg.compilerOptions.outDir, 'build');
  assert.equal(cfg.compilerOptions.sourceMap, true);
});
test('rejects oversized input', () => {
  assert.throws(() => generateTsconfig('a'.repeat(MAX_INPUT_BYTES + 1)), /1,024 byte limit/);
});
