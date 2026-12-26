const test = require('node:test');
const assert = require('node:assert/strict');
const { buildGhaCron, MAX_INPUT_BYTES } = require('./core.js');
test('generates least-privilege GitHub Actions scheduled workflow YAML', () => {
  const y = buildGhaCron('*/15 * * * *');
  assert.match(y, /cron: '\*\/15 \* \* \* \*'/);
  assert.match(y, /contents: read/);
  assert.throws(() => buildGhaCron('bad cron'), /5-field POSIX/);
  assert.throws(() => buildGhaCron('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
